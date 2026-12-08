// Dark theme regression sweep: code asserts dark surfaces, Jev judges readability
// on every screen. Prereqs: dev server running on :7100, TYPESAFE_API_KEY for Jev.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage()
await page.goto('http://localhost:7100/', { waitUntil: 'networkidle' })
await page.evaluate(() => localStorage.setItem('tumbuh-theme', 'dark'))
await page.reload({ waitUntil: 'networkidle' })
await page.locator('.onboarding-card input').nth(0).fill('Ayla')
await page.locator('.onboarding-card .segmented-control').getByRole('button', { name: 'Female', exact: true }).click()
await page.locator('.onboarding-card input[type=date]').fill('2026-03-16')
await page.getByRole('button', { name: 'Start tracking', exact: true }).click()
await page.getByText('Ayla’s growth', { exact: true }).waitFor()
await page.locator('.bottom-nav .add-nav').click()
await page.locator('.unit-input input').nth(0).fill('8.1')
await page.locator('.unit-input input').nth(1).fill('69.0')
await page.getByRole('button', { name: 'Save measurement', exact: true }).click()
await page.getByText('1 saved record', { exact: true }).waitFor()

// the reported bug: active settings row must be dark in dark theme
await page.getByRole('button', { name: 'Settings', exact: true }).click()
await page.locator('.setting-row').first().waitFor()
const rowBg = await page.evaluate(() => getComputedStyle(document.querySelector('.setting-row.active-baby')).backgroundColor)
const [r, g, b] = rowBg.match(/\d+/g).map(Number)
assert.ok(r < 80 && g < 100 && b < 100, `active row must be dark in dark theme, got ${rowBg}`)
console.log(`PASS: active settings row is dark (${rowBg})`)

// the reported bug: latest-measurement value was hardcoded #173b37, invisible on dark cards
await page.getByRole('button', { name: 'Home', exact: true }).click()
await page.locator('button.metric-card > strong').first().waitFor()
const valueColor = await page.evaluate(() => getComputedStyle(document.querySelector('button.metric-card > strong')).color)
assert.equal(valueColor, 'rgb(232, 245, 241)', `latest-measurement value must be light in dark theme, got ${valueColor}`)
console.log(`PASS: latest-measurement value is light in dark theme (${valueColor})`)

// the reported bug: Posyandu date block was brand-strong #115e59 on a dark card
const visitColor = await page.evaluate(() => getComputedStyle(document.querySelector('.visit-date-block strong')).color)
assert.equal(visitColor, 'rgb(232, 245, 241)', `Posyandu date block must be light in dark theme, got ${visitColor}`)
console.log(`PASS: Posyandu date block is light in dark theme (${visitColor})`)

// the reported bug: growth-screen "Latest" value was hardcoded #143532
await page.locator('button.metric-card').first().click()
await page.locator('.chart-card-header strong').waitFor()
const headerColor = await page.evaluate(() => getComputedStyle(document.querySelector('.chart-card-header strong')).color)
assert.equal(headerColor, 'rgb(232, 245, 241)', `growth-screen latest value must be light in dark theme, got ${headerColor}`)
console.log(`PASS: growth-screen latest value is light in dark theme (${headerColor})`)
await page.goBack()
await page.waitForTimeout(400)

// sweep all screens: screenshot each, Jev flags unreadable text
const shots = []
const grab = async (name) => {
  await page.waitForTimeout(650) // let transitions settle
  const file = `artifacts/dark-${name}.png`
  await page.screenshot({ path: file, fullPage: true })
  shots.push({ name, file })
}
await grab('settings')
await page.getByRole('button', { name: 'Home', exact: true }).click()
await grab('home')
await page.getByRole('button', { name: 'History', exact: true }).click()
await grab('history')
await page.getByRole('button', { name: 'Charts', exact: true }).click()
await grab('charts')
await page.locator('.metric-switch').getByRole('button', { name: 'Development', exact: true }).click()
await grab('development')
await browser.close()

const KEY = process.env.TYPESAFE_API_KEY
if (!KEY) { console.log('PASS (code only, Jev skipped)'); process.exit(0) }
let failures = 0
for (const shot of shots) {
  const res = await fetch('https://api.typesafe.ai/v1/systemone', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', 'TypeSafe-Danger-Zone-Images': 'true' },
    body: JSON.stringify({
      model: 'jev-latest', state: 'screen',
      assets: { screen: { type: 'image', format: 'png', data_base64: (await readFile(shot.file)).toString('base64') } },
      questions: {
        readable: { type: 'noul', instructions: 'Is all text on this dark-themed app screen clearly readable — light text on dark surfaces, with no light text stuck on light backgrounds and no glaring white areas?' },
      },
    }),
  })
  const { answers } = await res.json()
  console.log(`jev ${shot.name}: readable=${answers.readable.noul}`)
  if (answers.readable.noul < 0.7) failures++
}
assert.equal(failures, 0, `${failures} screen(s) flagged unreadable in dark mode`)
console.log('PASS: all screens readable in dark mode, Jev confirms')
