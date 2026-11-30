export type Screen = 'home' | 'history' | 'add' | 'growth' | 'care'
export type Metric = 'weight' | 'length'
export type MeasurePosition = 'Lying down' | 'Standing'

export interface Measurement {
  id: string
  date: string
  weight: number
  length: number
  position: MeasurePosition
  notes: string
}

export interface BabyProfile {
  name: string
  birthDate: string
  sex: 'Female' | 'Male'
}

export interface Baby extends BabyProfile {
  id: string
}

export interface MilestoneCheck {
  id: string
  date: string
  bandIndex: number
  answers: boolean[]
  result: 'on-track' | 'consult' | 'in-progress'
}

export interface TumbuhExport {
  app: 'tumbuh-sehat'
  version: 1
  exportedAt: string
  babies: Array<Baby & { measurements: Measurement[]; milestones: MilestoneCheck[] }>
}
