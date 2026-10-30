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
