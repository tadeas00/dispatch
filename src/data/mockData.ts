import {
  type Incident,
} from '../types/dispatch'

export { computeHospitalMetrics, mockHospitals } from './hospitalsData'

/**
 * Testovací události pro dispečink (s reálnými českými jmény a adresami z rajónů základen)
 */
export const mockIncidents: Incident[] = []
