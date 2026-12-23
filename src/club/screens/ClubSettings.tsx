import { useState } from 'react'
import { Link } from 'react-router'
import { Field, Note, Problem, usePage } from '../../components/ui'
import { inkOn } from '../../lib/color'
import { useClub } from '../context'
import { useAction } from '../hooks'
import { shrinkLogo } from '../logo'

export function ClubSettings() {
  const { store, club, paths, reloadClub } = useClub()
  const [name, setName] = useState(club.name)
  const [color, setColor] = useState(club.color)
  const [saved, setSaved] = useState(false)
  const details = useAction()
  const logo = useAction()
  usePage('Club details')

  const account = !store.demo && (
    <section className="mt-10">
      <h2 className="text-xl">Your account</h2>
      <button className="btn-line mt-3" onClick={() => void store.signOut()}>Sign out</button>
    </section>
  )
  if (club.role !== 'director') {
    return (
      <>
        <h1 className="text-3xl">Club details</h1>
        <p className="mt-3">Only directors can change the club’s name, color and logo.</p>
        {account}
      </>
    )
  }
  return (
    <div className="grid gap-10 md:grid-cols-[1fr_20rem]">
      <div>
        <h1 className="text-3xl">Club details</h1>
        <p className="mt-3 max-w-xl">These go on every reel your club makes.</p>
        <form
          className="mt-6 grid max-w-xl gap-5"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!(await details.run(() => store.updateClub(club.id, { name: name.trim(), color })))) return
            setSaved(true)
            await reloadClub()
          }}
        >
          <Field label="Club name"><input className="field" required minLength={2} maxLength={80} pattern=".*\S.*\S.*" title="At least two letters" value={name} onChange={(e) => { setName(e.target.value); setSaved(false) }} /></Field>
          <Field label="Club color"><input className="h-12 w-full border-2 border-line bg-white p-1" type="color" value={color} onChange={(e) => { setColor(e.target.value); setSaved(false) }} /></Field>
          <Problem>{details.error}</Problem>
          {saved && <Note>Saved.</Note>}
          <button className="btn-line justify-self-start" disabled={details.busy}>Save name and color</button>
        </form>

        <section className="mt-10 max-w-xl">
          <h2 className="text-xl">Logo</h2>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="btn-line cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-ink">
              {club.logoUrl ? 'Replace logo' : 'Add a logo'}
              <input
                type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={logo.busy}
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file && (await logo.run(async () => store.setLogo(club.id, await shrinkLogo(file))))) await reloadClub()
                }}
              />
            </label>
            {club.logoUrl && (
              <button className="btn px-2 text-alert" disabled={logo.busy} onClick={async () => (await logo.run(() => store.setLogo(club.id))) && void reloadClub()}>Remove logo</button>
            )}
          </div>
          <Problem className="mt-4">{logo.error}</Problem>
        </section>

        <p className="mt-10"><Link className="font-semibold text-zone underline" to={`${paths.clubs}/new`}>Add another club</Link></p>
        {account}
      </div>

      <aside aria-label="Title card preview" className="self-start md:sticky md:top-6">
        <div className="relative aspect-video overflow-hidden p-4" style={{ background: color, color: inkOn(color) }}>
          <div className="flex items-center gap-2">
            {club.logoUrl && <img src={club.logoUrl} alt="Club logo" className="size-10 object-contain" />}
            <p className="text-sm font-semibold wrap-anywhere">{name || 'Club name'}</p>
          </div>
          <p className="jersey absolute bottom-3 right-4 text-7xl" aria-hidden>7</p>
          <p className="jersey absolute bottom-3 left-4 text-xl">First<br />Last</p>
        </div>
        <p className="mt-2 text-[15px] text-ink/75">The opening card on your athletes’ reels.</p>
      </aside>
    </div>
  )
}
