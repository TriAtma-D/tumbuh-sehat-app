// Double-back-to-exit: Jev confirms the first back at Home shows the exit
// notice toast (the code contract is covered by test-back-navigation.mjs).
// Prereqs: dev server on :7100, TYPESAFE_API_KEY in env (never committed).
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage()
await page.goto('http://localhost:7100/', { waitUntil: 'networkidle' })

// fresh state so onboarding shows
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'networkidle' })
await page.locator('.onboarding-card input').nth(0).fill('Ayla')
await page.locator('.onboarding-card .segmented-control').getByRole('button', { name: 'Female', exact: true }).click()
await page.locator('.onboarding-card input[type=date]').fill('2026-03-16')
await page.getByRole('button', { name: 'Start tracking', exact: true }).click()
await page.getByText('Ayla’s growth', { exact: true }).waitFor()

// need one app navigation so there is a history entry to pop (fresh onboarding
// has a single entry: goBack would fire no popstate and show no notice)
await page.getByRole('button', { name: 'Settings', exact: true }).click()
await page.getByRole('button', { name: 'Home', exact: true }).click()

await page.goBack() // first back at Home: notice toast, app stays
await page.waitForTimeout(400)
await mkdir('artifacts', { recursive: true })
const file = 'artifacts/double-back-notice.png'
await writeFile(file, await page.screenshot())
await browser.close()

const KEY = process.env.TYPESAFE_API_KEY
if (!KEY) { console.log('PASS (code only, Jev skipped)'); process.exit(0) }

const payload = {
  model: 'jev-latest', state: 'screen',
  assets: { screen: { type: 'image', format: 'png', data_base64: (await readFile(file)).toString('base64') } },
  questions: {
    notice_visible: { type: 'noul', instructions: 'Does this mobile app screen show a visible toast/snackbar notice (typically near the bottom) telling the user to press back again to leave or exit the app, overlaid on the home screen?' },
  },
}
const res = await fetch('https://api.typesafe.ai/v1/systemone', {
  method: 'POST',
  headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', 'TypeSafe-Danger-Zone-Images': 'true' },
  body: JSON.stringify(payload),
})
if (!res.ok) throw new Error(`Jev API ${res.status}: ${await res.text()}`)
const { answers } = await res.json()
console.log(`jev double-back notice: ${answers.notice_visible.noul}`)
if (answers.notice_visible.noul < 0.7) throw new Error('Jev did not confirm the exit notice toast')
console.log('PASS: Jev confirms the double-back exit notice is visible')
