# Decisions

Choices made where the spec was silent. Newest phase last.

## Phase 0
- **`sample-reel.mp4` stays in the repo.** It is part of the starter and shows the animated sample, not real people.
- **`.gitignore` covers every `.env*` file** except `.env.example`, not only the two it listed.
- **Browser tests use installed Chrome.** Playwright's own Chromium has no H.264, so it can't export a reel.
- **Browser tests are a separate command (`npm run e2e`).** They take longer and need Chrome.
