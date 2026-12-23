# Build plan

One phase per Claude Code session. Paste the prompt, check the "Done when" list yourself, commit, then move on.

## Phase 0: Put the starter online
Follow `docs/DEPLOY.md`, part 1. No Supabase needed.

**Done when:** the Netlify link opens on your phone, and the sample match exports a reel there.

## Phase 1: Prove it on real phones
> Read CLAUDE.md and docs/SPEC.md. I tested the maker on [phone and browser] with [what footage]. Here is what happened: [paste]. Fix the problems, starting with anything that stops an export. Add a plain message for every failure you find. Don't add features.

Test an iPhone in Safari with a clip from its own camera, an Android phone in Chrome, and one file over 1 GB. The starter was tested only in desktop Chrome at phone size, so expect to find something here.

Also ask one volleyball coach to correct the numbers in `src/lib/rubric.ts`.

**Done when:** both phones export a reel from their own footage.

## Phase 2: Clubs and rosters
Set up Supabase first: `docs/DEPLOY.md`, part 2.
> Read CLAUDE.md and docs/SPEC.md. Build the club workspace foundation. Install @supabase/supabase-js, generate types from the migrations, and add Google sign-in. Build /club: create a club (create_club RPC), edit its name, color and logo, add teams, and add athletes one at a time or by pasting "number, first, last, position, grad year" lines with a preview that flags bad rows. Load all of this lazily so /make still works with no Supabase variables set. Plan first and show me the plan.

**Done when:** you can paste a 12-player roster on your phone, and a second Google account can't see it.

## Phase 3: Roster mode (the part that makes this a club product)
> Read CLAUDE.md and docs/SPEC.md. Add roster mode: from a team, open a local match file and tag plays by tapping a jersey number and then a skill, with undo. Reuse TagStep and rubric.ts instead of copying them. Save tags to reels.clip_plan along with the file name and size, so they reconnect when the same file is opened again. Show a table of athletes by skill with who is short of clips. Then add "Make all reels", which renders one athlete at a time with progress, can be cancelled, carries on if one fails, and downloads each file. Plan first and show me the plan.

**Done when:** one pass through a match gives you reels for three different athletes.

## Phase 4: Families and consent
> Read CLAUDE.md and docs/SPEC.md. Add invites and consent. Staff create a guardian or athlete link (invite_family RPC) and share it with the phone's share sheet. /join/<token> signs the person in and accepts it. Remove the token from the address bar straight after. Families see only their athlete, can paste an unlisted YouTube link, and send it for review. Guardians get a clear consent screen that lists exactly what becomes public, and can withdraw it in one tap. Add staff invites for directors. Extend tests/access.test.ts for anything new.

**Done when:** withdrawing consent on one phone makes the public page disappear on another.

## Phase 5: Approval and the public page
> Read CLAUDE.md and docs/SPEC.md. Add the staff review queue and the public athlete page at /a/<share_id>, using only the get_public_profile RPC. Show the club's branding, the facts a coach needs, the YouTube video (youtube-nocookie, loaded on tap) and an email button. Make it noindex, with a plain "This page isn't available" state that doesn't say why. Let staff rotate share_id to kill an old link.

**Done when:** a signed-out phone sees the page only when it is both approved and consented.

## Phase 6: Launch
> Read CLAUDE.md. Get this ready to launch: a social preview image from the court design, a for-clubs section on the home page, a privacy page that says exactly what we store, an error screen, a 404 page, and an accessibility and performance pass on a mid-range phone. Then write a case study in docs/CASE_STUDY.md covering the free-tier constraint, in-browser rendering, and the consent model. Use only results we have measured.

**Getting it seen:** post a 20-second screen recording of a phone turning a match into a reel, with no upload. Developers care about the in-browser video; volleyball parents care about the finished reel. Post one version for each.

## Later, only if people use it
Payments. Suggested clips that skip dead time between rallies. Vertical exports for Instagram. A second sport.
