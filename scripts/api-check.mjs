// Runs tests/api.test.ts: the app's real Supabase store against a real Postgres and a real PostgREST,
// the server behind Supabase's data API. It needs no account, but does need two programs:
//
//   PG_BIN     folder holding initdb and postgres (version 15 or later)
//   POSTGREST  the postgrest program, from github.com/PostgREST/postgrest/releases
//
// Google sign-in and logo storage are stand-ins here. Only a real Supabase project can test those.
import { spawn, spawnSync } from 'node:child_process'
import { createHmac, randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createServer, request } from 'node:http'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import pg from 'pg'

const { PG_BIN, POSTGREST } = process.env
if (!PG_BIN || !POSTGREST) {
  console.error('Set PG_BIN and POSTGREST first. See the top of scripts/api-check.mjs.')
  process.exit(1)
}
const exe = process.platform === 'win32' ? '.exe' : ''
const [PG_PORT, REST_PORT, API_PORT] = [54331, 54332, 54333]
// A fresh folder each run, left for the system's temp cleanup.
const dir = mkdtempSync(join(tmpdir(), 'rosterreel-api-'))
const data = join(dir, 'data')
const secret = randomBytes(32).toString('hex')
const started = []

const STAND_INS = `
create role anon; create role authenticated; create role authenticator login noinherit; grant anon, authenticated to authenticator;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
create schema auth; create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
create schema storage;
create table storage.buckets (id text primary key, name text, public bool, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (bucket_id text, name text); alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
insert into auth.users select ('00000000-0000-0000-0000-00000000000' || g)::uuid, 'user' || g || '@example.com' from generate_series(1, 9) g;
`

function check(result, what) {
  if (result.status !== 0) throw new Error(`${what} failed:\n${result.stdout}\n${result.stderr}`)
  return result
}
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url')
function token(claims) {
  const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ exp: Math.floor(Date.now() / 1000) + 3600, ...claims })}`
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`
}
const claimsOf = (header = '') => JSON.parse(Buffer.from(header.split('.')[1] ?? 'e30', 'base64url').toString())

async function retry(what, attempt) {
  for (let i = 0; ; i++) {
    try {
      return await attempt()
    } catch (e) {
      if (i > 60) throw new Error(`${what} didn’t start: ${e.message}`)
      await new Promise((r) => setTimeout(r, 500))
    }
  }
}

let status = 1
try {
  check(spawnSync(join(PG_BIN, `initdb${exe}`), ['-D', data, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--no-locale'], { encoding: 'utf8' }), 'initdb')
  started.push(spawn(join(PG_BIN, `postgres${exe}`), ['-D', data, '-p', String(PG_PORT), '-h', '127.0.0.1'], { stdio: 'ignore' }))
  await retry('Postgres', async () => {
    const db = new pg.Client({ host: '127.0.0.1', port: PG_PORT, user: 'postgres', database: 'postgres' })
    await db.connect()
    await db.end()
  })
  // Load over a normal connection. Tables made in single-user mode get system IDs, and Postgres skips row security on those.
  const db = new pg.Client({ host: '127.0.0.1', port: PG_PORT, user: 'postgres', database: 'postgres' })
  await db.connect()
  await db.query(STAND_INS)
  for (const f of readdirSync('supabase/migrations').filter((f) => f.endsWith('.sql')).sort())
    await db.query(readFileSync(join('supabase/migrations', f), 'utf8'))
  await db.query('set role authenticated')
  const { rows } = await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not row_security_active(oid)`)
  if (rows.length) throw new Error(`Row security isn’t active on ${rows.map((r) => r.relname)}, so nothing here would prove anything.`)
  await db.end()

  const conf = join(dir, 'postgrest.conf')
  writeFileSync(conf, `db-uri = "postgres://authenticator@127.0.0.1:${PG_PORT}/postgres"\ndb-schemas = "public"\ndb-anon-role = "anon"\njwt-secret = "${secret}"\nserver-host = "127.0.0.1"\nserver-port = ${REST_PORT}\nlog-level = "${process.env.DEBUG ? 'info' : 'error'}"\n`)
  // PostgREST uses Postgres's client library, which Windows looks for on the PATH.
  const env = { ...process.env, PATH: `${PG_BIN}${delimiter}${process.env.PATH}` }
  started.push(spawn(POSTGREST, [conf], { stdio: ['ignore', 'ignore', 'inherit'], env }))

  // Supabase's front door, as far as supabase-js can tell.
  const door = createServer((req, res) => {
    if (req.url.startsWith('/auth/v1/user')) {
      const { sub, email } = claimsOf(req.headers.authorization)
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ id: sub, email, aud: 'authenticated', role: 'authenticated' }))
    } else if (req.url.startsWith('/rest/v1/')) {
      const headers = { ...req.headers }
      if (!claimsOf(headers.authorization).role) delete headers.authorization
      const up = request({ host: '127.0.0.1', port: REST_PORT, path: req.url.slice('/rest/v1'.length), method: req.method, headers }, (r) => {
        res.writeHead(r.statusCode, r.headers)
        r.pipe(res)
      })
      up.on('error', () => res.writeHead(502).end())
      req.pipe(up)
    } else res.writeHead(404).end()
  }).listen(API_PORT, '127.0.0.1')

  await retry('PostgREST', async () => {
    if ((await fetch(`http://127.0.0.1:${API_PORT}/rest/v1/`)).status >= 500) throw new Error('Not ready')
  })
  const people = Object.fromEntries(Array.from({ length: 9 }, (_, i) => {
    const id = `00000000-0000-0000-0000-00000000000${i + 1}`
    return [i + 1, token({ sub: id, email: `user${i + 1}@example.com`, role: 'authenticated', aud: 'authenticated' })]
  }))
  const testEnv = { ...process.env, API_URL: `http://127.0.0.1:${API_PORT}`, API_PEOPLE: JSON.stringify(people) }
  status = await new Promise((done) => spawn(process.execPath, ['scripts/test.mjs', 'tests/api.test.ts'], { stdio: 'inherit', env: testEnv }).on('exit', done))
  door.close()
  door.closeAllConnections()
} catch (e) {
  console.error(e.message)
} finally {
  for (const p of started.reverse()) p.kill()
}
process.exit(status ?? 1)
