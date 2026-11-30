import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const artifacts = path.join(root, 'artifacts')
await mkdir(artifacts, { recursive: true })

const server = await preview({
  root,
  preview: { host: '127.0.0.1', port: 7100, strictPort: true },
})

let browser
const errors = []
try {
  browser = await chromium.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
  })
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('http://127.0.0.1:7100/', { waitUntil: 'networkidle' })
  await page.locator('.onboarding-card input').nth(0).fill('Ayla')
  await page.locator('.onboarding-card .segmented-control').getByRole('button', { name: 'Female', exact: true }).click()
  await page.locator('.onboarding-card input[type=date]').fill('2026-03-16')
  await page.getByRole('button', { name: 'Start tracking', exact: true }).click()
  await page.getByText('Ayla’s growth', { exact: true }).waitFor()
  await page.getByRole('button', { name: /Add the first measurement/ }).waitFor()
  assert.equal(await page.locator('.metric-card').count(), 0)

  await page.getByRole('button', { name: 'History', exact: true }).click()
  await page.locator('.history-screen').waitFor()
  await page.goBack()
  await page.getByText('Ayla’s growth', { exact: true }).waitFor()

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: /Baby profile/ }).click()
  await page.locator('.profile-dialog').waitFor()
  await page.goBack()
  assert.equal(await page.locator('.profile-dialog').count(), 0)
  await page.locator('.care-screen').waitFor()
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await page.screenshot({ path: path.join(artifacts, 'desktop-home.png'), fullPage: true })

  await page.locator('.bottom-nav .add-nav').click()
  await page.locator('.unit-input input').nth(0).fill('8.1')
  await page.locator('.unit-input input').nth(1).fill('69.0')
  await page.locator('textarea').fill('Browser validation record')
  await page.getByRole('button', { name: 'Save measurement', exact: true }).click()
  await page.getByText('1 saved record', { exact: true }).waitFor()
  assert.equal(await page.locator('.history-card').count(), 1)

  await page.locator('.history-card').first().getByRole('button', { name: 'Edit measurement' }).click()
  await page.locator('.unit-input input').nth(0).fill('8.2')
  await page.getByRole('button', { name: 'Update measurement', exact: true }).click()
  await page.getByText('Measurement updated', { exact: true }).waitFor()
  assert.ok(await page.locator('.history-card').first().getByText('8.2', { exact: true }).isVisible())

  await page.locator('.history-card').first().getByRole('button', { name: 'Delete measurement' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.getByText('0 saved records', { exact: true }).waitFor()
  assert.equal(await page.locator('.history-card').count(), 0)

  await page.locator('.bottom-nav .add-nav').click()
  await page.locator('.unit-input input').nth(0).fill('8.1')
  await page.locator('.unit-input input').nth(1).fill('69.0')
  await page.getByRole('button', { name: 'Save measurement', exact: true }).click()
  await page.getByText('1 saved record', { exact: true }).waitFor()

  await page.getByRole('button', { name: 'Charts', exact: true }).click()
  assert.equal(await page.locator('.kms-line').count(), 7)
  assert.ok(await page.locator('.kms-band').isVisible())
  await page.locator('.metric-switch').getByRole('button', { name: 'Length', exact: true }).click()
  assert.equal(await page.locator('.kms-line').count(), 7)
  assert.ok(await page.locator('.chart-reference').isVisible())

  await page.locator('.metric-switch').getByRole('button', { name: 'Development', exact: true }).click()
  await page.locator('.dev-tip-btn').first().click()
  await page.locator('.tip-dialog').waitFor()
  await page.getByRole('button', { name: 'Mengerti', exact: true }).click()
  assert.equal(await page.locator('.tip-dialog').count(), 0)
  // Checklist is always open inline — ticking autosaves; done items sink to the bottom
  const boxes = page.locator('.dev-item input[type=checkbox]')
  const boxCount = await boxes.count()
  assert.ok(boxCount >= 8)
  for (let i = 0; i < boxCount; i++) await boxes.first().check()
  assert.ok(await page.locator('.dev-result.pass').isVisible())
  assert.ok((await page.locator('.dev-progress-seg').last().locator('.dev-progress-fill').getAttribute('style')).includes('100%'))
  await boxes.first().uncheck()
  assert.ok((await page.locator('.dev-progress-seg').last().locator('.dev-progress-fill').getAttribute('style')).includes('90%'))
  await boxes.first().check()
  await page.locator('.metric-switch').getByRole('button', { name: 'Weight', exact: true }).click()
  await page.getByRole('button', { name: 'Understanding this chart', exact: false }).click()
  assert.ok(await page.getByText('Each dot represents one saved measurement.', { exact: false }).isVisible())
  await page.screenshot({ path: path.join(artifacts, 'desktop-chart.png'), fullPage: true })

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: /Baby profile/ }).click()
  await page.locator('.profile-dialog').waitFor()
  await page.getByRole('button', { name: /Delete this profile/ }).click()
  await page.locator('.confirm-dialog').waitFor()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.locator('.profile-dialog .icon-button').click()

  await page.getByRole('button', { name: /Add a baby/ }).click()
  await page.locator('.profile-dialog input').nth(0).fill('Kirana')
  await page.locator('.profile-dialog .segmented-control').getByRole('button', { name: 'Female', exact: true }).click()
  await page.locator('.profile-dialog input[type=date]').fill('2026-01-10')
  await page.getByRole('button', { name: 'Add baby', exact: true }).click()
  await page.getByText('Kirana’s growth', { exact: true }).waitFor()
  await page.getByRole('button', { name: /Add the first measurement/ }).waitFor()

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: /Ayla/ }).click()
  await page.getByText('Ayla’s growth', { exact: true }).waitFor()
  assert.equal(await page.locator('.metric-card').count(), 2)
  await page.getByRole('button', { name: 'Home', exact: true }).click()

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
  const mobilePage = await mobile.newPage()
  mobilePage.on('pageerror', (error) => errors.push(error.message))
  await mobilePage.goto('http://127.0.0.1:7100/', { waitUntil: 'networkidle' })
  await mobilePage.locator('.onboarding-card input').nth(0).fill('Ayla')
  await mobilePage.locator('.onboarding-card .segmented-control').getByRole('button', { name: 'Female', exact: true }).click()
  await mobilePage.locator('.onboarding-card input[type=date]').fill('2026-03-16')
  await mobilePage.getByRole('button', { name: 'Start tracking', exact: true }).click()
  await mobilePage.getByText('Ayla’s growth', { exact: true }).waitFor()
  await mobilePage.screenshot({ path: path.join(artifacts, 'mobile-home.png'), fullPage: true })
  assert.ok(await mobilePage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))

  await mobilePage.locator('.bottom-nav .add-nav').click()
  await mobilePage.waitForTimeout(350)
  await mobilePage.screenshot({ path: path.join(artifacts, 'mobile-add.png'), fullPage: true })
  await mobilePage.getByRole('button', { name: 'Go back' }).click()
  await mobilePage.getByRole('button', { name: 'Charts', exact: true }).click()
  await mobilePage.waitForTimeout(350)
  await mobilePage.screenshot({ path: path.join(artifacts, 'mobile-chart.png'), fullPage: true })

  assert.deepEqual(errors, [])
  console.log('PASS: onboarding, desktop rendering, mobile layout, add, edit, delete, charts, settings, and reference lines')
  console.log(`Screenshots: ${artifacts}`)
} finally {
  if (browser) await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
