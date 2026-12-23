import { useState } from 'react'
import { Field, Problem } from '../components/ui'
import { youtubeId, youtubeLink } from '../lib/youtube'
import { useStore } from './context'
import { useAction } from './hooks'
import type { Reel } from './store'

/** Paste the reel's YouTube link and send it for review. Used by families and by staff. */
export function ReelLink({ athleteId, reel, onSent }: { athleteId: string; reel?: Reel; onSent: () => Promise<void> }) {
  const { store } = useStore()
  const open = reel?.status === 'approved' ? undefined : reel
  const [text, setText] = useState(open?.videoUrl ?? '')
  const [wrong, setWrong] = useState(false)
  const { busy, error, run } = useAction()
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault()
        const id = youtubeId(text)
        setWrong(!id)
        if (id && (await run(() => store.submitReel(athleteId, youtubeLink(id))))) await onSent()
      }}
    >
      <Field label="YouTube link" hint="Upload the reel to YouTube as Unlisted, then use Share and copy the link.">
        <input className="field" type="url" inputMode="url" autoComplete="off" placeholder="https://youtu.be/…" value={text} onChange={(e) => { setText(e.target.value); setWrong(false) }} />
      </Field>
      {wrong && <Problem className="mt-3">That isn’t a link to a YouTube video. Open the video on YouTube, choose Share, and copy the link from there.</Problem>}
      <Problem className="mt-3">{error}</Problem>
      <button className="btn-line mt-4" disabled={busy || !text.trim()}>Send for review</button>
    </form>
  )
}
