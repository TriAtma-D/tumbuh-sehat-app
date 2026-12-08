// Back-navigation contract: back walks to the previous screen step by step until
// Home; revisiting a screen (tab tap) resets the trail below it; at Home, back
// exits the app (page navigates away). Prereqs: dev server on :7100.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage()
await page.goto('http://localhost:7100/', { waitUntil: 'networkidle' })
await page.locator('.onboarding-card input').nth(0).fill('Ayla')
await page.locator('.onboarding-card .segmented-control').getByRole('button', { name: 'Female', exact: true }).click()
await page.locator('.onboarding-card input[type=date]').fill('2026-03-16')
await page.getByRole('button', { name: 'Start tracking', exact: true }).click()
await page.getByText('Ayla’s growth', { exact: true }).waitFor()

const screenNow = () => page.evaluate(() => {
  if (document.querySelector('.form-screen')) return 'Add'
  const active = document.querySelector('.bottom-nav button.active')
  return active ? active.textContent.trim() : null
})
const back = async () => { await page.goBack(); await page.waitForTimeout(250) }

// 1. linear walk: home -> settings -> charts -> history, back steps through to home
await page.getByRole('button', { name: 'Settings', exact: true }).click()
await page.getByRole('button', { name: 'Charts', exact: true }).click()
await page.getByRole('button', { name: 'History', exact: true }).click()
for (const expected of ['Charts', 'Settings', 'Home']) {
  await back()
  assert.equal(await screenNow(), expected, `back should land on ${expected}`)
}
console.log('PASS: back walks previous screens step by step to Home')

// 2. revisit truncates: home -> settings -> home (tab); first back = notice, second back exits
await page.getByRole('button', { name: 'Settings', exact: true }).click()
assert.equal(await screenNow(), 'Settings')
await page.getByRole('button', { name: 'Home', exact: true }).click()
assert.equal(await screenNow(), 'Home')

await page.goBack()
await page.waitForTimeout(300)
assert.ok(page.url().includes('localhost:7100'), 'first back at Home must NOT leave the app')
assert.ok(await page.getByText('Press back again to leave', { exact: true }).isVisible(), 'first back shows the leave notice')
console.log('PASS: first back at Home shows the exit notice and stays')

let navigatedAway = false
page.once('framenavigated', () => { navigatedAway = true })
await page.goBack() // second back within the window: browser fallback walks to the bottom entry
await page.waitForTimeout(600)
assert.ok(await page.evaluate(() => !window.history.state?.screen), 'second back should consume entries to the initial one')
await page.goBack() // final physical back leaves the page
await page.waitForTimeout(500)
assert.ok(navigatedAway || !page.url().includes('localhost:7100'), 'after the notice, back must leave the app')
console.log('PASS: second back at Home exits')

// 3. add form: home -> add -> back -> home -> back -> exit
await page.goto('http://localhost:7100/', { waitUntil: 'networkidle' }) // fresh entry point; baby persists from onboarding
await page.reload({ waitUntil: 'networkidle' })
await page.getByText('Ayla’s growth', { exact: true }).waitFor()
await page.locator('.bottom-nav .add-nav').click()
assert.equal(await screenNow(), 'Add')
await back()
assert.equal(await screenNow(), 'Home', 'back from the add form returns Home')

// 4. double-back from a cold start at Home
await page.goBack()
await page.waitForTimeout(300)
assert.ok(page.url().includes('localhost:7100'), 'first back shows the notice, app stays')
page.once('framenavigated', () => { navigatedAway = true })
await page.goBack()
await page.waitForTimeout(600)
await page.goBack()
await page.waitForTimeout(500)
assert.ok(navigatedAway || !page.url().includes('localhost:7100'), 'double back at Home exits')
console.log('PASS: double-back-to-exit works from a cold Home start')

// 5. true cold start (fresh context, single history entry): the reported device bug —
// back at Home must show the notice, not exit instantly; second back exits.
{
  const coldPage = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage()
  await coldPage.goto('http://localhost:7100/', { waitUntil: 'networkidle' })
  await coldPage.evaluate(() => localStorage.clear())
  await coldPage.reload({ waitUntil: 'networkidle' })
  await coldPage.locator('.onboarding-card input').nth(0).fill('Bima')
  await coldPage.locator('.onboarding-card .segmented-control').getByRole('button', { name: 'Male', exact: true }).click()
  await coldPage.locator('.onboarding-card input[type=date]').fill('2026-05-01')
  await coldPage.getByRole('button', { name: 'Start tracking', exact: true }).click()
  await coldPage.getByText('Bima’s growth', { exact: true }).waitFor()

  await coldPage.goBack()
  await coldPage.waitForTimeout(300)
  assert.ok(coldPage.url().includes('localhost:7100'), 'cold-start first back must NOT leave the app')
  assert.ok(await coldPage.getByText('Press back again to leave', { exact: true }).isVisible(), 'cold-start first back shows the leave notice')
  console.log('PASS: cold-start first back at Home shows the notice and stays')

  let coldNavigated = false
  coldPage.once('framenavigated', () => { coldNavigated = true })
  await coldPage.goBack() // second back within the window: consumes to the initial entry
  await coldPage.waitForTimeout(600)
  await coldPage.goBack() // final physical back leaves (Android exits via the bridge on the second back)
  await coldPage.waitForTimeout(500)
  assert.ok(coldNavigated || !coldPage.url().includes('localhost:7100'), 'cold-start double back at Home exits')
  console.log('PASS: cold-start double-back exits')
}

await browser.close()
console.log('PASS: back navigation contract holds')
