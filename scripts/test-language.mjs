// Language switch test: English default, Indonesian via Settings > Bahasa.
// Code asserts dictionary completeness (every key exists in both languages),
// key UI strings switch, and persistence; Jev judges the Indonesian screens.
// Prereqs: dev server on :7100, TYPESAFE_API_KEY for Jev.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

// Dictionary completeness: both languages define the same keys (parsed from the source)
const i18nSource = await readFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/i18n.ts'), 'utf8')
const keysOf = (section) => [...i18nSource.slice(i18nSource.indexOf(section)).matchAll(/^  '([\w.]+)':/gm)].map(([, key]) => key)
const enKeys = keysOf("export const en")
const idKeys = keysOf("export const id")
const missing = enKeys.filter((key) => !idKeys.includes(key))
const extra = idKeys.filter((key) => !enKeys.includes(key))
assert.equal(missing.length, 0, `Indonesian dictionary missing keys: ${missing.join(', ')}`)
assert.equal(extra.length, 0, `Indonesian dictionary has unknown keys: ${extra.join(', ')}`)
console.log(`PASS: dictionaries complete (${enKeys.length} keys in both languages)`)

const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage()
await page.goto('http://localhost:7100/', { waitUntil: 'networkidle' })

// default is English
assert.ok(await page.getByRole('button', { name: 'Start tracking', exact: true }).isVisible(), 'default must be English')
assert.equal(await page.evaluate(() => localStorage.getItem('tumbuh-lang') ?? 'en'), 'en')

// switch to Indonesian via the Settings UI (onboard first)
await page.locator('.onboarding-card input').nth(0).fill('Ayla')
await page.locator('.onboarding-card .segmented-control').getByRole('button', { name: 'Female', exact: true }).click()
await page.locator('.onboarding-card input[type=date]').fill('2026-03-16')
await page.getByRole('button', { name: 'Start tracking', exact: true }).click()
await page.getByText('Ayla’s growth', { exact: true }).waitFor()
await page.getByRole('button', { name: 'Settings', exact: true }).click()
await page.locator('.setting-row', { hasText: 'Bahasa Indonesia' }).click()
await page.waitForTimeout(150)

assert.equal(await page.evaluate(() => localStorage.getItem('tumbuh-lang')), 'id')
assert.equal(await page.evaluate(() => document.documentElement.lang), 'id')
assert.ok(await page.getByRole('button', { name: 'Beranda', exact: true }).isVisible(), 'bottom nav must be Indonesian')
console.log('PASS: switch to Bahasa Indonesia via Settings; nav + persistence verified')

// key strings across screens are Indonesian
assert.ok(await page.getByRole('button', { name: 'Riwayat', exact: true }).isVisible())
assert.ok(await page.getByRole('button', { name: 'Grafik', exact: true }).isVisible())
await page.getByRole('button', { name: 'Beranda', exact: true }).click()
assert.ok(await page.getByText('Selamat pagi, Bunda', { exact: false }).first().isVisible(), 'home greeting Indonesian')
await page.locator('.bottom-nav .add-nav').click()
assert.ok(await page.getByText('Pengukuran baru', { exact: true }).isVisible(), 'add screen title Indonesian')
assert.ok(await page.getByRole('button', { name: 'Telentang', exact: true }).isVisible(), 'position options Indonesian')
await page.getByRole('button', { name: 'Kembali' }).click()
console.log('PASS: home, add form, and nav strings are Indonesian')

// screenshots for Jev: settings + home in Indonesian
const shots = []
await page.getByRole('button', { name: 'Pengaturan', exact: true }).click()
await page.waitForTimeout(250)
await page.screenshot({ path: 'artifacts/lang-id-settings.png', fullPage: true })
shots.push({ file: 'artifacts/lang-id-settings.png', q: 'Is `screen` an app settings screen written in the Indonesian language (Bahasa Indonesia)?' })
await page.getByRole('button', { name: 'Beranda', exact: true }).click()
await page.waitForTimeout(250)
await page.screenshot({ path: 'artifacts/lang-id-home.png', fullPage: true })
shots.push({ file: 'artifacts/lang-id-home.png', q: 'Is `screen` a baby growth tracking app home screen written in the Indonesian language (Bahasa Indonesia)?' })
await browser.close()

const KEY = process.env.TYPESAFE_API_KEY
if (!KEY) { console.log('SKIP Jev'); process.exit(0) }
for (const shot of shots) {
  const res = await fetch('https://api.typesafe.ai/v1/systemone', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', 'TypeSafe-Danger-Zone-Images': 'true' },
    body: JSON.stringify({
      model: 'jev-latest', state: 'screen',
      assets: { screen: { type: 'image', format: 'png', data_base64: (await readFile(shot.file)).toString('base64') } },
      questions: { indonesian: { type: 'noul', instructions: shot.q } },
    }),
  })
  const { answers } = await res.json()
  console.log(`jev ${path.basename(shot.file)}: ${answers.indonesian.noul}`)
  assert.ok(answers.indonesian.noul >= 0.7, `Jev should confirm Indonesian on ${shot.file}`)
}
console.log('PASS: Jev confirms the Indonesian UI')
