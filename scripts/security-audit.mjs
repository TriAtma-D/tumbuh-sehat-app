// Security audit: Jev judges every tracked text file for contextual secrets
// and private personal information that regex scans miss. Code scans are run
// separately (known secret strings + credential regexes, working tree + history).
// Gate (code): noul >= 0.5 -> FAIL, 0.3-0.5 -> REVIEW, < 0.3 -> pass.
// Prereqs: TYPESAFE_API_KEY set. Run: node scripts/security-audit.mjs
import { execSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const KEY = process.env.TYPESAFE_API_KEY
if (!KEY) throw new Error('Set TYPESAFE_API_KEY')

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// Generated/vendored files: covered by the code scan, not worth Jev's judgment
const EXCLUDE = new Set([
  'android/app/src/main/assets/index.html',
  'android/build/reports/problems/problems-report.html',
  'package-lock.json',
  'android/gradle/wrapper/LICENSE.gradle',
  'android/gradle/wrapper/NOTICE.gradle',
  // generated WHO reference tables: pure numeric data, blows the request token limit
  'src/data/kmsWeightForAge.ts',
  'src/data/whoHeightForAge.ts',
  'src/data/whoWeightForHeight.ts',
  'src/data/whoLengthForAge.ts',
])

const files = execSync('git ls-files', { cwd: root, encoding: 'utf8' })
  .split('\n').filter(Boolean)
  .filter((f) => !EXCLUDE.has(f) && !/\.(png|jpg|jar|pdf|aab|apk|xlsx)$/i.test(f))

const read = async (f) => {
  try { return await readFile(path.join(root, f), 'utf8') } catch { return '' }
}

// Batch files into requests of ~60KB of state
const batches = []
let current = [], size = 0
for (const f of files) {
  const content = await read(f)
  if (current.length > 0 && size + content.length > 60000) {
    batches.push(current); current = []; size = 0
  }
  current.push({ f, content }); size += content.length
}
if (current.length) batches.push(current)

let failures = 0, reviews = 0
for (const batch of batches) {
  const state = { files: Object.fromEntries(batch.map(({ f, content }) => [f, content])) }
  const questions = {}
  for (const { f } of batch) {
    questions[`secret:${f}`] = {
      type: 'noul',
      instructions: `Does the file at \`files.${f}\` contain any credential: an API key, password, access token, private key, or database connection string with a password?`,
      criteria: {
        'true': 'A real credential value is written in the file.',
        'false': 'No credential value is present; placeholders, variable names, and instructions to set env vars do not count.',
      },
    }
    questions[`pii:${f}`] = {
      type: 'noul',
      instructions: `Does the file at \`files.${f}\` contain private personal information such as a home address, phone number, national ID number, or financial account number?`,
      criteria: {
        'true': 'Private personal data of a real person is written in the file.',
        'false': 'No private personal data; names of public standards, product names, and code identifiers do not count.',
      },
    }
  }
  const res = await fetch('https://api.typesafe.ai/v1/systemone', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'jev-latest', state, questions }),
  })
  if (!res.ok) throw new Error(`Jev API ${res.status}: ${await res.text()}`)
  const { answers } = await res.json()
  for (const { f } of batch) {
    const secret = answers[`secret:${f}`].noul
    const pii = answers[`pii:${f}`].noul
    const worst = Math.max(secret, pii)
    const verdict = worst >= 0.5 ? 'FAIL' : worst >= 0.3 ? 'REVIEW' : 'pass'
    if (verdict === 'FAIL') failures++
    if (verdict === 'REVIEW') reviews++
    if (verdict !== 'pass') console.log(`${verdict}  ${f}  secret=${secret} pii=${pii}`)
  }
  console.log(`batch done: ${batch.length} files, cumulative FAIL=${failures} REVIEW=${reviews}`)
}
console.log(`\nAudited ${files.length} files in ${batches.length} requests. FAIL=${failures} REVIEW=${reviews}`)
process.exit(failures > 0 ? 1 : 0)
