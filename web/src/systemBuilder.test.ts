import { describe as suite, expect, it } from 'vitest'
import { MAX_BATTERIES, MAX_INVERTERS, batteryRows, describe, sizeOf, visibility } from './systemBuilder'

suite('the System builder', () => {
  it('keeps the size inside what the scene holds', () => {
    expect(sizeOf(0, 0)).toEqual({ inverters: 1, batteries: 1 })
    expect(sizeOf(9, 99)).toEqual({ inverters: MAX_INVERTERS, batteries: MAX_BATTERIES })
    expect(sizeOf(Number.NaN, 2.6)).toEqual({ inverters: 1, batteries: 3 })
  })

  it('lists every numbered part once, and shows only the first ones asked for', () => {
    const v = visibility(2, 5)
    expect(v).toHaveLength(MAX_INVERTERS + MAX_BATTERIES)
    expect(new Set(v.map((p) => p.name)).size).toBe(v.length)
    expect(v.filter((p) => p.visible).map((p) => p.name)).toEqual(['inverter_1', 'inverter_2', 'battery_1', 'battery_2', 'battery_3', 'battery_4', 'battery_5'])
  })

  it('shows one inverter and one battery for the smallest system, and everything for the largest', () => {
    expect(visibility(1, 1).filter((p) => p.visible)).toHaveLength(2)
    expect(visibility(4, 12).every((p) => p.visible)).toBe(true)
  })

  it('describes the size and counts the battery rows', () => {
    expect(describe(1, 1)).toBe('1 inverter x 1 battery')
    expect(describe(4, 12)).toBe('4 inverters x 12 batteries')
    expect([1, 4, 5, 12].map(batteryRows)).toEqual([1, 1, 2, 3])
  })
})
