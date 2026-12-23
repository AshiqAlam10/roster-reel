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

## Phase 2
- **Addresses.** Real clubs live at `/club/<id>`. The demo adds one step, `/club/demo/<id>`, so every screen works the same way and demo links never lead out of the demo.
- **The demo club is Saltmarsh Demo VBC.** Every name is invented. Its numbers match the blue team in the animated sample match, so visitors can tag a match for real. It resets on reload.
- **Database types come from the migrations through our own small script.** Supabase's generator needs a live project or Docker.
- **DS counts as libero** when pasting a roster, since they're judged on the same skills.
- **A pasted line with extra columns is refused.** That stops anyone pasting birthdays in by accident.
- **The good lines are added and the bad ones stay in the box** to fix.
- **Two athletes on a team can't share a number** when adding, because roster mode tags by number. The database doesn't enforce it, so editing an athlete can still cause a clash.
- **Seasons turn over on August 1.** Directors can type anything they like instead.
- **Logos are shrunk to 512px in the browser** before upload.
- **`pg` is a development dependency**, used only by `npm run test:api`. It never reaches the app.

## Phase 3
- **The play is marked when the number is tapped,** not when the skill is. Finding the skill takes a second, and at 2× that's two seconds of match.
- **Numbers and skills take turns in the same spot.** On a phone, that's the only way the video, numbers and skills all stay in view.
- **Plays save by themselves** about a second after each change. If saving fails, the page says so and offers "Save now".
- **Plays are saved to the athlete's newest reel.** An approved reel is never edited: more tagging starts a new version, so the public page can't change by accident. A new season also starts a new version, carrying the old plays over.
- **Up to 150 plays per athlete.** That fits the database's size limit even with long file names; 250 didn't. A three-minute reel uses about 25. More than that shows a message.
- **Known limit: two coaches tagging the same team at the same moment.** The last save wins for each athlete.
- **Cancelling stops the whole batch.** Reels already made stay saved, and one button makes the rest.
- **If the club logo doesn't load,** the reels are made without it and the page says so.
