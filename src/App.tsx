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
import bgMeadow from '@/assets/bg-meadow.jpg'
import bgNight from '@/assets/bg-night.jpg'
import WeightForHeightChart from '@/components/WeightForHeightChart'
import { wfhCategory } from '@/data/whoWeightForHeight'
import { demoProfile } from '@/data/demo'
import { domainLabels, domainLabelsEn, milestoneBands } from '@/data/milestones'
import type { Baby as BabyRecord, BabyProfile, MeasurePosition, Measurement, Metric, MilestoneCheck, Screen, TumbuhExport } from '@/types/growth'
import './App.css'
import { localeFor, makeT, type Lang } from './i18n'

type MeasurementForm = {
  id?: string
  date: string
  weight: string
  length: string
  position: MeasurePosition
  notes: string
}

const today = () => new Date().toISOString().slice(0, 10)
const blankForm = (position: MeasurePosition = 'Lying down'): MeasurementForm => ({
  date: today(),
  weight: '',
  length: '',
  position,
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

type GrowthMetric = Metric | 'development' | 'wfh'

const shortDate = (date: string, lang: Lang) => new Intl.DateTimeFormat(localeFor(lang), {
  day: 'numeric', month: 'short',
}).format(new Date(`${date}T12:00:00`))

const ageMonths = (birthDate: string, date: string) =>
  (new Date(`${date}T12:00:00`).getTime() - new Date(`${birthDate}T12:00:00`).getTime()) / (30.4375 * 86400000)

const devBandForAge = (age: number) => {
  const index = milestoneBands.findIndex((band) => age <= band.maxAge)
  return index === -1 ? milestoneBands.length - 1 : index
}

function ageLabel(birthDate: string, lang: Lang) {
  const birth = new Date(`${birthDate}T12:00:00`)
  const now = new Date()
  let months = (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth()
  if (now.getDate() < birth.getDate()) months -= 1
  months = Math.max(0, months)
  if (months >= 12) {
    const years = Math.floor(months / 12)
    const remaining = months % 12
    return lang === 'id'
      ? remaining ? `${years} th ${remaining} bln` : `${years} tahun`
      : remaining ? `${years}y ${remaining}m` : `${years} year${years > 1 ? 's' : ''}`
  }
  return lang === 'id' ? `${months} bulan` : `${months} month${months === 1 ? '' : 's'}`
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
  // Child's age drives progressive features: 2-5 y charts and milestone bands appear at 24 months
  const activeAgeMonths = Math.max(0, Math.floor(ageMonths(profile.birthDate, today())))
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
  const [theme, setTheme] = useState<'default' | 'dark'>(() => (localStorage.getItem('tumbuh-theme') === 'dark' ? 'dark' : 'default'))
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('tumbuh-lang') === 'id' ? 'id' : 'en'))
  const t = makeT(lang)
  const [importPayload, setImportPayload] = useState<TumbuhExport | null>(null)
  const importInputRef = useRef<HTMLInputElement>(null)
  const [nextVisit, setNextVisit] = useState('2026-11-06')
  const [chartInfoOpen, setChartInfoOpen] = useState(false)

  const latest = measurements[measurements.length - 1]

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('tumbuh-theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = lang
    localStorage.setItem('tumbuh-lang', lang)
  }, [lang])

  // both wallpapers ride along as CSS vars; the theme attribute cross-fades the layers
  const shellStyle = {
    '--bg-meadow': `url(${bgMeadow})`,
    '--bg-night': `url(${bgNight})`,
  } as React.CSSProperties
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
  // Back model: every user navigation remembers the screen it came from; the hardware/
  // browser back button pops one step toward Home. Revisiting a screen already in the
  // trail (e.g. tapping the Home tab) truncates the trail there. Home is the floor:
  // at Home with an empty trail, back is left alone so it exits the app.
  const navTrail = useRef<Screen[]>([])
  const lastNavScreen = useRef<Screen>('home')
  const exitArmedUntil = useRef(0)
  const exiting = useRef(false)
  // the popstate listener is registered once; reach current values through refs
  const tRef = useRef(t)
  tRef.current = t
  const toastRef = useRef(setToast)
  toastRef.current = setToast
  useEffect(() => {
    const onPopstate = () => {
      if (exiting.current) {
        // browser fallback exit: consume our own entries until the initial one;
        // the next physical back then leaves the page (Android exits via the bridge)
        if ((window.history.state as { screen?: Screen } | null)?.screen) window.history.go(-1)
        return
      }
      if (closeTopModalRef.current()) {
        window.history.pushState({ screen: screenRef.current }, '')
        return
      }
      const previous = navTrail.current.pop()
      if (!previous) {
        // Home is the floor: first back arms a short window with a notice,
        // second back within the window leaves the app.
        const now = Date.now()
        if (now < exitArmedUntil.current) {
          exiting.current = true
          exitArmedUntil.current = 0
          const bridge = (window as unknown as { TumbuhAndroid?: { exitApp?: () => void } }).TumbuhAndroid
          if (bridge?.exitApp) {
            bridge.exitApp()
            return
          }
          if ((window.history.state as { screen?: Screen } | null)?.screen) window.history.go(-1)
          return
        }
        exitArmedUntil.current = now + 2500
        window.history.pushState({ screen: screenRef.current }, '')
        toastRef.current(tRef.current('toast.exitPrompt'))
        return
      }
      handlingPopstate.current = true
      lastNavScreen.current = previous
      setScreen(previous)
    }
    window.addEventListener('popstate', onPopstate)
    return () => window.removeEventListener('popstate', onPopstate)
  }, [])

  useEffect(() => {
    if (firstScreenPush.current) {
      firstScreenPush.current = false
      lastNavScreen.current = screen
      // Sentinel entry: guarantees canGoBack() is true even on a cold start, so the
      // Android hardware back always reaches the popstate handler (toast + double-back
      // exit) instead of the activity finishing immediately.
      window.history.pushState({ screen }, '')
      return
    }
    if (handlingPopstate.current) {
      handlingPopstate.current = false
      return
    }
    if (screen === lastNavScreen.current) return // effect re-run (e.g. StrictMode), not a navigation
    const at = navTrail.current.indexOf(screen)
    if (at === -1) {
      navTrail.current.push(lastNavScreen.current)
    } else {
      navTrail.current.length = at // revisit: drop every step above the target
    }
    lastNavScreen.current = screen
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
    } : blankForm(activeAgeMonths >= 24 ? 'Standing' : 'Lying down'))
    setScreen('add')
  }

  const saveMeasurement = (event: FormEvent) => {
    event.preventDefault()
    const weight = Number(form.weight)
    const length = Number(form.length)
    if (!form.date || !Number.isFinite(weight) || weight <= 0 || !Number.isFinite(length) || length <= 0) {
      setFormError(t('add.formError'))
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
    setToast(form.id ? t('toast.measurement.updated') : t('toast.measurement.saved'))
    setScreen('history')
  }

  const removeMeasurement = () => {
    if (!deleteId) return
    setMeasurements((current) => current.filter((item) => item.id !== deleteId))
    setDeleteId(null)
    setToast(t('toast.measurement.deleted'))
  }

  const completeOnboarding = (event: FormEvent) => {
    event.preventDefault()
    if (!onboardingDraft.name.trim() || !onboardingDraft.birthDate) return
    const baby: BabyRecord = { id: `b-${Date.now()}`, ...onboardingDraft, name: onboardingDraft.name.trim() }
    setBabies([baby])
    setActiveId(baby.id)
    setMeasurements([])
    setOnboarded(true)
    setToast(t('toast.profile.saved'))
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
      setToast(t('toast.backup.saved'))
    } else {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      link.click()
      URL.revokeObjectURL(url)
      setToast(t('toast.backup.downloaded'))
    }
  }

  const handleImportFile = async (file: File) => {
    let parsed: unknown
    try {
      parsed = JSON.parse(await file.text())
    } catch {
      setToast(t('toast.import.invalidJson'))
      return
    }
    const payload = asTumbuhExport(parsed)
    if (!payload) {
      setToast(t('toast.import.notBackup'))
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
    setToast(t('toast.backup.imported'))
  }

  const switchBaby = (id: string) => {
    if (id === activeId) return
    setActiveId(id)
    setMeasurements(loadMeasurements(id).sort((a, b) => a.date.localeCompare(b.date)))
    setMilestoneChecks(loadMilestones(id))
    setDevBandOverride(null)
    setScreen('home')
    setForm(blankForm())
    if (metric === 'wfh') setMetric('weight')
    setDeleteId(null)
    setProfileOpen(false)
    setNewBabyOpen(false)
    setToast(t('toast.profile.switched'))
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
    setToast(t('toast.profile.deleted'))
  }

  const saveNewBaby = (event: FormEvent) => {
    event.preventDefault()
    if (!newBabyDraft.name.trim() || !newBabyDraft.birthDate) return
    const baby: BabyRecord = { id: `b-${Date.now()}`, ...newBabyDraft, name: newBabyDraft.name.trim() }
    setBabies((current) => [...current, baby])
    setNewBabyOpen(false)
    switchBaby(baby.id)
    setToast(t('toast.profile.added'))
  }

  if (!onboarded) {
    return (
      <main className="app-shell onboarding-screen" style={shellStyle}>
        <form className="onboarding-card card-surface" onSubmit={completeOnboarding}>
          <div className="brand"><span className="brand-mark"><img src="./logo.png" alt="" /></span><span>Tumbuh Sehat</span></div>
          <div><h1>{t('onboarding.welcome')}</h1><p>{t('onboarding.subtitle')}</p></div>
          <label><span className="field-label">{t('field.babyName')}</span><input value={onboardingDraft.name} onChange={(e) => setOnboardingDraft({ ...onboardingDraft, name: e.target.value })} placeholder={t('field.babyName.placeholder')} /></label>
          <div><span className="field-label">{t('field.sex')}</span>
            <div className="segmented-control">{(['Female', 'Male'] as const).map((sex) => <button type="button" key={sex} className={onboardingDraft.sex === sex ? 'active' : ''} onClick={() => setOnboardingDraft({ ...onboardingDraft, sex })}>{onboardingDraft.sex === sex && <Check size={14} />}{sex === 'Female' ? t('sex.female') : t('sex.male')}</button>)}</div>
          </div>
          <label><span className="field-label">{t('field.dob')}</span><input type="date" max={today()} value={onboardingDraft.birthDate} onChange={(e) => setOnboardingDraft({ ...onboardingDraft, birthDate: e.target.value })} /></label>
          <button className="primary-button save-button" type="submit" disabled={!onboardingDraft.name.trim() || !onboardingDraft.birthDate}>{t('onboarding.start')}</button>
          <p className="demo-note"><ShieldCheck size={12} /> {t('onboarding.privateNote')}</p>
        </form>
      </main>
    )
  }

  const renderHome = () => (
    <div className="screen-content home-screen">
      <div className="brand-row">
        <div className="brand"><span className="brand-mark"><img src="./logo.png" alt="" /></span><span>Tumbuh Sehat</span></div>
        <button className="icon-button soft" onClick={() => setScreen('care')} aria-label={t('aria.openSettings')}><Bell size={19} /><span className="notification-dot" /></button>
      </div>

      <div className="greeting-block">
        <p>{t('home.greeting')}</p>
        <h1>{t('home.growthOf', { name: profile.name })}</h1>
      </div>

      <section className="baby-hero">
        <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        <div className="baby-avatar"><img src={profile.sex === 'Male' ? './avatars/male.png' : './avatars/female.png'} alt="" /></div>
        <div className="baby-hero-copy">
          <div className="baby-name-row"><h2>{profile.name}</h2><span>{ageLabel(profile.birthDate, lang)}</span></div>
          <p>{t('home.tagline')}</p>
          <div className="hero-checkin">{t('home.nextCheckin', { date: shortDate(nextVisit, lang) })}</div>
        </div>
        <button className="hero-edit" aria-label={t('aria.editBabyProfile')} onClick={() => { setProfileDraft(profile); setProfileOpen(true) }}><Pencil size={15} /></button>
      </section>

      {latest ? (
        <>
          <div className="section-heading"><h3>{t('home.latestMeasurements')}</h3><span>{shortDate(latest.date, lang)}</span></div>
          <div className="metric-grid">
            <button className="metric-card" onClick={() => { setMetric('weight'); setScreen('growth') }}>
              <span className="metric-icon mint"><Scale size={18} /></span>
              <span className="metric-label">{t('metric.weight')}</span>
              <strong>{latest.weight.toFixed(1)}<small> {t('unit.kg')}</small></strong>
              <span className={`metric-delta${weightDelta < 0 ? ' down' : ''}`}>{weightDelta < 0 ? <TrendingDown size={12} /> : <TrendingUp size={12} />} {weightDelta >= 0 ? '+' : ''}{weightDelta.toFixed(1)} {t('unit.kg')} <em>{t('metric.sinceLast')}</em></span>
            </button>
            <button className="metric-card" onClick={() => { setMetric('length'); setScreen('growth') }}>
              <span className="metric-icon peach"><Ruler size={18} /></span>
              <span className="metric-label">{t('metric.length')}</span>
              <strong>{latest.length.toFixed(1)}<small> {t('unit.cm')}</small></strong>
              <span className={`metric-delta${lengthDelta < 0 ? ' down' : ''}`}>{lengthDelta < 0 ? <TrendingDown size={12} /> : <TrendingUp size={12} />} {lengthDelta >= 0 ? '+' : ''}{lengthDelta.toFixed(1)} {t('unit.cm')} <em>{t('metric.sinceLast')}</em></span>
            </button>
          </div>

          <section className="chart-preview card-surface">
            <div className="section-heading"><div><h3>{t('home.growthJourney')}</h3><p>{t('home.recordedWeight')}</p></div><button className="text-link" onClick={() => { setMetric('weight'); setScreen('growth') }}>{t('home.details')} <ChevronRight size={13} /></button></div>
            <GrowthChart measurements={measurements} metric="weight" compact profile={profile} lang={lang} />
          </section>
        </>
      ) : (
        <button className="empty-card" onClick={() => openAdd()}><Plus size={22} /><strong>{t('home.addFirst')}</strong><span>{t('home.startRecord', { name: profile.name })}</span></button>
      )}

      <section className="next-visit-card">
        <div className="visit-date-block"><span>{new Intl.DateTimeFormat(localeFor(lang), { month: 'short' }).format(new Date(`${nextVisit}T12:00:00`)).toUpperCase()}</span><strong>{new Date(`${nextVisit}T12:00:00`).getDate()}</strong></div>
        <div><span className="eyebrow-light">{t('home.monthlyCheckin')}</span><h2>{t('home.posyanduVisit')}</h2><p><Clock3 size={13} /> {t('home.visitHint')}</p></div>
        <label className="reschedule-button"><CalendarDays size={15} /><input aria-label={t('home.visitDate.aria')} type="date" value={nextVisit} onChange={(e) => setNextVisit(e.target.value)} /></label>
      </section>
      <p className="demo-note"><Info size={12} /> {t('home.disclaimer')}</p>
    </div>
  )

  const renderAdd = () => (
    <div className="screen-content form-screen">
      <div className="page-header">
        <button className="icon-button soft" onClick={() => setScreen(previousScreen)} aria-label={t('aria.goBack')}><ChevronLeft size={21} /></button>
        <div><h1>{form.id ? t('add.editTitle') : t('add.newTitle')}</h1><p>{form.id ? t('add.editSubtitle') : t('add.newSubtitle', { name: profile.name })}</p></div>
        <span className="header-spacer" />
      </div>

      <form onSubmit={saveMeasurement} className="measurement-form">
        <section className="form-section card-surface">
          <div className="form-section-title"><span>1</span><div><h3>{t('add.section1.title')}</h3><p>{t('add.section1.subtitle', { name: profile.name })}</p></div></div>
          <label className="field-label">{t('field.measurementDate')}</label>
          <div className="input-with-icon"><CalendarDays size={17} /><input type="date" value={form.date} max={today()} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
        </section>

        <section className="form-section card-surface">
          <div className="form-section-title"><span>2</span><div><h3>{t('add.section2.title')}</h3><p>{t('add.section2.subtitle')}</p></div></div>
          <div className="form-two-columns">
            <label><span className="field-label">{t('field.weight')}</span><div className="unit-input"><Scale size={17} /><input inputMode="decimal" type="number" min="0" step="0.01" placeholder="0.0" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} /><b>{t('unit.kg')}</b></div></label>
            <label><span className="field-label">{t('field.length')}</span><div className="unit-input"><Ruler size={17} /><input inputMode="decimal" type="number" min="0" step="0.1" placeholder="0.0" value={form.length} onChange={(e) => setForm({ ...form, length: e.target.value })} /><b>{t('unit.cm')}</b></div></label>
          </div>
          <span className="field-label position-label">{t('field.position')}</span>
          <div className="segmented-control">
            {(['Lying down', 'Standing'] as MeasurePosition[]).map((position) => <button type="button" key={position} className={form.position === position ? 'active' : ''} onClick={() => setForm({ ...form, position })}>{form.position === position && <Check size={14} />}{position === 'Lying down' ? t('position.lying') : t('position.standing')}</button>)}
          </div>
        </section>

        <section className="form-section card-surface">
          <div className="form-section-title"><span>3</span><div><h3>{t('add.section3.title')} <em>{t('add.optional')}</em></h3><p>{t('add.section3.subtitle')}</p></div></div>
          <textarea rows={3} placeholder={t('field.notes.placeholder')} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </section>

        <div className="form-tip"><Stethoscope size={18} /><p>{t('add.tip')}</p></div>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <button className="primary-button save-button" type="submit"><CheckCircle2 size={18} />{form.id ? t('add.update') : t('add.save')}</button>
      </form>
    </div>
  )

  const renderHistory = () => {
    const records = [...measurements].reverse()
    const visibleRecords = historyFilter === 'recent' ? records.slice(0, 3) : records
    return (
      <div className="screen-content history-screen">
        <div className="page-header simple">
          <div><p>{t('history.eyebrow')}</p><h1>{t('history.title')}</h1><span>{t('history.count', { n: measurements.length, s: measurements.length === 1 ? '' : 's' })}</span></div>
          <button className="icon-button primary" onClick={() => openAdd()} aria-label={t('aria.addMeasurement')}><Plus size={21} /></button>
        </div>
        <div className="filter-tabs">
          <button className={historyFilter === 'all' ? 'active' : ''} onClick={() => setHistoryFilter('all')}>{t('history.all')}</button>
          <button className={historyFilter === 'recent' ? 'active' : ''} onClick={() => setHistoryFilter('recent')}>{t('history.recent')}</button>
        </div>
        {visibleRecords.length ? (
          <div className="history-list">
            {visibleRecords.map((item, index) => (
              <article className="history-card" key={item.id}>
                <div className="history-date"><span>{new Date(`${item.date}T12:00:00`).getDate()}</span><div><strong>{new Intl.DateTimeFormat(localeFor(lang), { month: 'long' }).format(new Date(`${item.date}T12:00:00`))}</strong><small>{new Date(`${item.date}T12:00:00`).getFullYear()} · {item.position === 'Lying down' ? t('position.lying') : t('position.standing')}</small></div></div>
                <div className="history-values"><span><Scale size={15} /><strong>{item.weight.toFixed(1)}</strong> {t('unit.kg')}</span><i /><span><Ruler size={15} /><strong>{item.length.toFixed(1)}</strong> {t('unit.cm')}</span></div>
                {item.notes && <p className="history-note">“{item.notes}”</p>}
                <div className="history-actions"><span>{index === 0 && historyFilter === 'all' ? t('history.latest') : t('history.record')}</span><div><button aria-label={t('aria.editMeasurement')} onClick={() => openAdd(item)}><Pencil size={15} /></button><button aria-label={t('aria.deleteMeasurement')} className="delete" onClick={() => setDeleteId(item.id)}><Trash2 size={15} /></button></div></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state"><ClipboardList size={35} /><h3>{t('history.empty.title')}</h3><p>{t('history.empty.body', { name: profile.name })}</p><button className="primary-button" onClick={() => openAdd()}><Plus size={17} /> {t('history.empty.cta')}</button></div>
        )}
      </div>
    )
  }

  const renderDevelopment = () => {
    const ageNow = Math.max(0, Math.floor(ageMonths(profile.birthDate, today())))
    // 2-6 y bands stay hidden until the child turns 2 (progressive disclosure)
    const visibleBandIndexes = milestoneBands.map((_, index) => index).filter((index) => ageNow >= 24 || milestoneBands[index].maxAge <= 24)
    const bandIdx = devBandOverride !== null && visibleBandIndexes.includes(devBandOverride) ? devBandOverride : devBandForAge(ageNow)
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
          {visibleBandIndexes.map((index) => (
            <button key={milestoneBands[index].rangeLabel} className={index === bandIdx ? 'active' : ''} onClick={() => setDevBandOverride(index)}>{milestoneBands[index].rangeLabel}</button>
          ))}
        </div>

        <section className="card-surface dev-progress-card">
          <div className="section-heading"><div><h3>{t('dev.progress', { range: band.rangeLabel })}</h3><p>{t('dev.ageLine', { n: ageNow })}</p></div><span>{bandPercent}%</span></div>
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
                  <strong>{lang === 'id' ? item.id : item.en}</strong>
                  <small>{lang === 'id' ? item.en : item.id}</small>
                  <div className="dev-item-actions">
                    <label className="dev-check">
                      <input type="checkbox" checked={answers[index] === true} onChange={(event) => answer(index, event.target.checked)} />
                      <span>{t('dev.canDo')}</span>
                    </label>
                    {answers[index] !== true && (
                      <button className="dev-tip-btn" onClick={() => setTipFor({ bandIndex: bandIdx, itemIndex: index })}><Lightbulb size={12} /> {t('dev.tipsBtn')}</button>
                    )}
                  </div>
                </div>
              ))}
          </div>
          {complete && (
            <div className={`dev-result ${allYes ? 'pass' : 'consult'}`}>
              {allYes
                ? t('dev.result.pass')
                : t('dev.result.consult')}
            </div>
          )}
        </section>

        <section className="trend-card dev-tips"><span><Sparkles size={21} /></span><div><h3>{t('dev.stimulation')}</h3><ul>{(lang === 'id' ? band.tips : band.tipsEn).map((tip) => <li key={tip}>{tip}</li>)}</ul></div></section>
      </div>
    )
  }

  const renderGrowth = () => {
    const chartRecords = range === 'six' ? measurements.slice(-6) : measurements
    // Narrowed for the weight/length branch below (wfh and development render separately)
    const chartMetric: Metric = metric === 'length' ? 'length' : 'weight'
    return (
      <div className="screen-content growth-screen">
        <div className="page-header simple"><div><p>{t('charts.eyebrow')}</p><h1>{t('charts.title')}</h1><span>{profile.name} · {ageLabel(profile.birthDate, lang)}</span></div><span className="header-icon"><BarChart3 size={22} /></span></div>
        <div className="metric-switch">
          <button className={metric === 'weight' ? 'active' : ''} onClick={() => setMetric('weight')}><Scale size={16} /> {t('metric.weight')}</button>
          <button className={metric === 'length' ? 'active' : ''} onClick={() => setMetric('length')}><Ruler size={16} /> {t('metric.length')}</button>
          {activeAgeMonths >= 24 && <button className={metric === 'wfh' ? 'active' : ''} onClick={() => setMetric('wfh')}><Scale size={16} /> {t('metric.wh')}</button>}
          <button className={metric === 'development' ? 'active' : ''} onClick={() => setMetric('development')}><Baby size={16} /> {t('metric.development')}</button>
        </div>

        {metric === 'wfh' && activeAgeMonths >= 24 ? (
          latest && chartRecords.length ? (
            <section className="full-chart-card card-surface">
              <div className="chart-card-header"><div><span>{t('charts.wfh.title')}</span><strong>{latest.weight.toFixed(1)} <small>{t('unit.kg')} · {latest.length.toFixed(1)} {t('unit.cm')}</small></strong></div>{(() => { const gizi = wfhCategory(profile.sex === 'Male' ? 'male' : 'female', latest.length, latest.weight); return gizi ? <span className={`gizi-chip ${gizi.tone}`}>{gizi.id}</span> : null })()}</div>
              <WeightForHeightChart measurements={chartRecords} profile={profile} lang={lang} />
              <div className="range-tabs"><button className={range === 'six' ? 'active' : ''} onClick={() => setRange('six')}>{t('charts.last6')}</button><button className={range === 'all' ? 'active' : ''} onClick={() => setRange('all')}>{t('charts.all')}</button></div>
              <p className="chart-reference">{t('charts.wfh.note', { sex: profile.sex === 'Male' ? t('sex.boys') : t('sex.girls') })}</p>
            </section>
          ) : <div className="empty-state"><LineChart size={35} /><h3>{t('charts.empty.title')}</h3><p>{t('charts.empty.body')}</p><button className="primary-button" onClick={() => openAdd()}><Plus size={17} /> {t('history.empty.cta')}</button></div>
        ) : metric === 'development' ? renderDevelopment() : latest && chartRecords.length ? (
          <>
            <section className="full-chart-card card-surface">
              <div className="chart-card-header"><div><span>{t('charts.latest', { metric: chartMetric === 'weight' ? t('metric.weight') : t('metric.length') })}</span><strong>{latest[chartMetric].toFixed(1)} <small>{chartMetric === 'weight' ? t('unit.kg') : t('unit.cm')}</small></strong></div><span className={`trend-pill${(metric === 'weight' ? weightDelta : lengthDelta) < 0 ? ' down' : ''}`}>{(metric === 'weight' ? weightDelta : lengthDelta) < 0 ? <TrendingDown size={13} /> : <TrendingUp size={13} />} {metric === 'weight' ? `${weightDelta >= 0 ? '+' : ''}${weightDelta.toFixed(1)} ${t('unit.kg')}` : `${lengthDelta >= 0 ? '+' : ''}${lengthDelta.toFixed(1)} ${t('unit.cm')}`}</span></div>
              <GrowthChart measurements={chartRecords} metric={chartMetric} profile={profile} lang={lang} />
              <div className="range-tabs"><button className={range === 'six' ? 'active' : ''} onClick={() => setRange('six')}>{t('charts.last6')}</button><button className={range === 'all' ? 'active' : ''} onClick={() => setRange('all')}>{t('charts.all')}</button></div>
              {latest && ageMonths(profile.birthDate, latest.date) <= 24 && <p className="chart-reference">{t('charts.baby.note', { indicator: metric === 'weight' ? t('charts.indicator.weightBaby') : t('charts.indicator.lengthBaby'), sex: profile.sex === 'Male' ? t('sex.boys') : t('sex.girls') })}</p>}
              {activeAgeMonths > 24 && <p className="chart-reference">{t('charts.toddler.note', { indicator: metric === 'weight' ? t('charts.indicator.weightToddler') : t('charts.indicator.heightToddler'), sex: profile.sex === 'Male' ? t('sex.boys') : t('sex.girls') })}</p>}
            </section>
            <section className="trend-card"><span><LineChart size={21} /></span><div><h3>{t('charts.trend.title')}</h3><p>{t('charts.trend.body', { n: chartRecords.length, s: chartRecords.length === 1 ? '' : 's', from: shortDate(chartRecords[0].date, lang), to: shortDate(chartRecords[chartRecords.length - 1].date, lang) })}</p></div></section>
          </>
        ) : <div className="empty-state"><LineChart size={35} /><h3>{t('charts.empty.title')}</h3><p>{t('charts.empty.body')}</p><button className="primary-button" onClick={() => openAdd()}><Plus size={17} /> {t('history.empty.cta')}</button></div>}

        {metric !== 'development' && <section className="chart-info card-surface">
          <button onClick={() => setChartInfoOpen(!chartInfoOpen)} aria-expanded={chartInfoOpen}><span><Info size={17} /> {t('charts.info.title')}</span><ChevronRight className={chartInfoOpen ? 'rotated' : ''} size={17} /></button>
          {chartInfoOpen && <p>{t('charts.info.body', { sex: profile.sex === 'Male' ? t('sex.boys') : t('sex.girls') })}</p>}
        </section>}
        <p className="demo-note">{metric === 'development'
          ? <><Info size={12} /> {t('dev.footer')}</>
          : <><ShieldCheck size={12} /> {t('charts.footer')}</>}</p>
      </div>
    )
  }

  const renderCare = () => (
    <div className="screen-content care-screen">
      <div className="page-header simple"><div><p>{t('settings.eyebrow')}</p><h1>{t('settings.title')}</h1><span>{t('settings.subtitle')}</span></div><span className="header-icon"><Settings size={22} /></span></div>

      <div className="section-heading care-heading"><h3>{t('settings.myBabies')}</h3><span>{t('settings.profiles', { n: babies.length, s: babies.length === 1 ? '' : 's' })}</span></div>
      <section className="settings-card card-surface">
        {babies.map((baby) => (
          <button key={baby.id} className={`setting-row ${baby.id === activeId ? 'active-baby' : ''}`} onClick={() => switchBaby(baby.id)}>
            <img className="row-avatar" src={baby.sex === 'Male' ? './avatars/male.png' : './avatars/female.png'} alt="" />
            <span><strong>{baby.name}</strong><small>{baby.sex === 'Male' ? t('sex.male') : t('sex.female')} · {ageLabel(baby.birthDate, lang)}{baby.id === activeId ? t('settings.active') : ''}</small></span>
            {baby.id === activeId ? <Check size={15} /> : <ChevronRight size={15} />}
          </button>
        ))}
        <button className="setting-row" onClick={() => { setNewBabyDraft({ name: '', birthDate: '', sex: 'Female' }); setNewBabyOpen(true) }}>
          <span className="setting-icon peach"><Plus size={18} /></span>
          <span><strong>{t('settings.addBaby')}</strong><small>{t('settings.addBaby.desc')}</small></span>
          <ChevronRight size={15} />
        </button>
      </section>

      <div className="section-heading care-heading"><h3>{t('settings.general')}</h3></div>
      <section className="settings-card card-surface">
        <button className="setting-row" onClick={() => { setProfileDraft(profile); setProfileOpen(true) }}>
          <span className="setting-icon mint"><User size={18} /></span>
          <span><strong>{t('settings.babyProfile')}</strong><small>{t('settings.babyProfile.desc', { name: profile.name, age: ageLabel(profile.birthDate, lang) })}</small></span>
          <ChevronRight size={15} />
        </button>
      </section>

      <div className="section-heading care-heading"><h3>{t('settings.theme')}</h3></div>
      <section className="settings-card card-surface">
        {([
          { id: 'default', label: t('theme.default'), desc: t('theme.default.desc'), colors: ['#0f766e', '#d3f2ed', '#fafaf7'] },
          { id: 'dark', label: t('theme.dark'), desc: t('theme.dark.desc'), colors: ['#0D2F2E', '#14B8A6', '#F59E0B'] },
        ] as const).map((option) => (
          <button key={option.id} className={`setting-row ${theme === option.id ? 'active-baby' : ''}`} onClick={() => setTheme(option.id)}>
            <span className="theme-dots">{option.colors.map((color) => <i key={color} style={{ background: color }} />)}</span>
            <span><strong>{option.label}</strong><small>{option.desc}</small></span>
            {theme === option.id ? <Check size={15} /> : <ChevronRight size={15} />}
          </button>
        ))}
      </section>

      <div className="section-heading care-heading"><h3>{t('settings.language')}</h3></div>
      <section className="settings-card card-surface">
        {([
          { id: 'en', label: t('language.en'), desc: t('language.en.desc') },
          { id: 'id', label: t('language.id'), desc: t('language.id.desc') },
        ] as const).map((option) => (
          <button key={option.id} className={`setting-row ${lang === option.id ? 'active-baby' : ''}`} onClick={() => setLang(option.id)}>
            <span className="setting-icon mint"><span className="lang-flag">{option.id === 'id' ? 'ID' : 'EN'}</span></span>
            <span><strong>{option.label}</strong><small>{option.desc}</small></span>
            {lang === option.id ? <Check size={15} /> : <ChevronRight size={15} />}
          </button>
        ))}
      </section>

      <div className="section-heading care-heading"><h3>{t('settings.data')}</h3></div>
      <section className="settings-card card-surface">
        <button className="setting-row" onClick={exportAllData}>
          <span className="setting-icon mint"><Download size={18} /></span>
          <span><strong>{t('data.export')}</strong><small>{t('data.export.desc')}</small></span>
          <ChevronRight size={15} />
        </button>
        <button className="setting-row" onClick={() => importInputRef.current?.click()}>
          <span className="setting-icon peach"><Upload size={18} /></span>
          <span><strong>{t('data.import')}</strong><small>{t('data.import.desc')}</small></span>
          <ChevronRight size={15} />
        </button>
        <input ref={importInputRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={(e) => { const file = e.target.files?.[0]; if (file) handleImportFile(file); e.target.value = '' }} />
      </section>

      <div className="privacy-note"><ShieldCheck size={20} /><div><strong>{t('settings.privacy.title')}</strong><p>{t('settings.privacy.body')}</p></div></div>
      <p className="demo-note"><Info size={12} /> {t('settings.disclaimer')}</p>
    </div>
  )

  const currentContent = screen === 'home' ? renderHome() : screen === 'add' ? renderAdd() : screen === 'history' ? renderHistory() : screen === 'growth' ? renderGrowth() : renderCare()

  return (
    <main className="app-shell" style={shellStyle}>
      <div className="app-scroll" key={screen}>{currentContent}</div>

            {screen !== 'add' && <nav className="bottom-nav" aria-label={t('nav.aria')}>
              <button className={screen === 'home' ? 'active' : ''} onClick={() => setScreen('home')}><Home size={20} /><span>{t('nav.home')}</span></button>
              <button className={screen === 'history' ? 'active' : ''} onClick={() => setScreen('history')}><ClipboardList size={20} /><span>{t('nav.history')}</span></button>
              <button className="add-nav" onClick={() => openAdd()} aria-label={t('aria.addMeasurement')}><span><Plus size={24} /></span><small>{t('nav.add')}</small></button>
              <button className={screen === 'growth' ? 'active' : ''} onClick={() => setScreen('growth')}><LineChart size={20} /><span>{t('nav.charts')}</span></button>
              <button className={screen === 'care' ? 'active' : ''} onClick={() => setScreen('care')}><Settings size={20} /><span>{t('nav.settings')}</span></button>
            </nav>}

            {toast && <div className="app-toast" role="status"><CheckCircle2 size={16} />{toast}</div>}

            {importPayload && <div className="modal-backdrop"><div className="confirm-dialog"><span className="dialog-icon"><Upload size={22} /></span><h3>{t('dialog.import.title')}</h3><p>{t('dialog.import.body', { n: importPayload.babies.length, s: importPayload.babies.length === 1 ? '' : 's', date: shortDate(importPayload.exportedAt.slice(0, 10), lang) })}</p><div><button onClick={() => setImportPayload(null)}>{t('dialog.cancel')}</button><button className="primary-button" onClick={confirmImport}>{t('dialog.import.confirm')}</button></div></div></div>}

            {deleteId && <div className="modal-backdrop"><div className="confirm-dialog"><span className="dialog-icon"><Trash2 size={22} /></span><h3>{t('dialog.deleteRecord.title')}</h3><p>{t('dialog.deleteRecord.body', { name: profile.name })}</p><div><button onClick={() => setDeleteId(null)}>{t('dialog.cancel')}</button><button className="danger-button" onClick={removeMeasurement}>{t('dialog.delete')}</button></div></div></div>}

            {newBabyOpen && <div className="modal-backdrop"><form className="profile-dialog" onSubmit={saveNewBaby}>
              <div className="dialog-heading"><div><h3>{t('dialog.addBaby.title')}</h3><p>{t('dialog.addBaby.body')}</p></div><button type="button" className="icon-button soft" onClick={() => setNewBabyOpen(false)}><X size={18} /></button></div>
              <label><span className="field-label">{t('field.babyName')}</span><input value={newBabyDraft.name} onChange={(e) => setNewBabyDraft({ ...newBabyDraft, name: e.target.value })} /></label>
              <label><span className="field-label">{t('field.dob')}</span><input type="date" max={today()} value={newBabyDraft.birthDate} onChange={(e) => setNewBabyDraft({ ...newBabyDraft, birthDate: e.target.value })} /></label>
              <span className="field-label">{t('field.sex')}</span>
              <div className="segmented-control">{(['Female', 'Male'] as const).map((sex) => <button type="button" key={sex} className={newBabyDraft.sex === sex ? 'active' : ''} onClick={() => setNewBabyDraft({ ...newBabyDraft, sex })}>{newBabyDraft.sex === sex && <Check size={14} />}{sex === 'Female' ? t('sex.female') : t('sex.male')}</button>)}</div>
              <button className="primary-button" type="submit" disabled={!newBabyDraft.name.trim() || !newBabyDraft.birthDate}>{t('dialog.addBaby.confirm')}</button>
            </form></div>}

            {profileOpen && <div className="modal-backdrop"><form className="profile-dialog" onSubmit={(event) => { event.preventDefault(); if (!profileDraft.name.trim() || !profileDraft.birthDate) return; setBabies((current) => current.map((baby) => baby.id === activeId ? { ...baby, ...profileDraft, name: profileDraft.name.trim() } : baby)); setProfileOpen(false); setToast(t('toast.profile.updated')) }}>
              <div className="dialog-heading"><div><h3>{t('dialog.profile.title')}</h3><p>{t('dialog.profile.body')}</p></div><button type="button" className="icon-button soft" onClick={() => setProfileOpen(false)}><X size={18} /></button></div>
              <label><span className="field-label">{t('field.babyName')}</span><input value={profileDraft.name} onChange={(e) => setProfileDraft({ ...profileDraft, name: e.target.value })} /></label>
              <label><span className="field-label">{t('field.dob')}</span><input type="date" max={today()} value={profileDraft.birthDate} onChange={(e) => setProfileDraft({ ...profileDraft, birthDate: e.target.value })} /></label>
              <span className="field-label">{t('field.dob.growthRef')}</span><div className="segmented-control">{(['Female', 'Male'] as const).map((sex) => <button type="button" key={sex} className={profileDraft.sex === sex ? 'active' : ''} onClick={() => setProfileDraft({ ...profileDraft, sex })}>{profileDraft.sex === sex && <Check size={14} />}{sex === 'Female' ? t('sex.female') : t('sex.male')}</button>)}</div>
              <button className="danger-link-button" type="button" onClick={() => setBabyDeleteOpen(true)}><Trash2 size={14} /> {t('dialog.profile.delete')}</button>
              <button className="primary-button" type="submit">{t('dialog.profile.save')}</button>
            </form></div>}

            {tipFor && (() => {
              const tipItem = milestoneBands[tipFor.bandIndex].items[tipFor.itemIndex]
              return (
                <div className="modal-backdrop" onClick={() => setTipFor(null)}>
                  <div className="tip-dialog" onClick={(event) => event.stopPropagation()}>
                    <span className={`tip-domain ${tipItem.domain}`}>{lang === 'id' ? domainLabels[tipItem.domain] : domainLabelsEn[tipItem.domain]}</span>
                    <h3>{lang === 'id' ? tipItem.id : tipItem.en}</h3>
                    <p className="tip-en">{lang === 'id' ? tipItem.en : tipItem.id}</p>
                    <div className="tip-body"><Lightbulb size={15} /><p>{lang === 'id' ? tipItem.tip.id : tipItem.tip.en}</p></div>
                    <p className="tip-en">{lang === 'id' ? tipItem.tip.en : tipItem.tip.id}</p>
                    <p className="tip-note">{t('dialog.tip.duration')}</p>
                    <button className="primary-button" onClick={() => setTipFor(null)}>{t('dialog.tip.gotIt')}</button>
                  </div>
                </div>
              )
            })()}

            {babyDeleteOpen && <div className="modal-backdrop"><div className="confirm-dialog"><span className="dialog-icon"><Trash2 size={22} /></span><h3>{t('dialog.deleteProfile.title', { name: profile.name })}</h3><p>{t('dialog.deleteProfile.body', { name: profile.name })}</p><div><button onClick={() => setBabyDeleteOpen(false)}>{t('dialog.cancel')}</button><button className="danger-button" onClick={removeBaby}>{t('dialog.delete')}</button></div></div></div>}
    </main>
  )
}
