# RosterReel

Turns volleyball match footage into position-specific, club-branded recruiting reels. Phone-first web app, built to run on free tiers.

Read `docs/SPEC.md` before designing anything and work through `docs/BUILD_PLAN.md` one phase at a time.

## Commands
- `npm run dev`: local server. `--host` is on, so a phone on the same Wi-Fi can open it, but video export needs HTTPS or localhost. Test export on phones with a Netlify deploy preview.
- `npm test`: rubric tests, plus database rules run on an in-memory Postgres
- `npm run build`: type-check and build

Run both `npm test` and `npm run build` before saying a task is done.

## Rules that must not be broken
1. **Raw match footage never leaves the browser.** No upload to Supabase, Netlify or anywhere else. The free tiers and the privacy promise both depend on this.
2. **Athletes are mostly minors.** Never collect date of birth. A public page needs staff approval AND active guardian consent, enforced in SQL, not just in the UI. Public athlete pages are always `noindex`. Demo and marketing material uses the animated sample, never real players.
3. **Don't call it AI.** Clips are chosen by the person tagging and ordered by `src/lib/rubric.ts`. Don't say "coach-validated" until a named coach has reviewed those weights.
4. **`/make` works signed out and with Supabase down.** Never import the Supabase client into the maker's signed-out path.
5. No paid service or card-required trial without asking first.
6. Every new table gets RLS, explicit grants, and a test in `tests/access.test.ts` that tries to break it. Change the database with a new migration, never by editing an applied one.
7. Never put a Supabase secret or service_role key in the app. Only the publishable key goes in `VITE_` variables.

## Where things are
- `src/lib/rubric.ts`: positions, skills, clip ordering. The product's core logic; keep it pure and tested.
- `src/lib/render.ts`: MP4 creation in the browser with Mediabunny (WebCodecs). Loaded lazily: when someone adds their own video, to check it can be exported, and on the last step.
- `src/lib/project.ts`: profile and tags in localStorage, sample match
- `src/screens`, `src/components`: UI
- `supabase/migrations`: schema, access rules, RPC functions

## Look and voice
- An indoor court: teal free zone, orange court, white lines, ball yellow only for the next thing to press. Tokens are in `src/index.css`. Square corners like court lines; circles are only for players.
- One typeface, Archivo: expanded and heavy for headings, normal for everything else.
- Design at 390px wide first. Touch targets are at least 48px. No sideways scrolling at 320px.
- Plain, sentence-case copy. Buttons say what happens. Errors say how to fix it.

## Gotchas already hit
- React effects must not return `window.scrollTo(...)`: newer Chrome returns a promise there and React crashes. Use braces.
- Exports are silent on purpose. It avoids gym noise, music licensing, and uneven AAC encoding support across browsers.
