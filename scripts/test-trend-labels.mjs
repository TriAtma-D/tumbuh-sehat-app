// Cross-checks the trend-label logic in src/App.tsx against Jev's judgment.
// Direction is arithmetic, so code decides the label; Jev independently judges
// "did it decrease?" and we assert both agree. Run: node scripts/test-trend-labels.mjs
const KEY = process.env.TYPESAFE_API_KEY
if (!KEY) throw new Error('Set TYPESAFE_API_KEY')

// Same rule as App.tsx: delta < 0 -> red down, else green up
const label = (prev, latest) => (latest - prev < 0 ? 'down/red' : 'up/green')

const cases = [
  { id: 'weight_decrease', metric: 'weight_kg', prev: 7.4, latest: 7.1 },
  { id: 'weight_increase', metric: 'weight_kg', prev: 6.8, latest: 7.0 },
  { id: 'weight_equal', metric: 'weight_kg', prev: 7.0, latest: 7.0 },
  { id: 'length_decrease', metric: 'length_cm', prev: 66.0, latest: 65.5 },
  { id: 'length_increase', metric: 'length_cm', prev: 64.0, latest: 64.8 },
]

const state = {
  cases: Object.fromEntries(cases.map((c) => [c.id, { previous: c.prev, latest: c.latest }])),
}
const questions = Object.fromEntries(cases.map((c) => [
  c.id,
  {
    type: 'noul',
    instructions: `In \`cases.${c.id}\`, is the latest ${c.metric === 'weight_kg' ? 'weight in kg' : 'length in cm'} lower than the previous one?`,
  },
]))

const res = await fetch('https://api.typesafe.ai/v1/systemone', {
  method: 'POST',
  headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ model: 'jev-latest', state, questions }),
})
if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`)
const { answers } = await res.json()

let failed = 0
for (const c of cases) {
  const noul = answers[c.id].noul
  const jevSaysDown = noul > 0.5
  const codeLabel = label(c.prev, c.latest)
  const agree = jevSaysDown === (codeLabel === 'down/red')
  if (!agree) failed++
  console.log(
    `${agree ? 'PASS' : 'FAIL'} ${c.id}: ${c.prev} -> ${c.latest} | code=${codeLabel} | jev noul=${noul}`,
  )
}
if (failed) { console.error(`${failed} case(s) disagreed`); process.exit(1) }
console.log('All cases agree: decrement -> red down arrow.')
