# Progress

For whoever picks this up next: read `CLAUDE.md`, then this file, then `docs/DECISIONS.md`.

| Phase | State |
|---|---|
| 0. Starter running and pushed | Done. Netlify is left for the owner, last step of `HUMAN_TODO.md` |
| 1. Harden the maker | Done in desktop Chrome. Not tested on a real phone |
| 2. Clubs and rosters | Done in the demo, and the Supabase version passes against a local Postgres and PostgREST. Not tested on a real Supabase project |
| 3. Roster mode | Done in the demo, and saving plays passes against a local Postgres and PostgREST. Not tested on a phone |
| 4. Families and consent | Done in the demo, and the Supabase version passes against a local Postgres and PostgREST. Google sign-in has never been run |
| 5. Approval and public page | Done in the demo, and the Supabase version passes against a local Postgres and PostgREST. The YouTube player and the Netlify `noindex` headers have never been run |
| 6. Launch | Done. Speed was measured on a laptop simulating a phone, and the share picture hasn't been tried in a real chat app |

Every phase is built, and the site is live at https://roster-reel.netlify.app without a database. What's left is in `HUMAN_TODO.md`.

## How to check things
- `npm test`: unit tests, and the database rules on an in-memory Postgres
- `npm run build`: type-check and build
- `npm run e2e`: real flows in installed Chrome at 390px and 1280px, plus a check for sideways scrolling at 320px. Screenshots go to `.shots`. The failure tests make their own videos and need `ffmpeg`.

- `npm run test:api`: the app's real Supabase store against a real Postgres 17 and PostgREST. Needs two programs; see the top of `scripts/api-check.mjs`. Without them, `npm test` shows these tests as skipped.
- `npm run pictures`: remake the share picture and the README's pictures after a design change. Build first.
- `npm run types`: rebuild the database types after adding a migration. A test fails if you forget.

## How the club side is put together
- `src/club/store.ts` is the one interface for all club data. `supabaseStore.ts` and `demoStore.ts` are its two versions.
- `src/club/ClubApp.tsx` picks the version from the address and holds the routes. The demo keeps every page under `/club/demo`.
- `src/club/screens` never knows which version it's using.

## Fixed along the way
- **Every test failed before starting when the terminal opened in `c:\` instead of `C:\`.** VS Code on Windows does this. `scripts/test.mjs` starts Vitest from the real path.
- **The plays step scrolled sideways at 320px.** The clock moved beside the slider.
- **The first `git push` failed with a 401 although the sign-in was fine.** GitHub refused the 14 MB pack when it was sent in chunks. `git -c http.postBuffer=52428800 push` fixed it.
- **A half-copied video exported as a frozen picture and reported success.** It now stops and names the play.
- **The local API check first showed one club another club's teams.** The migrations were fine. Tables created in Postgres's single-user mode get system ID numbers, and Postgres skips row security on those. The check now loads migrations over a normal connection and refuses to run if row security isn't active.
- **A club could lock in consent.** Removing a guardian left their consent active with nobody able to withdraw it. `0003_families.sql` ends it.
- **A family could swap the video between staff watching it and approving it.** `approve_reel` in `0004_review.sql` only accepts the link staff watched.
- **Taking a reel down could have brought an older approved one back.** `0004_review.sql` allows one approved reel per athlete.
- **Accepting some invites silently did nothing** and used up the link. They now work, or say why and stay usable.

## Measured
| What | Result | How |
|---|---|---|
| Opening a 4.9 GB, two-hour file | 1.9 s | One run, headless Chrome on a Windows laptop. The file was the sample on repeat, padded to size |
| Exporting 3 plays from it (24 s reel) | 6.4 s | Same run |
| Network requests other than the page's own files, from opening the sample to downloading the reel | 0 | `e2e/maker.spec.ts`, every run |
| Lighthouse on a simulated phone, middle of 3 runs | Home 97, maker with the sample 85, demo club 98. Accessibility 100 on all three | Local production build, headless Chrome |
| Home page download | 189 KB | Same runs |
