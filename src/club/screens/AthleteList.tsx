import { Link } from 'react-router'
import { Jersey } from '../../components/ui'
import { POSITIONS } from '../../lib/rubric'
import type { Athlete } from '../store'

export function AthleteList({ athletes, color, base }: { athletes: Athlete[]; color: string; base: string }) {
  return (
    <ul className="mt-3 border-b border-line">
      {athletes.map((a) => (
        <li key={a.id} className="border-t border-line">
          <Link to={`${base}/athlete/${a.id}`} className="flex min-h-16 items-center gap-4 py-2">
            <Jersey number={a.jersey} color={color} />
            <span className="min-w-0">
              <b className="block truncate">{a.firstName} {a.lastName}</b>
              <span className="text-[15px]">{POSITIONS[a.position].label}{a.gradYear && `, class of ${a.gradYear}`}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
