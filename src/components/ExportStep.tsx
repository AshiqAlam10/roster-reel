import { useEffect, useRef, useState } from 'react'
import type { Profile, Source } from '../lib/project'
import { CANT_MAKE_VIDEO, canRender, reelSeconds, renderReel } from '../lib/render'
import { explainExport } from '../lib/problems'
import { MAX_REEL_SECONDS, SKILLS, coverage, orderClips } from '../lib/rubric'
import type { Clip } from '../lib/rubric'
import { clock } from '../lib/time'

interface Props {
  profile: Profile
  clips: Clip[]
  sources: Source[]
  logo?: ImageBitmap
  onBusy?: (busy: boolean) => void
}

type State = { is: 'ready'; cancelled?: boolean } | { is: 'working'; done: number } | { is: 'failed'; why: string } | { is: 'finished'; file: File; url: string }

export function ExportStep({ profile, clips, sources, logo, onBusy }: Props) {
  const { order, left } = orderClips(clips, profile.position)
  const [supported, setSupported] = useState<boolean>()
  const [state, setState] = useState<State>({ is: 'ready' })
  const abort = useRef<AbortController>(undefined)

  const working = state.is === 'working'
  useEffect(() => {
    if (!working) return
    onBusy?.(true)
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => {
      onBusy?.(false)
      window.removeEventListener('beforeunload', warn)
    }
  }, [working, onBusy])

  useEffect(() => {
    void canRender().then(setSupported)
    return () => abort.current?.abort()
  }, [])
  const url = state.is === 'finished' ? state.url : undefined
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  async function make() {
    const ctl = (abort.current = new AbortController())
    setState({ is: 'working', done: 0 })
    let wasHidden = document.hidden
    let at: string | undefined
    // Phones stop encoding when the screen sleeps. The lock is lost whenever the page is hidden, so ask again.
    let lock: WakeLockSentinel | undefined
    let over = false
    const stayAwake = async () => {
      lock = await navigator.wakeLock?.request('screen').catch(() => undefined)
      if (over) void lock?.release()
    }
    const onVisibility = () => {
      if (document.hidden) wasHidden = true
      else void stayAwake()
    }
    document.addEventListener('visibilitychange', onVisibility)
    void stayAwake()
    try {
      const blob = await renderReel({
        profile, clips: order, sources, logo, signal: ctl.signal,
        onProgress: (done) => !ctl.signal.aborted && setState({ is: 'working', done }),
        onPlay: (name) => { at = name },
      })
      const name = `${profile.firstName}-${profile.lastName}-reel`.replace(/[^\p{L}\p{N}-]+/gu, '-')
      const file = new File([blob], `${name}.mp4`, { type: 'video/mp4' })
      setState({ is: 'finished', file, url: URL.createObjectURL(file) })
    } catch (e) {
      setState(ctl.signal.aborted ? { is: 'ready', cancelled: true } : { is: 'failed', why: explainExport(e, { wasHidden, at }) })
    } finally {
      over = true
      document.removeEventListener('visibilitychange', onVisibility)
      void lock?.release()
    }
  }

  const shareable = state.is === 'finished' && navigator.canShare?.({ files: [state.file] })

  return (
    <div className="grid gap-10 md:grid-cols-[1.2fr_1fr]">
      <div>
        <h1 className="text-3xl">{state.is === 'finished' ? 'Your reel is ready' : 'Your reel, in order'}</h1>

        {state.is === 'finished' && (
          <div className="mt-4">
            <video src={state.url} controls playsInline className="aspect-video w-full bg-ink" />
            <div className="mt-4 flex flex-wrap gap-3">
              <a className="btn-go" href={state.url} download={state.file.name}>Download reel</a>
              {shareable && (
                <button className="btn-line" onClick={() => void navigator.share({ files: [state.file] }).catch(() => undefined)}>Share or save to photos</button>
              )}
              <button className="btn-line" onClick={() => setState({ is: 'ready' })}>Back to the list</button>
            </div>
            <p className="mt-4 text-[15px]">
              {(state.file.size / 1e6).toFixed(1)} MB. To send it to coaches, upload it to YouTube as unlisted and paste that link in your email.
              Ask a parent first if you’re under 18.
            </p>
          </div>
        )}

        {state.is === 'working' && (
          <div className="mt-6 border-4 border-white bg-court p-5">
            <p className="font-bold" aria-live="polite">Making your reel: {Math.round(state.done * 100)}%</p>
            <progress className="mt-3 h-3 w-full accent-zone" value={state.done} max={1} />
            <p className="mt-3">Keep this page open and the screen on until it finishes.</p>
            <button className="btn-key mt-4" onClick={() => abort.current?.abort()}>Cancel</button>
          </div>
        )}

        {(state.is === 'ready' || state.is === 'failed') && (
          <>
            {state.is === 'failed' && <p role="alert" className="mt-4 border-l-4 border-alert bg-white p-3 text-alert">{state.why}</p>}
            {state.is === 'ready' && state.cancelled && <p role="status" className="mt-4 border-l-4 border-zone bg-white p-3">Cancelled. Your plays are still here.</p>}
            <p className="mt-2">{clock(reelSeconds(order))} long with the title and contact cards.</p>
            <button className="btn-go mt-4 w-full sm:w-auto" disabled={!supported} onClick={() => void make()}>Make my reel</button>
            {supported === false && (
              <p role="alert" className="mt-3 border-l-4 border-alert bg-white p-3">
                {CANT_MAKE_VIDEO}
              </p>
            )}
            <ol className="mt-6">
              {order.map((c, i) => (
                <li key={c.id} className="flex gap-4 border-t border-line py-2.5">
                  <span className="jersey w-8 text-xl tabular-nums">{i + 1}</span>
                  <span><b>{SKILLS[c.skill].label}</b> from {clock(c.start)}</span>
                </li>
              ))}
            </ol>
            {left.length > 0 && (
              <p className="border-t border-line pt-3">
                {left.length} lower-rated {left.length === 1 ? 'play was' : 'plays were'} left out to stay under {MAX_REEL_SECONDS / 60} minutes.
              </p>
            )}
          </>
        )}
      </div>

      <section aria-label="Plays by skill">
        <h2 className="text-xl">What’s covered</h2>
        <ul className="mt-3">
          {coverage(clips, profile.position).map(({ skill, have, want }) => (
            <li key={skill} className="border-t border-line py-2.5">
              <div className="flex justify-between"><b>{SKILLS[skill].label}</b><span className="tabular-nums">{have} of {want}</span></div>
              <div className="mt-1.5 flex gap-1" aria-hidden>
                {Array.from({ length: want }, (_, i) => <span key={i} className={`h-2.5 flex-1 ${i < have ? 'bg-zone' : 'bg-line'}`} />)}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[15px] text-ink/75">These are targets. You can make a reel with any number of plays.</p>
      </section>
    </div>
  )
}
