import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Baby,
  BarChart3,
  Bell,
  Sparkles,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Download,
  Home,
  Info,
  Lightbulb,
  LineChart,
  Pencil,
  Plus,
  Ruler,
  Scale,
  Settings,
  ShieldCheck,
  Stethoscope,
  Trash2,
  TrendingDown,
  Upload,
  TrendingUp,
  User,
  X,
} from 'lucide-react'
import GrowthChart from '@/components/GrowthChart'
import { demoProfile } from '@/data/demo'
import { domainLabels, milestoneBands } from '@/data/milestones'
import type { Baby as BabyRecord, BabyProfile, MeasurePosition, Measurement, Metric, MilestoneCheck, Screen, TumbuhExport } from '@/types/growth'
import './App.css'

type MeasurementForm = {
  id?: string
  date: string
  weight: string
  length: string
  position: MeasurePosition
  notes: string
}

const today = () => new Date().toISOString().slice(0, 10)
const blankForm = (): MeasurementForm => ({
  date: today(),
  weight: '',
  length: '',
  position: 'Lying down',
  notes: '',
})

// Babies registry; migrates the legacy single-profile storage ('tumbuh-profile') on first run
function loadBabies(): BabyRecord[] {
  const saved = localStorage.getItem('tumbuh-babies')
  if (saved) {
    try {
      return JSON.parse(saved) as BabyRecord[]
    } catch {
      return []
    }
  }
  const legacy = localStorage.getItem('tumbuh-profile')
  if (legacy) {
    try {
      localStorage.removeItem('tumbuh-profile')
      return [{ ...(JSON.parse(legacy) as BabyProfile), id: 'b-legacy' }]
    } catch {
      return []
    }
  }
  return []
}

const loadMeasurements = (babyId: string): Measurement[] => {
  const saved = localStorage.getItem(`tumbuh-measurements-${babyId}`)
    ?? (babyId === 'b-legacy' ? localStorage.getItem('tumbuh-measurements') : null)
  try {
    return saved ? JSON.parse(saved) as Measurement[] : []
  } catch {
    return []
  }
}

const loadMilestones = (babyId: string): MilestoneCheck[] => {
  try {
    const saved = localStorage.getItem(`tumbuh-milestones-${babyId}`)
    return saved ? JSON.parse(saved) as MilestoneCheck[] : []
  } catch {
    return []
  }
}

// Structural check for imported backups: reject anything that is not a Tumbuh export
const asTumbuhExport = (value: unknown): TumbuhExport | null => {
  const data = value as TumbuhExport
  if (!data || data.app !== 'tumbuh-sehat' || !Array.isArray(data.babies)) return null
  const isMeasurement = (m: Measurement) => m && typeof m.id === 'string' && typeof m.date === 'string' && typeof m.weight === 'number' && typeof m.length === 'number'
  const babies = data.babies.filter((baby) =>
    baby && typeof baby.id === 'string' && typeof baby.name === 'string' && typeof baby.birthDate === 'string' &&
    (baby.sex === 'Male' || baby.sex === 'Female') &&
    Array.isArray(baby.measurements) && baby.measurements.every(isMeasurement) &&
    Array.isArray(baby.milestones))
  return babies.length > 0 ? { ...data, babies } : null
}

type GrowthMetric = Metric | 'development'

const shortDate = (date: string) => new Intl.DateTimeFormat('en', {
  day: 'numeric', month: 'short',
}).format(new Date(`${date}T12:00:00`))

const ageMonths = (birthDate: string, date: string) =>
  (new Date(`${date}T12:00:00`).getTime() - new Date(`${birthDate}T12:00:00`).getTime()) / (30.4375 * 86400000)

const devBandForAge = (age: number) => {
  const index = milestoneBands.findIndex((band) => age <= band.maxAge)
  return index === -1 ? milestoneBands.length - 1 : index
}

