/**
 * The System builder: which named parts of the 3D scene are shown for a given system size. The scene (made in Spline) holds the
 * largest system: 4 inverters and 12 batteries. Smaller systems hide the extra parts. The names must match the scene's objects.
 * Conduit sits inside each unit's group, so hiding a unit hides its conduit too.
 */
export const MAX_INVERTERS = 4
export const MAX_BATTERIES = 12
/** The battery grid in the scene is 4 columns wide, numbered row by row from the top. */
export const BATTERY_COLUMNS = 4

export const inverterName = (n: number) => `inverter_${n}`
export const batteryName = (n: number) => `battery_${n}`

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number.isFinite(n) ? n : min)))

/** The sizes, kept inside what the scene holds. */
export const sizeOf = (inverters: number, batteries: number) => ({
  inverters: clamp(inverters, 1, MAX_INVERTERS),
  batteries: clamp(batteries, 1, MAX_BATTERIES),
})

/** The object name to show or hide for every numbered part. Equipment that is always visible is left out. */
export function visibility(inverters: number, batteries: number): { name: string; visible: boolean }[] {
  const size = sizeOf(inverters, batteries)
  const out: { name: string; visible: boolean }[] = []
  for (let i = 1; i <= MAX_INVERTERS; i++) out.push({ name: inverterName(i), visible: i <= size.inverters })
  for (let i = 1; i <= MAX_BATTERIES; i++) out.push({ name: batteryName(i), visible: i <= size.batteries })
  return out
}

/** A plain description of the size, for the page. */
export const describe = (inverters: number, batteries: number) => {
  const s = sizeOf(inverters, batteries)
  return `${s.inverters} inverter${s.inverters === 1 ? '' : 's'} x ${s.batteries} batter${s.batteries === 1 ? 'y' : 'ies'}`
}

/** Rows of batteries shown in the grid. */
export const batteryRows = (batteries: number) => Math.ceil(sizeOf(1, batteries).batteries / BATTERY_COLUMNS)
