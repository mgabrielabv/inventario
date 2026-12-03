/* Escenarios visuales de la ficha: valores acotados y normalización compartida
   entre el panel, la migración de datos y la importación de respaldos. */

import { ESCENARIOS, type Escenario } from '../types'

export const ESCENARIO_LABELS: Record<Escenario, string> = {
  natural: 'Natural',
  estudio: 'Estudio',
  arena: 'Arena',
  arcilla: 'Arcilla',
  obsidiana: 'Obsidiana',
  burdeos: 'Burdeos',
  aurora: 'Aurora',
}

const LEGACY_ESCENARIO: Record<string, Escenario> = {
  noche: 'obsidiana',
}

/** Devuelve el valor conocido o `undefined` para no inventar estilos. */
export const normalizeEscenario = (value: unknown): Escenario | undefined => {
  if (typeof value !== 'string') return undefined
  if (ESCENARIOS.includes(value as Escenario)) return value as Escenario
  return LEGACY_ESCENARIO[value]
}
