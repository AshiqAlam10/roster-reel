import { useState } from 'react'
import { youtubeId } from '../lib/youtube'
import { useStore } from './context'

/** Nothing is asked of YouTube until someone taps play. */
export function ReelPlayer({ url, title, onPlay }: { url: string; title: string; onPlay?: () => void }) {
  const { store } = useStore()
  const [playing, setPlaying] = useState(false)
  const id = youtubeId(url)
  if (!playing) {
    return (
      <button className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-ink text-white" onClick={() => { setPlaying(true); onPlay?.() }}>
        <span className="inline-flex size-16 items-center justify-center bg-ball" aria-hidden>
          <svg viewBox="0 0 24 24" className="size-9 fill-ink"><path d="M6 3l15 9-15 9z" /></svg>
        </span>
        <span className="text-lg font-bold">Play reel</span>
        <span className="px-4 text-[15px]">{store.demo ? 'The demo plays the same animated reel for everyone' : 'Loads from YouTube when you tap'}</span>
      </button>
    )
  }
  if (store.demo) return <video src="/demo-reel.mp4" autoPlay muted controls playsInline className="aspect-video w-full bg-ink" />
  if (!id) return <p className="border-l-4 border-alert bg-white p-3 text-alert">This video link doesn’t work.</p>
  return (
    <iframe
      className="aspect-video w-full bg-ink" title={title} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
    />
  )
}
