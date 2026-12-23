import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Profile } from '../lib/project'
import { inkOn } from '../lib/color'
import { POSITIONS } from '../lib/rubric'
import type { PositionId } from '../lib/rubric'

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[15px] text-ink/75">{hint}</span>}
    </label>
  )
}

interface Props {
  profile: Profile
  onChange: (p: Profile) => void
  logo?: ImageBitmap
  onLogo: (l?: ImageBitmap) => void
}

export function AthleteStep({ profile, onChange, logo, onLogo }: Props) {
  const [logoError, setLogoError] = useState('')
  const set = (key: keyof Profile) => (e: { target: { value: string } }) => onChange({ ...profile, [key]: e.target.value })
  const year = new Date().getFullYear()

  return (
    <div className="grid gap-10 md:grid-cols-[1fr_20rem]">
      <div className="grid grid-cols-2 gap-x-4 gap-y-5">
        <h1 className="col-span-2 text-3xl">Who is this reel for?</h1>
        <Field label="First name"><input className="field" autoComplete="off" value={profile.firstName} onChange={set('firstName')} /></Field>
        <Field label="Last name"><input className="field" autoComplete="off" value={profile.lastName} onChange={set('lastName')} /></Field>
        <Field label="Position">
          <select className="field" value={profile.position} onChange={set('position')}>
            {(Object.keys(POSITIONS) as PositionId[]).map((id) => <option key={id} value={id}>{POSITIONS[id].label}</option>)}
          </select>
        </Field>
        <Field label="Jersey number"><input className="field" inputMode="numeric" maxLength={2} value={profile.jersey} onChange={set('jersey')} /></Field>
        <Field label="Graduation year">
          <select className="field" value={profile.gradYear} onChange={set('gradYear')}>
            <option value="">Leave out</option>
            {Array.from({ length: 6 }, (_, i) => String(year + i)).map((y) => <option key={y}>{y}</option>)}
          </select>
        </Field>
        <Field label="Height"><input className="field" placeholder="5′11″" value={profile.height} onChange={set('height')} /></Field>
        <div className="col-span-2">
          <Field label="Contact for coaches" hint="Shown on the last screen. A parent’s or club director’s email works well.">
            <input className="field" type="email" value={profile.contact} onChange={set('contact')} />
          </Field>
        </div>
        <div className="col-span-2"><Field label="Club"><input className="field" value={profile.club} onChange={set('club')} /></Field></div>
        <Field label="Club color">
          <input className="h-12 w-full border-2 border-line bg-white p-1" type="color" value={profile.clubColor} onChange={set('clubColor')} />
        </Field>
        <div>
          <Field label="Club logo">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="w-full text-[15px] file:mr-2 file:min-h-12 file:border-2 file:border-solid file:border-line file:bg-white file:px-3 file:font-semibold"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                setLogoError('')
                try {
                  onLogo(f && (await createImageBitmap(f)))
                } catch {
                  onLogo(undefined)
                  setLogoError('That image couldn’t be opened. Use a PNG or JPG.')
                }
              }}
            />
          </Field>
          {logoError && <p role="alert" className="text-[15px] text-alert">{logoError}</p>}
        </div>
      </div>

      <aside aria-label="Title card preview" className="self-start md:sticky md:top-6">
        <div className="relative aspect-video overflow-hidden p-4" style={{ background: profile.clubColor, color: inkOn(profile.clubColor) }}>
          <p className="text-xs font-semibold">{profile.club || 'Club name'}{logo && ', logo added'}</p>
          <p className="jersey absolute bottom-3 right-4 text-7xl">{profile.jersey}</p>
          <div className="absolute bottom-3 left-4 max-w-[65%]">
            <p className="jersey text-xl">{profile.firstName || 'First'}<br />{profile.lastName || 'Last'}</p>
            <p className="mt-1 text-[11px] leading-tight">{POSITIONS[profile.position].label}{profile.gradYear && `, Class of ${profile.gradYear}`}</p>
          </div>
        </div>
        <p className="mt-2 text-[15px] text-ink/75">Your opening card. It shows for 3 seconds.</p>
      </aside>
    </div>
  )
}