function ageLabel(birthDate: string) {
  const birth = new Date(`${birthDate}T12:00:00`)
  const now = new Date()
  let months = (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth()
  if (now.getDate() < birth.getDate()) months -= 1
  months = Math.max(0, months)
  if (months >= 12) {
    const years = Math.floor(months / 12)
    const remaining = months % 12
    return remaining ? `${years}y ${remaining}m` : `${years} year${years > 1 ? 's' : ''}`
  }
  return `${months} month${months === 1 ? '' : 's'}`
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [previousScreen, setPreviousScreen] = useState<Screen>('home')
  // First launch (no saved baby) forces the mandatory onboarding before the app opens
  const [onboarded, setOnboarded] = useState(() => loadBabies().length > 0)
  const [onboardingDraft, setOnboardingDraft] = useState<BabyProfile>({ name: '', birthDate: '', sex: 'Female' })
  const [babies, setBabies] = useState<BabyRecord[]>(loadBabies)
  const [activeId, setActiveId] = useState(() => {
    const saved = localStorage.getItem('tumbuh-active-baby')
    const list = loadBabies()
    return saved && list.some((baby) => baby.id === saved) ? saved : (list[0]?.id ?? '')
  })
  const profile = babies.find((baby) => baby.id === activeId) ?? demoProfile
  const [measurements, setMeasurements] = useState<Measurement[]>(() =>
    loadMeasurements(activeId).sort((a, b) => a.date.localeCompare(b.date)),
  )
  const [milestoneChecks, setMilestoneChecks] = useState<MilestoneCheck[]>(() => loadMilestones(activeId))
  const [form, setForm] = useState<MeasurementForm>(blankForm)
  const [formError, setFormError] = useState('')
  const [metric, setMetric] = useState<GrowthMetric>('weight')
  const [range, setRange] = useState<'all' | 'six'>('all')
  const [devBandOverride, setDevBandOverride] = useState<number | null>(null)
  const [tipFor, setTipFor] = useState<{ bandIndex: number; itemIndex: number } | null>(null)
  const [historyFilter, setHistoryFilter] = useState<'all' | 'recent'>('all')
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileDraft, setProfileDraft] = useState(profile)
  const [newBabyOpen, setNewBabyOpen] = useState(false)
  const [newBabyDraft, setNewBabyDraft] = useState<BabyProfile>({ name: '', birthDate: '', sex: 'Female' })
  const [babyDeleteOpen, setBabyDeleteOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [importPayload, setImportPayload] = useState<TumbuhExport | null>(null)
  const importInputRef = useRef<HTMLInputElement>(null)
  const [nextVisit, setNextVisit] = useState('2026-11-06')
  const [chartInfoOpen, setChartInfoOpen] = useState(false)

  const latest = measurements[measurements.length - 1]
  const previous = measurements[measurements.length - 2]
  const weightDelta = latest && previous ? latest.weight - previous.weight : 0
  const lengthDelta = latest && previous ? latest.length - previous.length : 0

  useEffect(() => {
    if (onboarded) localStorage.setItem(`tumbuh-measurements-${activeId}`, JSON.stringify(measurements))
  }, [measurements, activeId, onboarded])

  useEffect(() => {
    if (onboarded) localStorage.setItem(`tumbuh-milestones-${activeId}`, JSON.stringify(milestoneChecks))
  }, [milestoneChecks, activeId, onboarded])

  useEffect(() => {
    if (onboarded) localStorage.setItem('tumbuh-babies', JSON.stringify(babies))
  }, [babies, onboarded])

  useEffect(() => {
    if (onboarded && activeId) localStorage.setItem('tumbuh-active-baby', activeId)
  }, [activeId, onboarded])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timeout)
  }, [toast])

  // Hardware/browser back button: each screen change pushes a history entry; back pops to the
  // previous screen. An open modal consumes the first back press (closes itself, stays on screen);
  // at Home with no entries left the app exits as usual.
  const firstScreenPush = useRef(true)
  const handlingPopstate = useRef(false)
  const screenRef = useRef(screen)
  screenRef.current = screen
  const closeTopModalRef = useRef<() => boolean>(() => false)
  closeTopModalRef.current = () => {
    if (tipFor) { setTipFor(null); return true }
    if (babyDeleteOpen) { setBabyDeleteOpen(false); return true }
    if (newBabyOpen) { setNewBabyOpen(false); return true }
    if (profileOpen) { setProfileOpen(false); return true }
    if (deleteId) { setDeleteId(null); return true }
    return false
  }
  useEffect(() => {
    const onPopstate = (event: PopStateEvent) => {
      if (closeTopModalRef.current()) {
        window.history.pushState({ screen: screenRef.current }, '')
        return
      }
      handlingPopstate.current = true
      setScreen((event.state as { screen?: Screen } | null)?.screen ?? 'home')
    }
    window.addEventListener('popstate', onPopstate)
    return () => window.removeEventListener('popstate', onPopstate)
  }, [])

  useEffect(() => {
    if (firstScreenPush.current) {
      firstScreenPush.current = false
      return
    }
    if (handlingPopstate.current) {
      handlingPopstate.current = false
      return
    }
    window.history.pushState({ screen }, '')
  }, [screen])

  const openAdd = (measurement?: Measurement) => {
    setPreviousScreen(screen === 'add' ? 'history' : screen)
    setFormError('')
    setForm(measurement ? {
      id: measurement.id,
      date: measurement.date,
      weight: String(measurement.weight),
      length: String(measurement.length),
      position: measurement.position,
      notes: measurement.notes,
    } : blankForm())
    setScreen('add')
  }

  const saveMeasurement = (event: FormEvent) => {
    event.preventDefault()
    const weight = Number(form.weight)
    const length = Number(form.length)
    if (!form.date || !Number.isFinite(weight) || weight <= 0 || !Number.isFinite(length) || length <= 0) {
      setFormError('Enter a date and valid weight and length values greater than zero.')
      return
    }
    const measurement: Measurement = {
      id: form.id ?? `m-${Date.now()}`,
      date: form.date,
      weight,
      length,
      position: form.position,
      notes: form.notes.trim(),
    }
    setMeasurements((current) => [...current.filter((item) => item.id !== measurement.id), measurement]
      .sort((a, b) => a.date.localeCompare(b.date)))
    setToast(form.id ? 'Measurement updated' : 'Measurement saved')
    setScreen('history')
  }

  const removeMeasurement = () => {
    if (!deleteId) return
    setMeasurements((current) => current.filter((item) => item.id !== deleteId))
    setDeleteId(null)
    setToast('Measurement deleted')
  }

  const completeOnboarding = (event: FormEvent) => {
    event.preventDefault()
    if (!onboardingDraft.name.trim() || !onboardingDraft.birthDate) return
    const baby: BabyRecord = { id: `b-${Date.now()}`, ...onboardingDraft, name: onboardingDraft.name.trim() }
    setBabies([baby])
    setActiveId(baby.id)
    setMeasurements([])
    setOnboarded(true)
    setToast('Profile saved')
  }

  const exportAllData = () => {
    const payload: TumbuhExport = {
      app: 'tumbuh-sehat',
      version: 1,
      exportedAt: new Date().toISOString(),
      babies: babies.map((baby) => ({ ...baby, measurements: loadMeasurements(baby.id), milestones: loadMilestones(baby.id) })),
    }
    const filename = `tumbuh-sehat-backup-${today()}.json`
    const text = JSON.stringify(payload, null, 2)
    const bridge = (window as unknown as { TumbuhAndroid?: { saveText?: (name: string, content: string) => void } }).TumbuhAndroid
    if (bridge?.saveText) {
      bridge.saveText(filename, text)
      setToast('Backup saved')
    } else {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      link.click()
      URL.revokeObjectURL(url)
      setToast('Backup downloaded')
    }
  }

  const handleImportFile = async (file: File) => {
    let parsed: unknown
    try {
      parsed = JSON.parse(await file.text())
    } catch {
      setToast('That file is not valid JSON')
      return
    }
    const payload = asTumbuhExport(parsed)
    if (!payload) {
      setToast('Not a Tumbuh Sehat backup file')
      return
    }
    setImportPayload(payload)
  }

  const confirmImport = () => {
    if (!importPayload) return
    const merged = [...babies]
    for (const { measurements, milestones, ...profile } of importPayload.babies) {
      const index = merged.findIndex((baby) => baby.id === profile.id)
      if (index >= 0) merged[index] = profile
      else merged.push(profile)
      localStorage.setItem(`tumbuh-measurements-${profile.id}`, JSON.stringify(measurements))
      localStorage.setItem(`tumbuh-milestones-${profile.id}`, JSON.stringify(milestones))
    }
    setBabies(merged)
    const target = importPayload.babies.some((baby) => baby.id === activeId) ? activeId : importPayload.babies[0].id
    if (target !== activeId) {
      switchBaby(target)
    } else {
      // switchBaby returns early for the active baby, so reload its data directly
      setMeasurements(loadMeasurements(target).sort((a, b) => a.date.localeCompare(b.date)))
      setMilestoneChecks(loadMilestones(target))
    }
    setImportPayload(null)
    setToast('Backup imported')
  }

  const switchBaby = (id: string) => {
    if (id === activeId) return
    setActiveId(id)
    setMeasurements(loadMeasurements(id).sort((a, b) => a.date.localeCompare(b.date)))
    setMilestoneChecks(loadMilestones(id))
    setDevBandOverride(null)
    setScreen('home')
    setForm(blankForm())
    setDeleteId(null)
    setProfileOpen(false)
    setNewBabyOpen(false)
    setToast('Switched baby profile')
  }

  const removeBaby = () => {
    const remaining = babies.filter((baby) => baby.id !== activeId)
    localStorage.removeItem(`tumbuh-measurements-${activeId}`)
    localStorage.removeItem(`tumbuh-milestones-${activeId}`)
    setBabies(remaining)
    setBabyDeleteOpen(false)
    setProfileOpen(false)
    if (remaining.length) {
      switchBaby(remaining[0].id)
    } else {
      setActiveId('')
      setMeasurements([])
      setOnboardingDraft({ name: '', birthDate: '', sex: 'Female' })
      setOnboarded(false)
    }
    setToast('Baby profile deleted')
  }

  const saveNewBaby = (event: FormEvent) => {
    event.preventDefault()
    if (!newBabyDraft.name.trim() || !newBabyDraft.birthDate) return
    const baby: BabyRecord = { id: `b-${Date.now()}`, ...newBabyDraft, name: newBabyDraft.name.trim() }
    setBabies((current) => [...current, baby])
    setNewBabyOpen(false)
    switchBaby(baby.id)
    setToast('Baby profile added')
  }

  if (!onboarded) {
    return (
      <main className="app-shell onboarding-screen">
        <form className="onboarding-card card-surface" onSubmit={completeOnboarding}>
          <div className="brand"><span className="brand-mark"><img src="./logo.png" alt="" /></span><span>Tumbuh Sehat</span></div>
          <div><h1>Welcome, Mama</h1><p>Set up your baby&apos;s profile to start tracking growth against the WHO reference.</p></div>
          <label><span className="field-label">Baby&apos;s name</span><input value={onboardingDraft.name} onChange={(e) => setOnboardingDraft({ ...onboardingDraft, name: e.target.value })} placeholder="e.g. Ayla" /></label>
          <div><span className="field-label">Sex</span>
            <div className="segmented-control">{(['Female', 'Male'] as const).map((sex) => <button type="button" key={sex} className={onboardingDraft.sex === sex ? 'active' : ''} onClick={() => setOnboardingDraft({ ...onboardingDraft, sex })}>{onboardingDraft.sex === sex && <Check size={14} />}{sex}</button>)}</div>
          </div>
          <label><span className="field-label">Date of birth</span><input type="date" max={today()} value={onboardingDraft.birthDate} onChange={(e) => setOnboardingDraft({ ...onboardingDraft, birthDate: e.target.value })} /></label>
          <button className="primary-button save-button" type="submit" disabled={!onboardingDraft.name.trim() || !onboardingDraft.birthDate}>Start tracking</button>
          <p className="demo-note"><ShieldCheck size={12} /> Private by default · data stays on this device</p>
        </form>
      </main>
    )
  }

  const renderHome = () => (
    <div className="screen-content home-screen">
      <div className="brand-row">
        <div className="brand"><span className="brand-mark"><img src="./logo.png" alt="" /></span><span>Tumbuh Sehat</span></div>
        <button className="icon-button soft" onClick={() => setScreen('care')} aria-label="Open settings"><Bell size={19} /><span className="notification-dot" /></button>
      </div>

      <div className="greeting-block">
        <p>Good morning, Mama</p>
        <h1>{profile.name}’s growth</h1>
      </div>

      <section className="baby-hero">
        <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        <div className="baby-avatar"><img src={profile.sex === 'Male' ? './avatars/male.png' : './avatars/female.png'} alt="" /></div>
        <div className="baby-hero-copy">
          <div className="baby-name-row"><h2>{profile.name}</h2><span>{ageLabel(profile.birthDate)}</span></div>
          <p>Little moments, steady growth.</p>
          <div className="hero-checkin">Next check-in · {shortDate(nextVisit)}</div>
        </div>
        <button className="hero-edit" aria-label="Edit baby profile" onClick={() => { setProfileDraft(profile); setProfileOpen(true) }}><Pencil size={15} /></button>
      </section>

      {latest ? (
        <>
          <div className="section-heading"><h3>Latest measurements</h3><span>{shortDate(latest.date)}</span></div>
          <div className="metric-grid">
            <button className="metric-card" onClick={() => { setMetric('weight'); setScreen('growth') }}>
              <span className="metric-icon mint"><Scale size={18} /></span>
              <span className="metric-label">Weight</span>
              <strong>{latest.weight.toFixed(1)}<small> kg</small></strong>
              <span className={`metric-delta${weightDelta < 0 ? ' down' : ''}`}>{weightDelta < 0 ? <TrendingDown size={12} /> : <TrendingUp size={12} />} {weightDelta >= 0 ? '+' : ''}{weightDelta.toFixed(1)} kg <em>since last</em></span>
            </button>
            <button className="metric-card" onClick={() => { setMetric('length'); setScreen('growth') }}>
              <span className="metric-icon peach"><Ruler size={18} /></span>
              <span className="metric-label">Length</span>
              <strong>{latest.length.toFixed(1)}<small> cm</small></strong>
              <span className={`metric-delta${lengthDelta < 0 ? ' down' : ''}`}>{lengthDelta < 0 ? <TrendingDown size={12} /> : <TrendingUp size={12} />} {lengthDelta >= 0 ? '+' : ''}{lengthDelta.toFixed(1)} cm <em>since last</em></span>
            </button>
          </div>

          <section className="chart-preview card-surface">
            <div className="section-heading"><div><h3>Growth journey</h3><p>Recorded weight over time</p></div><button className="text-link" onClick={() => { setMetric('weight'); setScreen('growth') }}>Details <ChevronRight size={13} /></button></div>
            <GrowthChart measurements={measurements} metric="weight" compact profile={profile} />
          </section>
        </>
      ) : (
        <button className="empty-card" onClick={() => openAdd()}><Plus size={22} /><strong>Add the first measurement</strong><span>Start {profile.name}’s growth record</span></button>
      )}

      <section className="next-visit-card">
        <div className="visit-date-block"><span>{new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(`${nextVisit}T12:00:00`)).toUpperCase()}</span><strong>{new Date(`${nextVisit}T12:00:00`).getDate()}</strong></div>
        <div><span className="eyebrow-light">MONTHLY CHECK-IN</span><h2>Posyandu visit</h2><p><Clock3 size={13} /> 09:00 · Bring KIA book</p></div>
        <label className="reschedule-button"><CalendarDays size={15} /><input aria-label="Next visit date" type="date" value={nextVisit} onChange={(e) => setNextVisit(e.target.value)} /></label>
      </section>
      <p className="demo-note"><Info size={12} /> Not a medical assessment</p>
    </div>
  )

  const renderAdd = () => (
    <div className="screen-content form-screen">
      <div className="page-header">
        <button className="icon-button soft" onClick={() => setScreen(previousScreen)} aria-label="Go back"><ChevronLeft size={21} /></button>
        <div><h1>{form.id ? 'Edit measurement' : 'New measurement'}</h1><p>{form.id ? 'Update this growth record' : `Add to ${profile.name}’s growth record`}</p></div>
        <span className="header-spacer" />
      </div>

      <form onSubmit={saveMeasurement} className="measurement-form">
        <section className="form-section card-surface">
          <div className="form-section-title"><span>1</span><div><h3>Visit details</h3><p>When was {profile.name} measured?</p></div></div>
          <label className="field-label">Measurement date</label>
          <div className="input-with-icon"><CalendarDays size={17} /><input type="date" value={form.date} max={today()} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
        </section>

        <section className="form-section card-surface">
          <div className="form-section-title"><span>2</span><div><h3>Growth measurements</h3><p>Enter the values from the visit</p></div></div>
          <div className="form-two-columns">
            <label><span className="field-label">Weight</span><div className="unit-input"><Scale size={17} /><input inputMode="decimal" type="number" min="0" step="0.01" placeholder="0.0" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} /><b>kg</b></div></label>
            <label><span className="field-label">Length / height</span><div className="unit-input"><Ruler size={17} /><input inputMode="decimal" type="number" min="0" step="0.1" placeholder="0.0" value={form.length} onChange={(e) => setForm({ ...form, length: e.target.value })} /><b>cm</b></div></label>
          </div>
          <span className="field-label position-label">Measurement position</span>
          <div className="segmented-control">
            {(['Lying down', 'Standing'] as MeasurePosition[]).map((position) => <button type="button" key={position} className={form.position === position ? 'active' : ''} onClick={() => setForm({ ...form, position })}>{form.position === position && <Check size={14} />}{position}</button>)}
          </div>
        </section>

        <section className="form-section card-surface">
          <div className="form-section-title"><span>3</span><div><h3>Notes <em>Optional</em></h3><p>Add context for your next visit</p></div></div>
          <textarea rows={3} placeholder="e.g. Measured at Posyandu" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </section>

        <div className="form-tip"><Stethoscope size={18} /><p>Use measurements from a Posyandu or health visit when possible. Accurate measuring technique matters.</p></div>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <button className="primary-button save-button" type="submit"><CheckCircle2 size={18} />{form.id ? 'Update measurement' : 'Save measurement'}</button>
      </form>
    </div>
  )

  const renderHistory = () => {
    const records = [...measurements].reverse()
    const visibleRecords = historyFilter === 'recent' ? records.slice(0, 3) : records
    return (
      <div className="screen-content history-screen">
        <div className="page-header simple">
          <div><p>GROWTH RECORD</p><h1>Measurements</h1><span>{measurements.length} saved record{measurements.length === 1 ? '' : 's'}</span></div>
          <button className="icon-button primary" onClick={() => openAdd()} aria-label="Add measurement"><Plus size={21} /></button>
        </div>
        <div className="filter-tabs">
          <button className={historyFilter === 'all' ? 'active' : ''} onClick={() => setHistoryFilter('all')}>All records</button>
          <button className={historyFilter === 'recent' ? 'active' : ''} onClick={() => setHistoryFilter('recent')}>Recent</button>
        </div>
        {visibleRecords.length ? (
          <div className="history-list">
            {visibleRecords.map((item, index) => (
              <article className="history-card" key={item.id}>
                <div className="history-date"><span>{new Date(`${item.date}T12:00:00`).getDate()}</span><div><strong>{new Intl.DateTimeFormat('en', { month: 'long' }).format(new Date(`${item.date}T12:00:00`))}</strong><small>{new Date(`${item.date}T12:00:00`).getFullYear()} · {item.position}</small></div></div>
                <div className="history-values"><span><Scale size={15} /><strong>{item.weight.toFixed(1)}</strong> kg</span><i /><span><Ruler size={15} /><strong>{item.length.toFixed(1)}</strong> cm</span></div>
                {item.notes && <p className="history-note">“{item.notes}”</p>}
                <div className="history-actions"><span>{index === 0 && historyFilter === 'all' ? 'Latest record' : 'Growth record'}</span><div><button aria-label="Edit measurement" onClick={() => openAdd(item)}><Pencil size={15} /></button><button aria-label="Delete measurement" className="delete" onClick={() => setDeleteId(item.id)}><Trash2 size={15} /></button></div></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state"><ClipboardList size={35} /><h3>No measurements yet</h3><p>Add a record to begin tracking {profile.name}’s growth.</p><button className="primary-button" onClick={() => openAdd()}><Plus size={17} /> Add measurement</button></div>
        )}
      </div>
    )
  }

  const renderDevelopment = () => {
    const ageNow = Math.max(0, Math.floor(ageMonths(profile.birthDate, today())))
    const bandIdx = devBandOverride ?? devBandForAge(ageNow)
    const band = milestoneBands[bandIdx]

    // One check record per band; the checklist is always open and every tick autosaves
    const existingCheck = milestoneChecks.find((check) => check.bandIndex === bandIdx)
    const answers = band.items.map((_, i) => existingCheck?.answers[i] ?? null)
    const complete = answers.every((a) => a !== null)
    const allYes = answers.every(Boolean)
    const answer = (index: number, value: boolean) => {
      const next = answers.map((item, i) => (i === index ? value : item))
      const stored = next.map(Boolean)
      const record: MilestoneCheck = {
        id: existingCheck ? existingCheck.id : `d-${Date.now()}`,
        date: today(),
        bandIndex: bandIdx,
        answers: stored,
        result: stored.includes(false) ? 'consult' : next.every((a) => a !== null) ? 'on-track' : 'in-progress',
      }
      setMilestoneChecks((current) => {
        const at = current.findIndex((check) => check.bandIndex === bandIdx)
        return at >= 0 ? current.map((check, i) => (i === at ? record : check)) : [...current, record]
      })
    }

    // Progress shows only the selected age range: fills as milestones are ticked, empties as they are unticked
    const bandFraction = (index: number) => {
      const check = milestoneChecks.find((item) => item.bandIndex === index)
      if (!check) return 0
      return check.answers.filter(Boolean).length / milestoneBands[index].items.length
    }
    const bandPercent = Math.round(bandFraction(bandIdx) * 100)

    return (
      <div className="dev-panel">
        <div className="dev-band-tabs">
          {milestoneBands.map((item, index) => (
            <button key={item.rangeLabel} className={index === bandIdx ? 'active' : ''} onClick={() => setDevBandOverride(index)}>{item.rangeLabel}</button>
          ))}
        </div>

        <section className="card-surface dev-progress-card">
          <div className="section-heading"><div><h3>Progress · {band.rangeLabel}</h3><p>{ageNow} months old · ticks save automatically</p></div><span>{bandPercent}%</span></div>
          <div className="dev-progress-bar">
            <span className="dev-progress-seg" title={`${band.rangeLabel}: ${bandPercent}%`}>
              <span className="dev-progress-fill" style={{ width: `${bandPercent}%` }} />
            </span>
          </div>
        </section>

        <section className="card-surface dev-check-card">
          <div className="dev-items">
            {band.items
              .map((item, index) => ({ item, index }))
              // Quest-style: done items sink to the bottom, pending items stay on top
              .sort((a, b) => Number(answers[a.index] === true) - Number(answers[b.index] === true))
              .map(({ item, index }) => (
                <div className={`dev-item ${answers[index] === true ? 'done' : ''}`} key={item.id}>
                  <strong>{item.id}</strong>
                  <small>{item.en}</small>
                  <div className="dev-item-actions">
                    <label className="dev-check">
                      <input type="checkbox" checked={answers[index] === true} onChange={(event) => answer(index, event.target.checked)} />
                      <span>Sudah bisa</span>
                    </label>
                    {answers[index] !== true && (
                      <button className="dev-tip-btn" onClick={() => setTipFor({ bandIndex: bandIdx, itemIndex: index })}><Lightbulb size={12} /> Tips</button>
                    )}
                  </div>
                </div>
              ))}
          </div>
          {complete && (
            <div className={`dev-result ${allYes ? 'pass' : 'consult'}`}>
              {allYes
                ? '🎉 Perkembangan sesuai usia — semua penanda tercapai. Keep up the stimulation and the monthly Posyandu visits.'
                : 'Beberapa penanda belum tampak. Buku KIA: bila anak belum bisa salah satu hal di atas, segera bawa ke Puskesmas.'}
            </div>
          )}
        </section>

        <section className="trend-card dev-tips"><span><Sparkles size={21} /></span><div><h3>Stimulation ideas (Buku KIA)</h3><ul>{band.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul></div></section>
      </div>
    )
  }

  const renderGrowth = () => {
    const chartRecords = range === 'six' ? measurements.slice(-6) : measurements
    return (
      <div className="screen-content growth-screen">
        <div className="page-header simple"><div><p>VISUAL JOURNEY</p><h1>Growth chart</h1><span>{profile.name} · {ageLabel(profile.birthDate)}</span></div><span className="header-icon"><BarChart3 size={22} /></span></div>
        <div className="metric-switch">
          <button className={metric === 'weight' ? 'active' : ''} onClick={() => setMetric('weight')}><Scale size={16} /> Weight</button>
          <button className={metric === 'length' ? 'active' : ''} onClick={() => setMetric('length')}><Ruler size={16} /> Length</button>
          <button className={metric === 'development' ? 'active' : ''} onClick={() => setMetric('development')}><Baby size={16} /> Development</button>
        </div>

        {metric === 'development' ? renderDevelopment() : latest && chartRecords.length ? (
          <>
            <section className="full-chart-card card-surface">
              <div className="chart-card-header"><div><span>Latest {metric}</span><strong>{latest[metric].toFixed(1)} <small>{metric === 'weight' ? 'kg' : 'cm'}</small></strong></div><span className={`trend-pill${(metric === 'weight' ? weightDelta : lengthDelta) < 0 ? ' down' : ''}`}>{(metric === 'weight' ? weightDelta : lengthDelta) < 0 ? <TrendingDown size={13} /> : <TrendingUp size={13} />} {metric === 'weight' ? `${weightDelta >= 0 ? '+' : ''}${weightDelta.toFixed(1)} kg` : `${lengthDelta >= 0 ? '+' : ''}${lengthDelta.toFixed(1)} cm`}</span></div>
              <GrowthChart measurements={chartRecords} metric={metric} profile={profile} />
              <div className="range-tabs"><button className={range === 'six' ? 'active' : ''} onClick={() => setRange('six')}>Last 6 records</button><button className={range === 'all' ? 'active' : ''} onClick={() => setRange('all')}>All records</button></div>
              {latest && ageMonths(profile.birthDate, latest.date) <= 24 && <p className="chart-reference">Note: these reference lines are based on the WHO Child Growth Standards (2006) for {metric === 'weight' ? 'weight-for-age (kg)' : 'length-for-age (cm)'}, {profile.sex === 'Male' ? 'boys' : 'girls'} aged 0-24 months — adopted in Indonesia via Buku KIA 2024 / Permenkes 2/2020. Red = -2 SD, amber = +1 SD, green = median, thin grey lines = -3, -1, +2, +3 SD.</p>}
            </section>
            <section className="trend-card"><span><LineChart size={21} /></span><div><h3>Your measurement trend</h3><p>{chartRecords.length} record{chartRecords.length === 1 ? '' : 's'} shown, from {shortDate(chartRecords[0].date)} to {shortDate(chartRecords[chartRecords.length - 1].date)}. Keep tracking and discuss the trend during health visits.</p></div></section>
          </>
        ) : <div className="empty-state"><LineChart size={35} /><h3>Your chart starts here</h3><p>Add a measurement to create the first point.</p><button className="primary-button" onClick={() => openAdd()}><Plus size={17} /> Add measurement</button></div>}

        {metric !== 'development' && <section className="chart-info card-surface">
          <button onClick={() => setChartInfoOpen(!chartInfoOpen)} aria-expanded={chartInfoOpen}><span><Info size={17} /> Understanding this chart</span><ChevronRight className={chartInfoOpen ? 'rotated' : ''} size={17} /></button>
          {chartInfoOpen && <p>Each dot represents one saved measurement. The shaded band is the normal range (-2 SD to +1 SD) from the WHO Child Growth Standards (via Buku KIA 2024), for {profile.sex === 'Male' ? 'boys' : 'girls'} aged 0-2 years, on both the weight and length views. Measurements below the red line or above the amber line are a prompt to consult your Posyandu or Puskesmas — not a diagnosis.</p>}
        </section>}
        <p className="demo-note">{metric === 'development'
          ? <><Info size={12} /> Milestones from Buku KIA 2024 (KPSP) · if any answer is "Tidak", consult your Puskesmas</>
          : <><ShieldCheck size={12} /> Reference: WHO 2006 Child Growth Standards · Buku KIA 2024 · Permenkes 2/2020</>}</p>
      </div>
    )
  }

  const renderCare = () => (
    <div className="screen-content care-screen">
      <div className="page-header simple"><div><p>SETTINGS</p><h1>Settings</h1><span>Profile and app preferences</span></div><span className="header-icon"><Settings size={22} /></span></div>

      <div className="section-heading care-heading"><h3>My babies</h3><span>{babies.length} profile{babies.length === 1 ? '' : 's'}</span></div>
      <section className="settings-card card-surface">
        {babies.map((baby) => (
          <button key={baby.id} className={`setting-row ${baby.id === activeId ? 'active-baby' : ''}`} onClick={() => switchBaby(baby.id)}>
            <img className="row-avatar" src={baby.sex === 'Male' ? './avatars/male.png' : './avatars/female.png'} alt="" />
            <span><strong>{baby.name}</strong><small>{baby.sex} · {ageLabel(baby.birthDate)}{baby.id === activeId ? ' · Active' : ''}</small></span>
            {baby.id === activeId ? <Check size={15} /> : <ChevronRight size={15} />}
          </button>
        ))}
        <button className="setting-row" onClick={() => { setNewBabyDraft({ name: '', birthDate: '', sex: 'Female' }); setNewBabyOpen(true) }}>
          <span className="setting-icon peach"><Plus size={18} /></span>
          <span><strong>Add a baby</strong><small>Create a new growth record</small></span>
          <ChevronRight size={15} />
        </button>
      </section>

      <div className="section-heading care-heading"><h3>General</h3></div>
      <section className="settings-card card-surface">
        <button className="setting-row" onClick={() => { setProfileDraft(profile); setProfileOpen(true) }}>
          <span className="setting-icon mint"><User size={18} /></span>
          <span><strong>Baby profile</strong><small>{profile.name} · {ageLabel(profile.birthDate)}</small></span>
          <ChevronRight size={15} />
        </button>
      </section>

      <div className="section-heading care-heading"><h3>Data</h3></div>
      <section className="settings-card card-surface">
        <button className="setting-row" onClick={exportAllData}>
          <span className="setting-icon mint"><Download size={18} /></span>
          <span><strong>Export data</strong><small>Save all babies and records as a JSON backup</small></span>
          <ChevronRight size={15} />
        </button>
        <button className="setting-row" onClick={() => importInputRef.current?.click()}>
          <span className="setting-icon peach"><Upload size={18} /></span>
          <span><strong>Import data</strong><small>Restore from a JSON backup file</small></span>
          <ChevronRight size={15} />
        </button>
        <input ref={importInputRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={(e) => { const file = e.target.files?.[0]; if (file) handleImportFile(file); e.target.value = '' }} />
      </section>

      <div className="privacy-note"><ShieldCheck size={20} /><div><strong>Private by default</strong><p>Entries stay on this device. No account or cloud upload.</p></div></div>
      <p className="demo-note"><Info size={12} /> Always discuss health concerns with a professional</p>
    </div>
  )

  const currentContent = screen === 'home' ? renderHome() : screen === 'add' ? renderAdd() : screen === 'history' ? renderHistory() : screen === 'growth' ? renderGrowth() : renderCare()

  return (
    <main className="app-shell">
      <div className="app-scroll" key={screen}>{currentContent}</div>

            {screen !== 'add' && <nav className="bottom-nav" aria-label="Main navigation">
              <button className={screen === 'home' ? 'active' : ''} onClick={() => setScreen('home')}><Home size={20} /><span>Home</span></button>
              <button className={screen === 'history' ? 'active' : ''} onClick={() => setScreen('history')}><ClipboardList size={20} /><span>History</span></button>
              <button className="add-nav" onClick={() => openAdd()} aria-label="Add measurement"><span><Plus size={24} /></span><small>Add</small></button>
              <button className={screen === 'growth' ? 'active' : ''} onClick={() => setScreen('growth')}><LineChart size={20} /><span>Charts</span></button>
              <button className={screen === 'care' ? 'active' : ''} onClick={() => setScreen('care')}><Settings size={20} /><span>Settings</span></button>
            </nav>}

            {toast && <div className="app-toast" role="status"><CheckCircle2 size={16} />{toast}</div>}

            {importPayload && <div className="modal-backdrop"><div className="confirm-dialog"><span className="dialog-icon"><Upload size={22} /></span><h3>Import backup?</h3><p>{importPayload.babies.length} baby profile{importPayload.babies.length === 1 ? '' : 's'} from {shortDate(importPayload.exportedAt.slice(0, 10))}. Babies with the same profile ID will be replaced.</p><div><button onClick={() => setImportPayload(null)}>Cancel</button><button className="primary-button" onClick={confirmImport}>Import</button></div></div></div>}

            {deleteId && <div className="modal-backdrop"><div className="confirm-dialog"><span className="dialog-icon"><Trash2 size={22} /></span><h3>Delete this record?</h3><p>This measurement will be removed from {profile.name}’s history.</p><div><button onClick={() => setDeleteId(null)}>Cancel</button><button className="danger-button" onClick={removeMeasurement}>Delete</button></div></div></div>}

            {newBabyOpen && <div className="modal-backdrop"><form className="profile-dialog" onSubmit={saveNewBaby}>
              <div className="dialog-heading"><div><h3>Add a baby</h3><p>A separate growth record will be created</p></div><button type="button" className="icon-button soft" onClick={() => setNewBabyOpen(false)}><X size={18} /></button></div>
              <label><span className="field-label">Baby&apos;s name</span><input value={newBabyDraft.name} onChange={(e) => setNewBabyDraft({ ...newBabyDraft, name: e.target.value })} /></label>
              <label><span className="field-label">Date of birth</span><input type="date" max={today()} value={newBabyDraft.birthDate} onChange={(e) => setNewBabyDraft({ ...newBabyDraft, birthDate: e.target.value })} /></label>
              <span className="field-label">Sex</span>
              <div className="segmented-control">{(['Female', 'Male'] as const).map((sex) => <button type="button" key={sex} className={newBabyDraft.sex === sex ? 'active' : ''} onClick={() => setNewBabyDraft({ ...newBabyDraft, sex })}>{newBabyDraft.sex === sex && <Check size={14} />}{sex}</button>)}</div>
              <button className="primary-button" type="submit" disabled={!newBabyDraft.name.trim() || !newBabyDraft.birthDate}>Add baby</button>
            </form></div>}

            {profileOpen && <div className="modal-backdrop"><form className="profile-dialog" onSubmit={(event) => { event.preventDefault(); if (!profileDraft.name.trim() || !profileDraft.birthDate) return; setBabies((current) => current.map((baby) => baby.id === activeId ? { ...baby, ...profileDraft, name: profileDraft.name.trim() } : baby)); setProfileOpen(false); setToast('Baby profile updated') }}>
              <div className="dialog-heading"><div><h3>Baby profile</h3><p>Basic details for the growth record</p></div><button type="button" className="icon-button soft" onClick={() => setProfileOpen(false)}><X size={18} /></button></div>
              <label><span className="field-label">Baby’s name</span><input value={profileDraft.name} onChange={(e) => setProfileDraft({ ...profileDraft, name: e.target.value })} /></label>
              <label><span className="field-label">Date of birth</span><input type="date" max={today()} value={profileDraft.birthDate} onChange={(e) => setProfileDraft({ ...profileDraft, birthDate: e.target.value })} /></label>
              <span className="field-label">Sex for growth reference</span><div className="segmented-control">{(['Female', 'Male'] as const).map((sex) => <button type="button" key={sex} className={profileDraft.sex === sex ? 'active' : ''} onClick={() => setProfileDraft({ ...profileDraft, sex })}>{profileDraft.sex === sex && <Check size={14} />}{sex}</button>)}</div>
              <button className="danger-link-button" type="button" onClick={() => setBabyDeleteOpen(true)}><Trash2 size={14} /> Delete this profile</button>
              <button className="primary-button" type="submit">Save profile</button>
            </form></div>}

            {tipFor && (() => {
              const tipItem = milestoneBands[tipFor.bandIndex].items[tipFor.itemIndex]
              return (
                <div className="modal-backdrop" onClick={() => setTipFor(null)}>
                  <div className="tip-dialog" onClick={(event) => event.stopPropagation()}>
                    <span className={`tip-domain ${tipItem.domain}`}>{domainLabels[tipItem.domain]}</span>
                    <h3>{tipItem.id}</h3>
                    <p className="tip-en">{tipItem.en}</p>
                    <div className="tip-body"><Lightbulb size={15} /><p>{tipItem.tip.id}</p></div>
                    <p className="tip-en">{tipItem.tip.en}</p>
                    <p className="tip-note">Lakukan 5–10 menit, beberapa kali sehari. Bila setelah beberapa minggu stimulasi penanda belum tampak, konsultasikan ke Posyandu/Puskesmas.</p>
                    <button className="primary-button" onClick={() => setTipFor(null)}>Mengerti</button>
                  </div>
                </div>
              )
            })()}

            {babyDeleteOpen && <div className="modal-backdrop"><div className="confirm-dialog"><span className="dialog-icon"><Trash2 size={22} /></span><h3>Delete {profile.name}&apos;s profile?</h3><p>All of {profile.name}&apos;s measurements will be removed. This cannot be undone.</p><div><button onClick={() => setBabyDeleteOpen(false)}>Cancel</button><button className="danger-button" onClick={removeBaby}>Delete</button></div></div></div>}
    </main>
  )
}
