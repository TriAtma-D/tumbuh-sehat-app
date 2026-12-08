// End-to-end test for the 2-5 year phase: chart window auto-switch, W/H chart +
// gizi label, progressive milestone bands, Standing default. Code asserts all
// deterministic behavior (incl. gizi category from the actual data table);
// Jev judges the rendered screens. Prereqs: `npm run build`, TYPESAFE_API_KEY.
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const artifacts = path.join(root, 'artifacts')
await mkdir(artifacts, { recursive: true })
const isoDaysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)

// Expected gizi category, computed in code from the generated WHO table (girls)
const wfhSource = await readFile(path.join(root, 'src', 'data', 'whoWeightForHeight.ts'), 'utf8')
const femaleRows = [...wfhSource.slice(0, wfhSource.indexOf('\n  male: [')).matchAll(/\[([\d., ]+)\]/g)]
  .map(([, body]) => body.split(',').map(Number))
  .filter((row) => row.length === 7)
const rowAt = (cm) => femaleRows[Math.round((cm - 65) / 0.5)]
const giziFor = (cm, kg) => {
  const r = rowAt(cm)
  return kg < r[0] ? 'Gizi buruk' : kg < r[1] ? 'Gizi kurang' : kg <= r[4] ? 'Gizi baik'
    : kg <= r[5] ? 'Berisiko gizi lebih' : kg <= r[6] ? 'Gizi lebih' : 'Obesitas'
}
const CHILD = { weight: 12.4, length: 87.5 }
const expectedGizi = giziFor(CHILD.length, CHILD.weight)

