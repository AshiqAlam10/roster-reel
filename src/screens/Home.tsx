import { Link } from 'react-router'
import { POSITIONS, SKILLS, skillsFor } from '../lib/rubric'
import type { PositionId } from '../lib/rubric'

// Percent positions on our half of the court, net at the top.
const SPOTS: Record<PositionId, [number, number]> = {
  OH: [20, 21],
  MB: [50, 21],
  OPP: [80, 21],
  L: [28, 70],
  S: [72, 70],
}

function Court() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[30rem] border-4 border-white bg-court">
      <div className="absolute -left-4 -right-4 -top-2.5 h-3 bg-ink" aria-hidden />
      <div className="absolute inset-x-0 top-[38%] h-1 bg-white" aria-hidden />
      {(Object.keys(SPOTS) as PositionId[]).map((id) => (
        <Link
          key={id}
          to={`/make?position=${id}`}
          style={{ left: `${SPOTS[id][0]}%`, top: `${SPOTS[id][1]}%` }}
          className="absolute flex size-[27%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ink p-3 text-center text-[15px] font-bold leading-tight text-white hover:bg-ball hover:text-ink sm:text-lg"
        >
          {POSITIONS[id].label}
        </Link>
      ))}
    </div>
  )
}

export function Home() {
  return (
    <>
      <header className="bg-zone px-5 pb-14 pt-5 text-white">
        <div className="mx-auto max-w-5xl">
          <p className="text-xl font-extrabold">RosterReel</p>
          <div className="mt-8 grid items-center gap-9 md:grid-cols-2 md:gap-14">
            <div>
              <h1 className="text-[2.6rem] sm:text-6xl">Tap where you play</h1>
              <p className="mt-4 max-w-md text-lg">
                Mark your best plays and get a recruiting reel ordered for your position, with your club’s logo and colors on it.
                Free, and your footage never leaves your phone.
              </p>
              <Link to="/make?sample=1" className="btn mt-5 hidden border-2 border-white text-white md:inline-flex">
                Try it with a sample match
              </Link>
            </div>
            <Court />
            <Link to="/make?sample=1" className="btn border-2 border-white text-white md:hidden">
              Try it with a sample match
            </Link>
          </div>
        </div>
      </header>

      <main className="px-5 py-14">
        <div className="mx-auto max-w-5xl">
        <h2 className="text-3xl">What goes in each reel</h2>
        <p className="mt-3 max-w-2xl">
          Your strongest plays open the reel. After that, clips are grouped by skill, starting with the ones that matter most for your
          position. Aim for this many of each.
        </p>
        <dl className="mt-7 border-t-2 border-ink">
          {(Object.keys(POSITIONS) as PositionId[]).map((id) => (
            <div key={id} className="grid gap-x-8 gap-y-1 border-b border-line py-5 md:grid-cols-[12rem_1fr]">
              <dt className="text-xl font-extrabold">{POSITIONS[id].label}</dt>
              <dd>
                <ul className="flex flex-wrap gap-x-5 gap-y-1">
                  {skillsFor(id).map((s) => (
                    <li key={s}>
                      <b className="tabular-nums">{POSITIONS[id].skills[s]!.want}</b> {SKILLS[s].label.toLowerCase()}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 max-w-2xl text-ink/80">{POSITIONS[id].tip}</p>
              </dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-16 text-3xl">Why there’s no upload</h2>
        <p className="mt-3 max-w-2xl">
          The reel is cut by your own phone or laptop, so a two-hour match opens straight away and we never hold video of you. When you’re
          done, you save the finished file and decide who sees it.
        </p>
        </div>
      </main>
    </>
  )
}
