# Progress

For whoever picks this up next: read `CLAUDE.md`, then this file, then `docs/DECISIONS.md`.

| Phase | State |
|---|---|
| 0. Starter running and pushed | Done. Netlify is left for the owner, last step of `HUMAN_TODO.md` |
| 1. Harden the maker | Next |
| 2. Clubs and rosters | |
| 3. Roster mode | |
| 4. Families and consent | |
| 5. Approval and public page | |
| 6. Launch | |

## How to check things
- `npm test`: unit tests, and the database rules on an in-memory Postgres
- `npm run build`: type-check and build
- `npm run e2e`: real flows in installed Chrome at 390px and 1280px, plus a check for sideways scrolling at 320px. Screenshots go to `test-results/shots`.

## Fixed along the way
- **Every test failed before starting when the terminal opened in `c:\` instead of `C:\`.** VS Code on Windows does this. `scripts/test.mjs` starts Vitest from the real path.
- **The plays step scrolled sideways at 320px.** The clock moved beside the slider.
- **The first `git push` failed with a 401 although the sign-in was fine.** GitHub refused the 14 MB pack when it was sent in chunks. `git -c http.postBuffer=52428800 push` fixed it.
