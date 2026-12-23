# Progress

For whoever picks this up next: read `CLAUDE.md`, then this file, then `docs/DECISIONS.md`.

| Phase | State |
|---|---|
| 0. Starter running and pushed | Done. Netlify is left for the owner, last step of `HUMAN_TODO.md` |
| 1. Harden the maker | Done in desktop Chrome. Not tested on a real phone |
| 2. Clubs and rosters | Next |
| 3. Roster mode | |
| 4. Families and consent | |
| 5. Approval and public page | |
| 6. Launch | |

## How to check things
- `npm test`: unit tests, and the database rules on an in-memory Postgres
- `npm run build`: type-check and build
- `npm run e2e`: real flows in installed Chrome at 390px and 1280px, plus a check for sideways scrolling at 320px. Screenshots go to `.shots`. The failure tests make their own videos and need `ffmpeg`.

## Fixed along the way
- **Every test failed before starting when the terminal opened in `c:\` instead of `C:\`.** VS Code on Windows does this. `scripts/test.mjs` starts Vitest from the real path.
- **The plays step scrolled sideways at 320px.** The clock moved beside the slider.
- **The first `git push` failed with a 401 although the sign-in was fine.** GitHub refused the 14 MB pack when it was sent in chunks. `git -c http.postBuffer=52428800 push` fixed it.
- **A half-copied video exported as a frozen picture and reported success.** It now stops and names the play.

## Measured
| What | Result | How |
|---|---|---|
| Opening a 4.9 GB, two-hour file | 1.9 s | One run, headless Chrome on a Windows laptop. The file was the sample on repeat, padded to size |
| Exporting 3 plays from it (24 s reel) | 6.4 s | Same run |
| Network requests other than the page's own files, from opening the sample to downloading the reel | 0 | `e2e/maker.spec.ts`, every run |
