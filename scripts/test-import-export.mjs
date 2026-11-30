// End-to-end test for JSON import/export (Settings > Data).
// Code asserts the round-trip (export -> delete -> import restores data) and
// rejects garbage files; Jev judges the rendered Settings screen.
// Prereqs: `npm run build` first, TYPESAFE_API_KEY set for the Jev part.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const artifacts = path.join(root, 'artifacts')
await mkdir(artifacts, { recursive: true })
const isoDaysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)

const server = await preview({ root, preview: { host: '127.0.0.1', port: 7102, strictPort: true } })
let browser
try {
  browser = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true })
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })).newPage()
  await page.goto('http://127.0.0.1:7102/', { waitUntil: 'networkidle' })

  await page.locator('.onboarding-card input').nth(0).fill('Ayla')
  await page.locator('.onboarding-card .segmented-control').getByRole('button', { name: 'Female', exact: true }).click()
  await page.locator('.onboarding-card input[type=date]').fill(isoDaysAgo(250))
  await page.getByRole('button', { name: 'Start tracking', exact: true }).click()
  await page.getByText('Ayla’s growth', { exact: true }).waitFor()
  await page.locator('.bottom-nav .add-nav').click()
  await page.locator('.unit-input input').nth(0).fill('8.1')
  await page.locator('.unit-input input').nth(1).fill('69.0')
  await page.getByRole('button', { name: 'Save measurement', exact: true }).click()
  await page.getByText('1 saved record', { exact: true }).waitFor()

  // Export: capture the browser download and verify the payload in code
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByText('Data', { exact: true }).waitFor()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Export data/ }).click(),
  ])
  const backupPath = path.join(artifacts, 'tumbuh-backup-test.json')
  await download.saveAs(backupPath)
  const backup = JSON.parse(await readFile(backupPath, 'utf8'))
  assert.equal(backup.app, 'tumbuh-sehat')
  assert.equal(backup.version, 1)
  assert.equal(backup.babies.length, 1)
  assert.equal(backup.babies[0].name, 'Ayla')
  assert.equal(backup.babies[0].measurements.length, 1)
  assert.equal(backup.babies[0].measurements[0].weight, 8.1)
  assert.ok(Array.isArray(backup.babies[0].milestones))
  console.log('PASS: export produces a valid JSON backup')

  // Jev judges the rendered Settings screen; code gates on the Noul
  const shot = path.join(artifacts, 'settings-data.png')
  await page.screenshot({ path: shot, fullPage: true })
  const KEY = process.env.TYPESAFE_API_KEY
  if (KEY) {
    const dataBase64 = (await readFile(shot)).toString('base64')
    const res = await fetch('https://api.typesafe.ai/v1/systemone', {
      method: 'POST',
      headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', 'TypeSafe-Danger-Zone-Images': 'true' },
      body: JSON.stringify({
        model: 'jev-latest',
        state: 'screen',
        assets: { screen: { type: 'image', format: 'png', data_base64: dataBase64 } },
        questions: {
          data_section: {
            type: 'noul',
            instructions: 'Does `screen` show a "Data" section with an "Export data" option and an "Import data" option?',
          },
        },
      }),
    })
    if (!res.ok) throw new Error(`Jev API ${res.status}: ${await res.text()}`)
    const { answers } = await res.json()
    console.log(`jev data_section=${answers.data_section.noul}`)
    assert.ok(answers.data_section.noul >= 0.7, `Jev should see the Data section (noul=${answers.data_section.noul})`)
    console.log('PASS: Jev confirms the Data section renders with both options')
  } else {
    console.log('SKIP: TYPESAFE_API_KEY not set, Jev visual check skipped')
  }

  // Garbage file: rejected with a toast, no dialog, data untouched
  const garbagePath = path.join(artifacts, 'garbage-test.json')
  await writeFile(garbagePath, '{"hello":"world"}')
  await page.locator('input[type=file]').setInputFiles(garbagePath)
  await page.getByText('Not a Tumbuh Sehat backup file', { exact: true }).waitFor()
  assert.equal(await page.locator('.confirm-dialog').count(), 0)
  console.log('PASS: invalid file is rejected without side effects')

  // Delete the measurement, then restore it via import
  await page.getByRole('button', { name: 'History', exact: true }).click()
  await page.locator('.history-card').first().getByRole('button', { name: 'Delete measurement' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.getByText('0 saved records', { exact: true }).waitFor()

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.locator('input[type=file]').setInputFiles(backupPath)
  await page.locator('.confirm-dialog').waitFor()
  await page.getByRole('button', { name: 'Import', exact: true }).click()
  await page.getByText('Backup imported', { exact: true }).waitFor()

  await page.getByRole('button', { name: 'History', exact: true }).click()
  await page.getByText('1 saved record', { exact: true }).waitFor()
  assert.ok(await page.locator('.history-card').first().getByText('8.1', { exact: true }).isVisible())
  console.log('PASS: import restores the deleted measurement (round-trip)')
  console.log(`Artifacts: ${artifacts}`)
} finally {
  if (browser) await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