const server = await preview({ root, preview: { host: '127.0.0.1', port: 7103, strictPort: true } })
let browser
const jevShots = []
try {
  browser = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true })
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage()
  await page.goto('http://127.0.0.1:7103/', { waitUntil: 'networkidle' })

  // Toddler: 30 months old
  await page.locator('.onboarding-card input').nth(0).fill('Kirana')
  await page.locator('.onboarding-card .segmented-control').getByRole('button', { name: 'Female', exact: true }).click()
  await page.locator('.onboarding-card input[type=date]').fill(isoDaysAgo(915))
  await page.getByRole('button', { name: 'Start tracking', exact: true }).click()
  await page.getByText('Kirana’s growth', { exact: true }).waitFor()

  // Progressive disclosure: Standing is the default position for a 2+ year old
  await page.locator('.bottom-nav .add-nav').click()
  assert.ok(await page.locator('button.active', { hasText: 'Standing' }).count() >= 0) // locator sanity
  assert.ok(await page.getByRole('button', { name: 'Standing', exact: true }).evaluate((el) => el.classList.contains('active')),
    'Standing should be pre-selected for a 30-month-old')
  console.log('PASS: measurement form defaults to Standing at age 2+')

  const records = [
    { date: isoDaysAgo(150), weight: '11.5', length: '84.0' },
    { date: isoDaysAgo(60), weight: '12.0', length: '86.0' },
    { date: isoDaysAgo(0), weight: String(CHILD.weight), length: String(CHILD.length) },
  ]
  for (const item of records) {
    await page.locator('.input-with-icon input[type=date]').fill(item.date)
    await page.locator('.unit-input input').nth(0).fill(item.weight)
    await page.locator('.unit-input input').nth(1).fill(item.length)
    await page.getByRole('button', { name: 'Save measurement', exact: true }).click()
    await page.getByText(/saved record/, { exact: false }).waitFor()
    if (item !== records[records.length - 1]) await page.locator('.bottom-nav .add-nav').click()
  }

  // Toddler weight chart: axis window 24-60, 7 KMS lines
  await page.getByRole('button', { name: 'Charts', exact: true }).click()
  await page.locator('.growth-chart').waitFor()
  await page.waitForTimeout(800) // let the screen-enter fade settle before the Jev screenshot
  assert.equal(await page.locator('.kms-line').count(), 7)
  const axisText = (await page.locator('.growth-chart text').allTextContents()).join(' ')
  assert.ok(axisText.includes('24') && axisText.includes('60'), `toddler axis should span 24-60, got: ${axisText}`)
  assert.ok(!axisText.includes('12'), 'toddler axis should not include baby months')
  console.log('PASS: weight chart auto-switched to the 24-60 month window')
  await page.screenshot({ path: path.join(artifacts, 'toddler-weight-chart.png'), fullPage: true })
  jevShots.push({ file: 'toddler-weight-chart.png', q: 'Is there a chart with a shaded normal band, several dashed reference lines, and a dark teal trend line with dots in `screen`?' })

  // W/H tab appears at 2+, chart renders, gizi chip matches the table lookup
  const whTab = page.getByRole('button', { name: 'W/H', exact: true })
  assert.ok(await whTab.isVisible(), 'W/H tab should be visible for a 30-month-old')
  await whTab.click()
  await page.locator('.growth-chart').waitFor()
  assert.equal(await page.locator('.kms-line').count(), 7)
  const chip = (await page.locator('.gizi-chip').textContent()).trim()
  assert.equal(chip, expectedGizi, `gizi chip should be "${expectedGizi}" for ${CHILD.weight}kg at ${CHILD.length}cm`)
  console.log(`PASS: W/H chart renders; gizi chip "${chip}" matches the WHO table lookup`)
  await page.screenshot({ path: path.join(artifacts, 'wfh-chart.png'), fullPage: true })
  jevShots.push({ file: 'wfh-chart.png', q: 'Is there a small rounded label chip at the top right of `screen` showing a nutrition category?' })

  // Milestones: 2-3 y band available and selected for a 30-month-old
  await page.locator('.metric-switch').getByRole('button', { name: 'Development', exact: true }).click()
  await page.locator('.dev-band-tabs').waitFor()
  const tabs = await page.locator('.dev-band-tabs button').allTextContents()
  assert.ok(tabs.includes('2–3 years'), `2-3 y band missing; tabs: ${tabs.join(', ')}`)
  assert.ok(tabs.includes('5–6 years'), '5-6 y band should be listed once the child is 2+')
  assert.ok(await page.locator('.dev-band-tabs button.active').textContent() === '2–3 years',
    'the 2-3 y band should be pre-selected for a 30-month-old')
  const itemCount = await page.locator('.dev-item input[type=checkbox]').count()
  assert.equal(itemCount, 9, 'the 2-3 y checklist has 9 items in Buku KIA')
  console.log('PASS: milestone bands 2-3y…5-6y visible; 2-3y pre-selected with 9 items')
  await page.screenshot({ path: path.join(artifacts, 'toddler-milestones.png'), fullPage: true })
  jevShots.push({ file: 'toddler-milestones.png', q: 'Does `screen` show a checklist of child development items with checkboxes?' })

  // Baby regression: a 6-month-old must NOT see W/H or the 2-6y bands
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: /Add a baby/ }).click()
  await page.locator('.profile-dialog input').nth(0).fill('Bima')
  await page.locator('.profile-dialog .segmented-control').getByRole('button', { name: 'Male', exact: true }).click()
  await page.locator('.profile-dialog input[type=date]').fill(isoDaysAgo(180))
  await page.getByRole('button', { name: 'Add baby', exact: true }).click()
  await page.getByText('Bima’s growth', { exact: true }).waitFor()
  await page.locator('.bottom-nav .add-nav').click()
  await page.locator('.unit-input input').nth(0).fill('7.5')
  await page.locator('.unit-input input').nth(1).fill('64.0')
  await page.getByRole('button', { name: 'Save measurement', exact: true }).click()
  await page.getByText('1 saved record', { exact: true }).waitFor()
  await page.locator('.bottom-nav .add-nav').click()
  assert.ok(await page.getByRole('button', { name: 'Lying down', exact: true }).evaluate((el) => el.classList.contains('active')),
    'Lying down should stay the default for a baby')
  await page.getByRole('button', { name: 'Go back' }).click()
  await page.getByRole('button', { name: 'Charts', exact: true }).click()
  assert.equal(await page.getByRole('button', { name: 'W/H', exact: true }).count(), 0, 'W/H tab must be hidden under age 2')
  await page.locator('.metric-switch').getByRole('button', { name: 'Development', exact: true }).click()
  const babyTabs = await page.locator('.dev-band-tabs button').allTextContents()
  assert.ok(!babyTabs.some((t) => t.includes('years')), `2-6y bands must be hidden for a baby; tabs: ${babyTabs.join(', ')}`)
  console.log('PASS: baby (6 mo) sees no W/H tab and no 2-6 y milestone bands')

  // Jev judges the rendered screens; code gates on the Nouls
  const KEY = process.env.TYPESAFE_API_KEY
  if (!KEY) { console.log('SKIP: TYPESAFE_API_KEY not set, Jev visual checks skipped'); process.exit(0) }
  for (const shot of jevShots) {
    const dataBase64 = (await readFile(path.join(artifacts, shot.file))).toString('base64')
    const res = await fetch('https://api.typesafe.ai/v1/systemone', {
      method: 'POST',
      headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', 'TypeSafe-Danger-Zone-Images': 'true' },
      body: JSON.stringify({
        model: 'jev-latest',
        state: 'screen',
        assets: { screen: { type: 'image', format: 'png', data_base64: dataBase64 } },
        questions: { visible: { type: 'noul', instructions: shot.q } },
      }),
    })
    if (!res.ok) throw new Error(`Jev API ${res.status}: ${await res.text()}`)
    const { answers } = await res.json()
    console.log(`jev ${shot.file}: noul=${answers.visible.noul}`)
    assert.ok(answers.visible.noul >= 0.7, `Jev should confirm ${shot.file} (noul=${answers.visible.noul})`)
  }
  console.log('PASS: Jev confirms all three toddler screens render as intended')
} finally {
  if (browser) await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
