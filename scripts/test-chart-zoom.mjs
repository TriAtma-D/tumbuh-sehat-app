// Chart zoom contract: pinch zooms the x-axis around the pinch midpoint, one-finger
// drag pans when zoomed, tap still picks the tooltip, double-tap resets. Code asserts
// read the zoom <g> transform; Jev confirms the zoomed chart visually.
// Prereqs: dev server on :7100.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage()
const cdp = await page.context().newCDPSession(page)
await page.goto('http://localhost:7100/', { waitUntil: 'networkidle' })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'networkidle' })

// Baby ~8 months old, then five monthly weight records
await page.locator('.onboarding-card input').nth(0).fill('Ayla')
await page.locator('.onboarding-card .segmented-control').getByRole('button', { name: 'Female', exact: true }).click()
await page.locator('.onboarding-card input[type=date]').fill('2026-03-16')
await page.getByRole('button', { name: 'Start tracking', exact: true }).click()
await page.getByText('Ayla’s growth', { exact: true }).waitFor()
const records = [
  ['2026-04-16', '5.8', '58'], ['2026-05-16', '6.4', '60'], ['2026-06-16', '6.9', '62'],
  ['2026-07-16', '7.3', '63.5'], ['2026-08-16', '7.6', '65'],
]
for (const [date, weight, length] of records) {
  await page.locator('.bottom-nav .add-nav').click()
  await page.locator('.form-screen input[type=date]').fill(date)
  await page.locator('.unit-input input').nth(0).fill(weight)
  await page.locator('.unit-input input').nth(1).fill(length)
  await page.getByRole('button', { name: 'Save measurement', exact: true }).click()
  await page.getByText(/saved record/, { exact: false }).waitFor()
}
await page.getByRole('button', { name: 'Charts', exact: true }).click()
await page.locator('.growth-chart').waitFor()
await page.waitForTimeout(800) // let the screen-enter fade settle

const zoomOf = () => page.evaluate(() => {
  const g = [...document.querySelectorAll('.growth-chart g')].find((el) => /translate\(.+\) scale\(.+ 1\)/.test(el.getAttribute('transform') ?? ''))
  if (!g) return null
  const [tx, k] = g.getAttribute('transform').match(/translate\((-?[\d.]+) [\d.]+\) scale\(([\d.]+) 1\)/).slice(1).map(Number)
  return { tx, k }
})
const chartBox = () => page.locator('.growth-chart').boundingBox()
const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })

// 1. pinch apart (two fingers, 60px -> 170px) zooms the x-axis
const box = await chartBox()
const cy = box.y + box.height / 2
// center the pinch over the baby's records (months 1-5 of the 0-24 window, left ~15% of the plot)
const cx = box.x + box.width * 0.15
await touch('touchStart', [{ x: cx - 30, y: cy }, { x: cx + 30, y: cy }])
for (let i = 1; i <= 5; i++) {
  const d = 30 + i * 28
  await touch('touchMove', [{ x: cx - d, y: cy }, { x: cx + d, y: cy }])
  await page.waitForTimeout(40)
}
await touch('touchEnd', [])
await page.waitForTimeout(200)
const zoomed = await zoomOf()
assert.ok(zoomed && zoomed.k > 2, `pinch should zoom x beyond 2x, got ${zoomed?.k}`)
console.log(`PASS: pinch zooms the x-axis (k=${zoomed.k.toFixed(2)})`)

await mkdir('artifacts', { recursive: true })
const shot = 'artifacts/chart-zoomed.png'
await writeFile(shot, await page.screenshot())

// 2. one-finger drag pans; translation changes but stays clamped inside the plot
const tx0 = zoomed.tx
const midX = box.x + box.width / 2
await touch('touchStart', [{ x: midX, y: cy }])
for (let i = 1; i <= 5; i++) {
  await touch('touchMove', [{ x: midX - i * 20, y: cy }])
  await page.waitForTimeout(30)
}
await touch('touchEnd', [])
await page.waitForTimeout(200)
const panned = await zoomOf()
assert.ok(panned.k === zoomed.k && Math.abs(panned.tx - tx0) > 10, 'drag while zoomed should pan without rescaling')
console.log(`PASS: drag pans while zoomed (tx ${tx0.toFixed(1)} -> ${panned.tx.toFixed(1)})`)

