import { SKILLS, coverage } from '../lib/rubric'
import type { Clip, SkillId } from '../lib/rubric'
import type { Athlete } from './store'

const SHORT: Record<SkillId, string> = { attack: 'Att', set: 'Set', receive: 'Rec', dig: 'Dig', block: 'Blk', serve: 'Srv' }
const ALL = Object.keys(SKILLS) as SkillId[]

/** Who has enough plays of what. Each cell is plays marked out of the target for that athlete's position. */
export function CoverageTable({ athletes, clipsOf }: { athletes: Athlete[]; clipsOf: (id: string) => Clip[] }) {
  return (
    <table className="mt-4 w-full table-fixed border-collapse text-center tabular-nums">
      <caption className="mb-3 text-left text-[15px]">
        Plays marked, out of the target for each position. <span className="bg-zone px-1.5 font-bold text-white">Filled</span> means enough.
      </caption>
      <thead>
        <tr className="border-b-2 border-ink">
          <th scope="col" className="w-[27%] py-2 text-left sm:w-[34%]">Athlete</th>
          {ALL.map((s) => (
            <th key={s} scope="col" className="px-0.5 py-2 text-[15px]">
              <span className="sm:hidden" aria-hidden>{SHORT[s]}</span>
              <span className="sr-only sm:not-sr-only">{SKILLS[s].label}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {athletes.map((a) => {
          const clips = clipsOf(a.id)
          const wants = coverage(clips, a.position)
          return (
            <tr key={a.id} className="border-b border-line">
              <th scope="row" className="py-2 pr-1 text-left leading-tight">
                <span className="block text-lg font-extrabold">{a.jersey || '–'}</span>
                <span className="block truncate text-[15px] font-medium">{a.firstName}<span className="hidden sm:inline"> {a.lastName}</span></span>
              </th>
              {ALL.map((s) => {
                const goal = wants.find((w) => w.skill === s)
                const have = clips.filter((c) => c.skill === s).length
                if (!goal) return <td key={s} className="text-ink/70">{have || <span aria-label="Not needed">·</span>}</td>
                const enough = have >= goal.want
                return (
                  <td key={s} className="p-0.5">
                    <span className={`block py-2 text-[15px] ${enough ? 'bg-zone font-bold text-white' : have ? 'bg-white font-bold' : 'bg-white'}`}>
                      {have}<span className="sr-only"> of </span><span aria-hidden>/</span>{goal.want}
                    </span>
                  </td>
                )
              })}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
