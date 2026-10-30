import type { BabyProfile, Measurement } from '@/types/growth'

export const demoProfile: BabyProfile = {
  name: 'Ayla',
  birthDate: '2026-03-16',
  sex: 'Female',
}

export const demoMeasurements: Measurement[] = [
  { id: 'm1', date: '2026-04-18', weight: 3.9, length: 52.5, position: 'Lying down', notes: 'First Posyandu record' },
  { id: 'm2', date: '2026-05-16', weight: 4.8, length: 56.1, position: 'Lying down', notes: '' },
  { id: 'm3', date: '2026-06-15', weight: 5.7, length: 59.4, position: 'Lying down', notes: '' },
  { id: 'm4', date: '2026-07-16', weight: 6.4, length: 62.0, position: 'Lying down', notes: '' },
  { id: 'm5', date: '2026-08-16', weight: 7.0, length: 64.5, position: 'Lying down', notes: '' },
  { id: 'm6', date: '2026-09-16', weight: 7.5, length: 66.4, position: 'Lying down', notes: 'Measured at Posyandu' },
  { id: 'm7', date: '2026-10-16', weight: 7.8, length: 68.2, position: 'Lying down', notes: '' },
]
