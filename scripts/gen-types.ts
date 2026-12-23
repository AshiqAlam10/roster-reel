// Writes src/club/database.types.ts from the migrations, in the shape supabase-js expects.
// Supabase's own generator needs a live project or Docker. Run: npm run types
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { openDatabase } from '../tests/database.ts'

export const FILE = 'src/club/database.types.ts'

const BASIC: Record<string, string> = {
  uuid: 'string', text: 'string', timestamptz: 'string', bytea: 'string', int4: 'number', int8: 'number', bool: 'boolean', jsonb: 'Json', json: 'Json', void: 'undefined',
}

export async function generate(): Promise<string> {
  const db = await openDatabase()
  const rows = async <T>(sql: string) => (await db.query<T>(sql)).rows
  const enums = await rows<{ name: string; values: string[] }>(`
    select t.typname as name, array_agg(e.enumlabel::text order by e.enumsortorder) as values
    from pg_type t join pg_enum e on e.enumtypid = t.oid where t.typnamespace = 'public'::regnamespace group by 1 order by 1`)
  const isEnum = new Set(enums.map((e) => e.name))
  const type = (name: string): string => {
    if (isEnum.has(name)) return `Database['public']['Enums']['${name}']`
    if (!BASIC[name]) throw new Error(`Add the Postgres type "${name}" to scripts/gen-types.ts`)
    return BASIC[name]
  }

  const columns = await rows<{ table: string; column: string; type: string; nullable: boolean; optional: boolean }>(`
    select c.relname as table, a.attname as column, t.typname as type, not a.attnotnull as nullable, a.atthasdef or not a.attnotnull as optional
    from pg_class c join pg_attribute a on a.attrelid = c.oid join pg_type t on t.oid = a.atttypid
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and a.attnum > 0 and not a.attisdropped order by 1, a.attnum`)
  const links = await rows<{ name: string; table: string; cols: string[]; other: string; theirs: string[]; single: boolean }>(`
    select k.conname as name, c.relname as table, r.relname as other,
      (select array_agg(a.attname::text order by x.n) from unnest(k.conkey) with ordinality x(num, n) join pg_attribute a on a.attrelid = c.oid and a.attnum = x.num) as cols,
      (select array_agg(a.attname::text order by x.n) from unnest(k.confkey) with ordinality x(num, n) join pg_attribute a on a.attrelid = r.oid and a.attnum = x.num) as theirs,
      exists (select 1 from pg_constraint u where u.conrelid = c.oid and u.contype in ('p', 'u') and u.conkey = k.conkey) as single
    from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_class r on r.oid = k.confrelid
    where k.contype = 'f' and c.relnamespace = 'public'::regnamespace and r.relnamespace = 'public'::regnamespace order by 1`)
  const functions = await rows<{ name: string; args: string[] | null; types: string[]; returns: string; many: boolean; outs: string[] | null; out_types: string[] | null }>(`
    select p.proname as name, p.proretset as many, t.typname as returns,
      (select array_agg(p.proargnames[i]) from generate_series(1, p.pronargs) i) as args,
      (select array_agg(y.typname::text order by x.n) from unnest(p.proargtypes) with ordinality x(o, n) join pg_type y on y.oid = x.o) as types,
      (select array_agg(p.proargnames[x.n]) from unnest(p.proargmodes) with ordinality x(m, n) where x.m = 't') as outs,
      (select array_agg(y.typname::text order by x.n) from unnest(p.proallargtypes) with ordinality x(o, n) join pg_type y on y.oid = x.o where p.proargmodes[x.n] = 't') as out_types
    from pg_proc p join pg_type t on t.oid = p.prorettype
    where p.pronamespace = 'public'::regnamespace and t.typname <> 'trigger' order by 1`)

  const out: string[] = [
    '// Made by `npm run types` from supabase/migrations. Don’t edit it by hand.',
    'export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]',
    '',
    'export interface Database {',
    '  public: {',
    '    Tables: {',
  ]
  for (const table of [...new Set(columns.map((c) => c.table))]) {
    const mine = columns.filter((c) => c.table === table)
    const shape = (label: string, optional: (c: (typeof mine)[0]) => boolean) =>
      `        ${label}: { ${mine.map((c) => `${c.column}${optional(c) ? '?' : ''}: ${type(c.type)}${c.nullable ? ' | null' : ''}`).join('; ')} }`
    const quote = (s: string[]) => `[${s.map((x) => `'${x}'`).join(', ')}]`
    out.push(
      `      ${table}: {`,
      shape('Row', () => false),
      shape('Insert', (c) => c.optional),
      shape('Update', () => true),
      '        Relationships: [',
      ...links.filter((l) => l.table === table).map((l) =>
        `          { foreignKeyName: '${l.name}'; columns: ${quote(l.cols)}; isOneToOne: ${l.single}; referencedRelation: '${l.other}'; referencedColumns: ${quote(l.theirs)} },`),
      '        ]',
      '      }',
    )
  }
  out.push('    }', '    Views: { [_ in never]: never }', '    Functions: {')
  for (const f of functions) {
    const args = f.args?.length ? `{ ${f.args.map((a, i) => `${a}: ${type(f.types[i])}`).join('; ')} }` : 'never'
    const one = f.outs ? `{ ${f.outs.map((o, i) => `${o}: ${type(f.out_types![i])}`).join('; ')} }` : type(f.returns)
    out.push(`      ${f.name}: { Args: ${args}; Returns: ${one}${f.many ? '[]' : ''} }`)
  }
  out.push('    }', '    Enums: {')
  for (const e of enums) out.push(`      ${e.name}: ${e.values.map((v) => `'${v}'`).join(' | ')}`)
  out.push('    }', '    CompositeTypes: { [_ in never]: never }', '  }', '}', '')
  await db.close()
  return out.join('\n')
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(FILE, await generate())
