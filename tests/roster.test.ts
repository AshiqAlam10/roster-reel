import { describe, expect, it } from 'vitest'
import { parseRoster, seasonOf } from '../src/lib/roster'

const good = (text: string, taken: string[] = []) => parseRoster(text, taken).filter((r) => r.athlete).map((r) => r.athlete!)
const problem = (text: string, taken: string[] = []) => parseRoster(text, taken)[0].problem

describe('parseRoster', () => {
  it('reads commas, spreadsheet tabs, blank lines and a heading row', () => {
    const text = 'Number, First, Last, Position, Grad year\n7, Juno, Marlowe, OH, 2028\n\n11\tWren\tCastell\tSetter\t2027\n'
    expect(good(text)).toEqual([
      { jersey: '7', firstName: 'Juno', lastName: 'Marlowe', position: 'OH', gradYear: '2028', height: '', contactEmail: '' },
      { jersey: '11', firstName: 'Wren', lastName: 'Castell', position: 'S', gradYear: '2027', height: '', contactEmail: '' },
    ])
    expect(parseRoster(text, [])).toHaveLength(2)
  })
  it('understands how coaches write positions and years', () => {
    const rows = good("#1,A,B,libero,'28\n2,A,B,DS,28\n3,A,B,rs,2028\n4,A,B,Middle,2028\n5,A,B,outside hitter,2028")
    expect(rows.map((r) => r.position)).toEqual(['L', 'L', 'OPP', 'MB', 'OH'])
    expect(rows[0]).toMatchObject({ jersey: '1', gradYear: '2028' })
  })
  it('allows a missing number or year', () => {
    expect(good(',Ana,Lee,S,')[0]).toMatchObject({ jersey: '', gradYear: '' })
    expect(good('4,Ana,Lee,S')[0]).toMatchObject({ jersey: '4', gradYear: '' })
  })
  it('says what is wrong with a bad row', () => {
    expect(problem('7,Juno')).toMatch(/needs a number, first name, last name and position/)
    expect(problem('123,Juno,Marlowe,OH,2028')).toMatch(/number/)
    expect(problem('7,,Marlowe,OH,2028')).toMatch(/first name/)
    expect(problem('7,Juno,Marlowe,Striker,2028')).toMatch(/“Striker” isn’t a position/)
    expect(problem('7,Juno,Marlowe,OH,1999')).toMatch(/graduation year/)
    expect(problem(`7,${'x'.repeat(41)},Marlowe,OH,2028`)).toMatch(/too long/)
  })
  it('refuses extra columns, so nobody pastes birthdays in by accident', () => {
    expect(problem('7,Juno,Marlowe,OH,2028,2010-04-02')).toMatch(/too many parts/)
  })
  it('catches a number used twice, in the list or on the team already', () => {
    expect(parseRoster('7,A,B,OH\n7,C,D,S', [])[1].problem).toMatch(/7 is already/)
    expect(problem('7,A,B,OH', ['7'])).toMatch(/7 is already/)
    expect(parseRoster(',A,B,OH\n,C,D,S', []).every((r) => r.athlete)).toBe(true)
  })
})

it('names the season a date falls in, turning over in August', () => {
  expect(seasonOf(new Date(2026, 11, 23))).toBe('2026-27')
  expect(seasonOf(new Date(2027, 6, 31))).toBe('2026-27')
  expect(seasonOf(new Date(2099, 7, 1))).toBe('2099-00')
})
