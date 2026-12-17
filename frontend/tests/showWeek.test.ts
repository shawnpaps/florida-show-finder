import assert from 'node:assert/strict'
import test from 'node:test'
import { getShowWeek } from '../src/utils/showWeek.ts'

const cases = [
  ['midweek', '2026-12-16T17:00:00Z', '2026-12-14', '2026-12-20'],
  ['Sunday night in Florida', '2026-12-21T04:59:59Z', '2026-12-14', '2026-12-20'],
  ['Monday midnight in Florida', '2026-12-21T05:00:00Z', '2026-12-21', '2026-12-27'],
  ['year boundary', '2027-01-01T17:00:00Z', '2026-12-28', '2027-01-03'],
  ['leap day', '2028-02-29T17:00:00Z', '2028-02-28', '2028-03-05'],
  ['spring DST Sunday', '2026-03-08T07:00:00Z', '2026-03-02', '2026-03-08'],
  ['Monday after spring DST', '2026-03-09T04:00:00Z', '2026-03-09', '2026-03-15'],
  ['fall DST Sunday', '2026-11-01T06:00:00Z', '2026-10-26', '2026-11-01'],
] as const

for (const [name, now, start, end] of cases) {
  test(name, () => {
    const week = getShowWeek(new Date(now))
    assert.equal(week.start, start)
    assert.equal(week.end, end)
  })
}

test('formats a readable range without shifting calendar days', () => {
  assert.equal(getShowWeek(new Date('2026-12-16T17:00:00Z')).label, 'Dec 14 – Dec 20')
})
