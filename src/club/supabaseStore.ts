import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { PlainError } from '../lib/problems'
import { CONSENT_VERSION } from '../lib/consent'
import { cleanClips } from '../lib/project'
import { seasonOf } from '../lib/roster'
import type { AthleteDetails } from '../lib/roster'
import type { Database, Json } from './database.types'
import { isOpenReel } from './store'
import type { Athlete, ClubStore, Invite, MyAthlete, Reel, StaffRole } from './store'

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
  shareId: r.share_id,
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

type PublicJson = Pick<Tables['athletes']['Row'], 'first_name' | 'last_name' | 'jersey' | 'position' | 'grad_year' | 'height' | 'contact_email'> & {
  club: Pick<Tables['clubs']['Row'], 'name' | 'brand_color' | 'logo_path'>
  reel: { season: string; video_url: string }
}

export const connect = (url: string, key: string) => createClient<Database>(url, key, { auth: { flowType: 'pkce' } })

export function createSupabaseStore(db: SupabaseClient<Database>): ClubStore {
  const logoUrl = (path: string | null) => (path ? db.storage.from('logos').getPublicUrl(path).data.publicUrl : undefined)
  const toClub = (c: Pick<Tables['clubs']['Row'], 'id' | 'name' | 'brand_color' | 'logo_path'>) => ({
    id: c.id, name: c.name, color: c.brand_color, logoUrl: logoUrl(c.logo_path),
  })
  const latestReel = async (athleteId: string): Promise<Reel | undefined> =>
    (await ok(db.from('reels').select('*').eq('athlete_id', athleteId).order('created_at', { ascending: false }).limit(1))).map(toReel)[0]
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
      return rows.map(({ role, clubs: c }) => ({ ...toClub(c), role: role as StaffRole }))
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
      const latest = await latestReel(athleteId)
      if (isOpenReel(latest, season)) await changed(db.from('reels').update({ clip_plan: plan }).eq('id', latest.id).neq('status', 'approved').select('id'))
      else await ok(db.from('reels').insert({ athlete_id: athleteId, season, clip_plan: plan }))
    },
    async submitReel(athleteId, videoUrl) {
      const latest = await latestReel(athleteId)
      const change = { video_url: videoUrl, status: 'in_review' as const }
      if (latest && latest.status !== 'approved') return changed(db.from('reels').update(change).eq('id', latest.id).neq('status', 'approved').select('id'))
      await ok(db.from('reels').insert({
        athlete_id: athleteId, season: latest?.season ?? seasonOf(new Date()), clip_plan: (latest?.clips ?? []) as unknown as Json, ...change,
      }))
    },

    async waiting(clubId) {
      const { count, error } = await db.from('reels').select('id, athletes!inner(club_id)', { count: 'exact', head: true }).eq('athletes.club_id', clubId).eq('status', 'in_review')
      if (error) throw explainDatabase(error)
      return count ?? 0
    },
    approveReel: async (id, seenUrl) => void (await ok(db.rpc('approve_reel', { reel: id, seen_url: seenUrl }))),
    returnReel: (id) => changed(db.from('reels').update({ status: 'draft' }).eq('id', id).select('id')),
    renewShareLink: (athleteId) => changed(db.from('athletes').update({ share_id: crypto.randomUUID() }).eq('id', athleteId).select('id')),
    async publicProfile(shareId) {
      if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(shareId)) return undefined
      const p = (await ok(db.rpc('get_public_profile', { share: shareId }))) as unknown as PublicJson | null
      return p ? {
        firstName: p.first_name, lastName: p.last_name, jersey: p.jersey ?? '', position: p.position, gradYear: p.grad_year ? String(p.grad_year) : '',
        height: p.height ?? '', contactEmail: p.contact_email ?? '', season: p.reel.season, videoUrl: p.reel.video_url,
        club: { name: p.club.name, color: p.club.brand_color, logoUrl: logoUrl(p.club.logo_path) },
      } : undefined
    },

    staff: async (clubId) => (await ok(db.rpc('club_staff', { club: clubId }))).map((s) => ({ userId: s.user_id, role: s.role, email: s.email })),
    removeStaff: (clubId, id) => changed(db.from('club_members').delete().eq('club_id', clubId).eq('user_id', id).select('user_id')),
    invites: async (clubId) =>
      (await ok(db.from('invites').select('id, athlete_id, staff_role, relation, expires_at').eq('club_id', clubId).is('used_at', null).gt('expires_at', new Date().toISOString()).order('created_at'))).map((i): Invite => ({
        id: i.id, athleteId: i.athlete_id ?? undefined, as: (i.staff_role ?? i.relation)!, expiresAt: i.expires_at,
      })),
    cancelInvite: (id) => changed(db.from('invites').delete().eq('id', id).select('id')),
    inviteStaff: (clubId, role) => ok(db.rpc('invite_staff', { club: clubId, as_role: role })),
    inviteFamily: (athleteId, relation) => ok(db.rpc('invite_family', { athlete: athleteId, as_relation: relation })),
    family: async (athleteId) =>
      (await ok(db.rpc('athlete_family', { athlete: athleteId }))).map((f) => ({ userId: f.user_id, relation: f.relation, email: f.email ?? undefined })),
    removeFamily: (athleteId, id) => changed(db.from('athlete_access').delete().eq('athlete_id', athleteId).eq('user_id', id).select('user_id')),
    consented: async (clubId) =>
      (await ok(db.from('consents').select('athlete_id, athletes!inner(club_id)').eq('athletes.club_id', clubId).is('revoked_at', null))).map((c) => c.athlete_id),

    async acceptInvite(token) {
      const r = (await ok(db.rpc('accept_invite', { token }))) as { club_id: string; athlete_id: string | null }
      return { clubId: r.club_id, athleteId: r.athlete_id ?? undefined }
    },
    async myAthletes() {
      const me = await userId()
      if (!me) return []
      const rows = await ok(db.from('athlete_access')
        .select('relation, athletes(*, clubs(id, name, brand_color, logo_path), consents(granted_at, revoked_at), reels(*))')
        .eq('user_id', me).order('created_at'))
      return rows.map(({ relation, athletes: a }): MyAthlete => ({
        athlete: toAthlete(a), club: toClub(a.clubs), relation,
        consentedAt: a.consents.find((c) => !c.revoked_at)?.granted_at,
        reels: a.reels.sort((x, y) => y.created_at.localeCompare(x.created_at)).map(toReel),
      }))
    },
    setConsent: async (athleteId, allow) => void (await ok(db.rpc('set_consent', { athlete: athleteId, allow, wording: CONSENT_VERSION }))),
  }
}
