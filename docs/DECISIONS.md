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

## Phase 4
- **Removing a guardian always ends consent,** even if another guardian is still connected. The other one can allow it again in one tap. The safe direction is off.
- **The consent page shows the athlete's real details,** not just field names, so a parent sees exactly what a stranger would. A test compares the list with what the public function returns.
- **Each consent stores the wording's version.** Change `CONSENT_VERSION` in `src/lib/consent.ts` whenever the wording changes.
- **Withdrawing has no "are you sure".** It should be as easy as possible, and it can be undone.
- **Staff can see a guardian's email, never an athlete's.** They need it to spot a link opened by the wrong person.
- **An athlete's account can't become its own guardian.** The link stays usable for the right person.
- **A coach who is also a parent** can be both if they accept the guardian link before joining the staff. The other way round is refused, because staff mustn't be able to consent for a family. A club can remove the parent from staff, let them accept, and invite them back.
- **Families have one button, "Send for review".** There is no separate saved draft. A reel that has a link but is back in draft was sent back by the club, and the page says so.
- **In the demo the visitor plays both sides:** the director on club pages and a parent on family pages, with a link to switch.
- **The invite secret moves out of the address straight away,** before sign-in starts, so Google never sees it. It stays in that tab's session storage until it's used.

## Phase 5
- **Staff approve the exact link they watched.** If the family changes it in the meantime, approval fails and asks staff to look again.
- **One approved reel per athlete.** Approving a newer one retires the older one. While the newer one waits, the older one stays up.
- **Limit: we can't see changes made on YouTube.** YouTube doesn't let people replace the video behind a link, but a family can trim it, change its title or delete it after approval.
- **Approve works without playing the reel first,** but it only turns yellow once the reel has been played.
- **An unavailable page never says why.** A wrong link, a withdrawn permission and a reel that was taken down all look the same.
- **Any staff member can replace a public link.** The old one stops working at once. Families can't, but they can withdraw permission, which does more.
- **YouTube loads only after a tap on Play,** from its no-cookie address. Until then YouTube isn't contacted, so there's no preview picture.
- **The demo never opens YouTube.** Every demo page plays one animated reel made with this app (427 KB), and says so.
- **Public pages are kept out of search twice:** a `noindex` tag in the page, and a header from Netlify for anything that doesn't run JavaScript.

## Phase 6
- **The privacy page describes what the code does today.** Anything new that is stored, or sent to another company, has to be added to `src/screens/Privacy.tsx`.
- **The contact address for deletion is a setting,** `VITE_CONTACT_EMAIL`, so no personal address sits in a public repository. Without it, the page admits there isn't one yet.
- **The home page shows "Sign in to your club" only when a database is connected.** Otherwise it offers just the demo.
- **`robots.txt` blocks nothing.** Blocking the athlete pages would stop search engines from seeing their `noindex` tag.
- **Wrong addresses show a "no page here" screen, but the server still answers 200.** One-page apps on static hosting work that way. The screen carries a `noindex` tag.
- **The share picture's full address comes from Netlify's `URL` at build time.** On another host, set `SITE_URL`.
- **Shared athlete links show the general RosterReel picture,** never the athlete's name.
- **The maker's speed score of about 85 was left alone.** Most of the delay is time the browser doesn't attribute to any script while it opens the sample video.

## Going live
- **The site is at https://roster-reel.netlify.app,** on Netlify's free plan, without a database.
- **We make room for Netlify's badge instead of hiding it.** Free teams as new as this one can't turn it off without paying. It covered the maker's "Build reel" button. `e2e/badge.spec.ts` puts a stand-in there to make sure nothing ends up under it.