// 2b. zoomed content is clipped to the plot area (no spill over the axis labels / card edge)
const clipInfo = await page.evaluate(() => {
  const g = document.querySelector('.growth-chart > g[clip-path]')
  if (!g || g.getAttribute('transform')) return null
  const id = g.getAttribute('clip-path').match(/#(.+?)\)/)[1]
  const r = document.getElementById(id).querySelector('rect')
  return { x: +r.getAttribute('x'), w: +r.getAttribute('width') }
})
assert.ok(clipInfo && clipInfo.x === 42 && clipInfo.w === 340 - 42 - 20, `zoom content must be clipped to the plot area, got ${JSON.stringify(clipInfo)}`)
console.log('PASS: zoomed content is clipped to the plot area')

// 3. tap while zoomed still picks the tooltip (zoom-aware coordinate mapping)
await touch('touchStart', [{ x: midX, y: cy }])
await touch('touchEnd', [])
await page.waitForTimeout(400)
const tip = page.locator('.chart-crosshair')
assert.ok(await tip.isVisible(), 'tap while zoomed should show the tooltip')
const tipText = (await tip.textContent()).trim()
assert.ok(/kg/.test(tipText), `tooltip should show a weight, got "${tipText}"`)
console.log(`PASS: tap picks the tooltip while zoomed ("${tipText}")`)

// 3b. the tooltip sits on top of the picked point (screen-space clamp), or clamps to a plot edge
const pos = await page.evaluate(() => {
  const svg = document.querySelector('.growth-chart').getBoundingClientRect()
  const line = document.querySelector('.chart-crosshair line').getBoundingClientRect()
  const rect = document.querySelector('.chart-crosshair rect').getBoundingClientRect()
  return {
    lineX: line.left + line.width / 2,
    tipCx: rect.left + rect.width / 2, tipL: rect.left, tipR: rect.right,
    plotL: svg.left + (42 / 340) * svg.width, plotR: svg.left + (320 / 340) * svg.width,
  }
})
const centered = Math.abs(pos.tipCx - pos.lineX) < 25
const edgeClamped = Math.abs(pos.tipL - pos.plotL) < 6 || Math.abs(pos.tipR - pos.plotR) < 6
assert.ok(centered || edgeClamped, `tooltip must sit over the point or clamp to a plot edge: ${JSON.stringify(pos)}`)
console.log(`PASS: tooltip stays on top of the picked point (offset ${Math.abs(pos.tipCx - pos.lineX).toFixed(1)}px)`)

// 4. double-tap resets to the full range
await touch('touchStart', [{ x: midX - 10, y: cy }]); await touch('touchEnd', [])
await page.waitForTimeout(60)
await touch('touchStart', [{ x: midX - 10, y: cy }]); await touch('touchEnd', [])
await page.waitForTimeout(200)
const reset = await zoomOf()
assert.ok(reset.k === 1 && reset.tx === 0, `double-tap should reset zoom, got k=${reset.k} tx=${reset.tx}`)
console.log('PASS: double-tap resets the zoom')
await page.waitForTimeout(400)
const shotFull = 'artifacts/chart-full-range.png'
await writeFile(shotFull, await page.screenshot())
await browser.close()

// 5. Jev confirms the screenshot shows a zoomed-in chart
const KEY = process.env.TYPESAFE_API_KEY
if (!KEY) { console.log('PASS (code only, Jev skipped)'); process.exit(0) }
const res = await fetch('https://api.typesafe.ai/v1/systemone', {
  method: 'POST',
  headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', 'TypeSafe-Danger-Zone-Images': 'true' },
  body: JSON.stringify({
    model: 'jev-latest',
    state: 'Two screenshots of the same growth-chart screen: `zoomed` after a pinch gesture, `full` after a double-tap reset.',
    assets: {
      zoomed: { type: 'image', format: 'png', data_base64: (await readFile(shot)).toString('base64') },
      full: { type: 'image', format: 'png', data_base64: (await readFile(shotFull)).toString('base64') },
    },
    questions: {
      which_zoomed: {
        type: 'choice',
        instructions: 'Which screenshot shows the growth chart zoomed in to a portion of the age range?',
        candidates: ['zoomed', 'full'],
        criteria: {
          zoomed: 'the chart is magnified: only part of the age range fits, reference curves run off the edges, few x-axis labels visible',
          full: 'the whole age range (0-24 months) fits with all x-axis labels (0, 6, 12, 18, 24) visible',
        },
      },
    },
  }),
})
if (!res.ok) throw new Error(`Jev API ${res.status}: ${await res.text()}`)
const { answers } = await res.json()
const { choice, probabilities } = answers.which_zoomed
console.log(`jev which_zoomed: ${choice} p=${probabilities[choice].toFixed(2)} (full: ${JSON.stringify(probabilities)})`)
assert.equal(choice, 'zoomed', 'Jev should pick the pinch-zoomed screenshot')
// shortcut: probability is logged but not gated (hovers 0.7-0.8 run to run) — the Choice's top
// answer is the check, per the calibrated-probability guidance; upgrade to a Noul gate only if
// the choice ever flips to 'full' on a genuinely zoomed screenshot
console.log('PASS: Jev confirms the zoomed chart')
