import { Field } from '../../components/ui'
import { MAX_NAME } from '../../lib/roster'
import type { AthleteDetails } from '../../lib/roster'
import { POSITIONS } from '../../lib/rubric'
import type { PositionId } from '../../lib/rubric'

/** The form fields for an athlete. The limits match the database's. */
export function AthleteFields({ value, onChange }: { value: AthleteDetails; onChange: (a: AthleteDetails) => void }) {
  const set = (key: keyof AthleteDetails) => (e: { target: { value: string } }) => onChange({ ...value, [key]: e.target.value })
  const now = new Date().getFullYear()
  const years = [...new Set([...Array.from({ length: 10 }, (_, i) => String(now + i)), ...(value.gradYear ? [value.gradYear] : [])])].sort()
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-5">
      <Field label="First name"><input className="field" required maxLength={MAX_NAME} pattern=".*\S.*" title="Add a first name" autoComplete="off" value={value.firstName} onChange={set('firstName')} /></Field>
      <Field label="Last name"><input className="field" required maxLength={MAX_NAME} pattern=".*\S.*" title="Add a last name" autoComplete="off" value={value.lastName} onChange={set('lastName')} /></Field>
      <Field label="Jersey number"><input className="field" inputMode="numeric" maxLength={2} pattern="[0-9]{1,2}" title="A number from 0 to 99" autoComplete="off" value={value.jersey} onChange={set('jersey')} /></Field>
      <Field label="Position">
        <select className="field" value={value.position} onChange={set('position')}>
          {(Object.keys(POSITIONS) as PositionId[]).map((id) => <option key={id} value={id}>{POSITIONS[id].label}</option>)}
        </select>
      </Field>
      <Field label="Graduation year">
        <select className="field" value={value.gradYear} onChange={set('gradYear')}>
          <option value="">Leave out</option>
          {years.map((y) => <option key={y}>{y}</option>)}
        </select>
      </Field>
      <Field label="Height"><input className="field" maxLength={12} placeholder="5′11″" autoComplete="off" value={value.height} onChange={set('height')} /></Field>
      <div className="col-span-2">
        <Field label="Contact email for coaches" hint="Use a parent’s or the club’s address, not the athlete’s own.">
          <input className="field" type="email" maxLength={200} autoComplete="off" value={value.contactEmail} onChange={set('contactEmail')} />
        </Field>
      </div>
    </div>
  )
}

export const trimmed = (a: AthleteDetails): AthleteDetails => ({
  ...a, firstName: a.firstName.trim(), lastName: a.lastName.trim(), jersey: a.jersey.trim(), height: a.height.trim(), contactEmail: a.contactEmail.trim(),
})
