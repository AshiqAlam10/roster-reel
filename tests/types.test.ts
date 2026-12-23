import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { FILE, generate } from '../scripts/gen-types'

it('has database types that match the migrations (run `npm run types` if this fails)', async () => {
  expect(readFileSync(FILE, 'utf8').replaceAll('\r\n', '\n')).toBe(await generate())
})
