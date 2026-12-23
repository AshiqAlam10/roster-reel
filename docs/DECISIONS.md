# Decisions

Choices made where the spec was silent. Newest phase last.

## Phase 0
- **`sample-reel.mp4` stays in the repo.** It is part of the starter and shows the animated sample, not real people.
- **`.gitignore` covers every `.env*` file** except `.env.example`, not only the two it listed.
- **Browser tests use installed Chrome.** Playwright's own Chromium has no H.264, so it can't export a reel.
- **Browser tests are a separate command (`npm run e2e`).** They take longer and need Chrome.

## Phase 1
- **Videos are checked as soon as they're added.** Playing a video and re-encoding it are separate abilities, and finding out after tagging a two-hour match would be awful. The cost is loading the video library (about 143 KB compressed) at the footage step. The sample still loads it only on the last step.
- **An export carries on when the page is hidden.** Laptops handle it fine. If it then fails, the message says the hidden page was the cause.
- **30 seconds with no new frame counts as stuck.** Time spent hidden doesn't count.
- **A play whose picture can't be read stops the export** and names the play. The starter filled the gap with a frozen frame and called it finished.
- **Upright video gets plain bars at the sides.** Cropping could cut the athlete out.
- **The finished file is built in memory.** A three-minute reel is about 55 MB. If phones run out, the next step is writing to the browser's private file storage.
