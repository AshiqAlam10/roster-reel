import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { PlainError } from '../lib/problems'
import { cleanClips } from '../lib/project'
import type { AthleteDetails } from '../lib/roster'
import type { Database, Json } from './database.types'
import { isOpenReel } from './store'
import type { Athlete, ClubStore, Reel, StaffRole } from './store'

type Tables = Database['public']['Tables']

/** Turns a database or network error into what happened and what to do about it. */
export function explainDatabase(error: { message: string; code?: string }): PlainError {
  const { message, code = '' } = error
  if (code === 'P0001') return new PlainError(message.endsWith('.') ? message : `${message}.`) // Written for people, in the migrations.
  if (code === '23505') return new PlainError('That already exists. Use a different name.')
  if (code === '23514' || code.startsWith('22')) return new PlainError('Something here isn’t in the right format. Check it and try again.')
  if (code === '42501') return new PlainError('Your account isn’t allowed to do that. Ask a club director.')
  if (code === 'PGRST301' || code === 'PGRST303' || /jwt/i.test(message)) return new PlainError('You’ve been signed out. Sign in again to carry on.')
  if (/fetch|network|load failed/i.test(message)) return new PlainError('The club workspace can’t be reached. Check your connection and try again.')
  return new PlainError('That didn’t work. Try again in a minute.')
}

async function ok<T>(query: PromiseLike<{ data: T; error: { message: string; code?: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await query
  if (error) throw explainDatabase(error)
  return data as NonNullable<T>
}

/** Row security hides rows instead of refusing, so changing nothing means it wasn't allowed or is gone. */
async function changed(query: PromiseLike<{ data: unknown[] | null; error: { message: string; code?: string } | null }>) {
  if (!(await ok(query)).length) throw new PlainError('That’s no longer there, or your account can’t change it. Reload the page.')
}

const toAthlete = (r: Tables['athletes']['Row']): Athlete => ({
  id: r.id,
  clubId: r.club_id,
  teamId: r.team_id ?? undefined,
  jersey: r.jersey ?? '',
  firstName: r.first_name,
  lastName: r.last_name,
  position: r.position,
  gradYear: r.grad_year ? String(r.grad_year) : '',
  height: r.height ?? '',
  contactEmail: r.contact_email ?? '',
})
const toReel = (r: Tables['reels']['Row']): Reel => ({
  id: r.id,
  athleteId: r.athlete_id,
  season: r.season,
  status: r.status,
  videoUrl: r.video_url ?? undefined,
  clips: cleanClips(r.clip_plan),
})
const fromDetails = (a: AthleteDetails) => ({
  jersey: a.jersey || null,
  first_name: a.firstName,
  last_name: a.lastName,
  position: a.position,
  grad_year: a.gradYear ? Number(a.gradYear) : null,
  height: a.height || null,
  contact_email: a.contactEmail || null,
})

export const connect = (url: string, key: string) => createClient<Database>(url, key, { auth: { flowType: 'pkce' } })

export function createSupabaseStore(db: SupabaseClient<Database>): ClubStore {
  const logoUrl = (path: string | null) => (path ? db.storage.from('logos').getPublicUrl(path).data.publicUrl : undefined)
  const userId = async () => (await db.auth.getSession()).data.session?.user.id

  return {
    demo: false,
    who: async () => (await db.auth.getSession()).data.session?.user.email,
    onSignInChange(done) {
      const { data } = db.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') done()
      })
      return () => data.subscription.unsubscribe()
    },
    async signIn() {
      const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } })
      if (error) throw new PlainError('Google sign-in didn’t open. Check your connection and try again.')
    },
    signOut: async () => void (await db.auth.signOut({ scope: 'local' })),

    async clubs() {
      const me = await userId()
      if (!me) return []
      const rows = await ok(db.from('club_members').select('role, clubs(id, name, brand_color, logo_path)').eq('user_id', me).order('created_at'))
      return rows.map(({ role, clubs: c }) => ({ id: c.id, name: c.name, color: c.brand_color, logoUrl: logoUrl(c.logo_path), role: role as StaffRole }))
    },
    createClub: (name) => ok(db.rpc('create_club', { club_name: name })),
    updateClub: (id, { name, color }) => changed(db.from('clubs').update({ name, brand_color: color }).eq('id', id).select('id')),
    async setLogo(clubId, image) {
      const old = (await ok(db.from('clubs').select('logo_path').eq('id', clubId).single())).logo_path
      let path: string | null = null
      if (image) {
        // A new name each time, so nobody keeps seeing the old logo from their browser's cache.
        path = `${clubId}/${crypto.randomUUID()}.png`
        const { error } = await db.storage.from('logos').upload(path, image, { contentType: 'image/png', cacheControl: '31536000' })
        if (error) throw new PlainError('The logo didn’t upload. Only directors can change it. Check your connection and try again.')
      }
      await changed(db.from('clubs').update({ logo_path: path }).eq('id', clubId).select('id'))
      if (old) await db.storage.from('logos').remove([old])
    },

    teams: async (clubId) =>
      (await ok(db.from('teams').select('*').eq('club_id', clubId).order('season', { ascending: false }).order('name'))).map((t) => ({
        id: t.id, clubId: t.club_id, name: t.name, season: t.season,
      })),
    addTeam: async (clubId, name, season) => (await ok(db.from('teams').insert({ club_id: clubId, name, season }).select('id').single())).id,
    updateTeam: (id, change) => changed(db.from('teams').update(change).eq('id', id).select('id')),
    removeTeam: (id) => changed(db.from('teams').delete().eq('id', id).select('id')),

    athletes: async (clubId) => (await ok(db.from('athletes').select('*').eq('club_id', clubId))).map(toAthlete),
    addAthletes: (clubId, teamId, list) =>
      changed(db.from('athletes').insert(list.map((a) => ({ ...fromDetails(a), club_id: clubId, team_id: teamId ?? null }))).select('id')),
    updateAthlete: (id, change) => changed(db.from('athletes').update({ ...fromDetails(change), team_id: change.teamId ?? null }).eq('id', id).select('id')),
    removeAthlete: (id) => changed(db.from('athletes').delete().eq('id', id).select('id')),

    reels: async (clubId) =>
      (await ok(db.from('reels').select('*, athletes!inner(club_id)').eq('athletes.club_id', clubId).order('created_at', { ascending: false }))).map(toReel),
    async savePlan(athleteId, season, clips) {
      const plan = cleanClips(clips) as unknown as Json
      const [latest] = (await ok(db.from('reels').select('*').eq('athlete_id', athleteId).order('created_at', { ascending: false }).limit(1))).map(toReel)
      if (isOpenReel(latest, season)) await changed(db.from('reels').update({ clip_plan: plan }).eq('id', latest.id).neq('status', 'approved').select('id'))
      else await ok(db.from('reels').insert({ athlete_id: athleteId, season, clip_plan: plan }))
    },
  }
}
