import { expect, it } from 'vitest'
import { PUBLIC_FACTS } from '../src/lib/consent'
import { youtubeId, youtubeLink } from '../src/lib/youtube'
import { openDatabase } from './database'

it('lists exactly what the public page can show, no more and no less', async () => {
  const db = await openDatabase()
  await db.exec(`
    insert into auth.users values ('00000000-0000-0000-0000-000000000001', 'a@example.com');
    insert into clubs (id, name) values ('00000000-0000-0000-0000-0000000000c1', 'Club');
    insert into athletes (id, club_id, first_name, last_name, position, share_id) values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'A', 'B', 'S', '00000000-0000-0000-0000-0000000000f1');
    insert into consents (athlete_id, wording_version) values ('00000000-0000-0000-0000-0000000000a1', 'x');
    insert into reels (athlete_id, season, status, video_url) values ('00000000-0000-0000-0000-0000000000a1', '2026-27', 'approved', 'https://youtu.be/abcdefghijk');`)
  const { p } = (await db.query<{ p: Record<string, unknown> }>(`select get_public_profile('00000000-0000-0000-0000-0000000000f1') p`)).rows[0]
  const keys = Object.entries(p).flatMap(([k, v]) => (v && typeof v === 'object' ? Object.keys(v).map((x) => `${k}.${x}`) : [k]))
  expect(PUBLIC_FACTS.flatMap((f) => f.shows).sort()).toEqual(keys.sort())
})

it('reads any normal YouTube link and rejects everything else', () => {
  const id = 'aB3_-xyz012'
  for (const link of [
    `https://youtu.be/${id}`, `https://youtu.be/${id}?si=abc&t=3`, `https://www.youtube.com/watch?v=${id}`, `https://m.youtube.com/watch?feature=share&v=${id}`,
    `youtube.com/watch?v=${id}`, `https://www.youtube.com/shorts/${id}?feature=share`, `  https://youtube.com/live/${id} `, `https://www.youtube.com/embed/${id}`,
  ]) expect(youtubeId(link), link).toBe(id)
  for (const link of ['', 'hello', id, 'https://vimeo.com/123', `https://evil.com/watch?v=${id}`, `https://youtube.com.evil.com/watch?v=${id}`, 'https://youtu.be/short', `javascript:alert("${id}")`, 'https://www.youtube.com/@someone', `https://studio.youtube.com/video/${id}/edit`])
    expect(youtubeId(link), link).toBeUndefined()
  expect(youtubeLink(id)).toBe(`https://youtu.be/${id}`)
})
