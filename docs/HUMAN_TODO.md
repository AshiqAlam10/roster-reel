# Things only you can do

Filled in as the build goes. The order is the order to do them in; the Netlify deploy is last.

## Test on real phones
Nothing in this project has run on a real phone yet. Every check so far used desktop Chrome at phone size.

Video export needs HTTPS or localhost, so opening the dev server over Wi-Fi isn't enough. Use the Netlify link once it's up, or a deploy preview.

Do this on an iPhone in Safari and an Android phone in Chrome:

| Try | It should |
|---|---|
| Open the sample match and make the reel | Finish, play, and save to Photos through the share sheet |
| Add a video from the phone's own camera, filmed sideways | Open within a few seconds and export |
| Add one filmed upright | Say it will have bars at the sides, and export the right way up |
| Add a file over 1 GB | Open, and export a play from near the end |
| Circle the athlete, then export | Put the circle on the athlete, not beside them |
| Cancel halfway | Stop at once and keep your plays |
| Lock the screen halfway, wait a minute, unlock | Carry on, or say the page was left. It must not sit there forever |
| Switch to another app halfway | Same as above |
| Make a full three-minute reel | Finish without the page reloading. If it reloads, the phone ran out of memory: note the model |
| On iPhone, a video shot in High Efficiency (HEVC) and one in HDR | Export with normal colors |

For anything that fails, write down the phone, browser version, the file's size and what you saw, then paste it into the Phase 1 prompt in `BUILD_PLAN.md`.

## Ask a volleyball coach
Have one college or club coach correct the numbers and tips in `src/lib/rubric.ts`. Don't describe the ordering as coach-validated until a named coach has.

## Set up Supabase and Google sign-in
Follow `DEPLOY.md`, part 2. Until then `/club` says it isn't set up, and everything else works.

Then check these, because only a real project can prove them:
1. Sign in with Google. You should land back on the page you started from.
2. Create a club, add a logo, and reload. The logo should still be there. Storage has never been tested against real Supabase.
3. Paste a 12-player roster on your phone.
4. Sign in with a second Google account. It should see no club and no athletes.
5. On the athlete's page, invite a parent. Open the link signed in as the second account, on a second phone. The long code should vanish from the address bar, and still be remembered after Google sends you back.
6. Open the same link from inside WhatsApp or Instagram. Google often refuses to open there. Check that the page's advice makes sense.
7. As the parent, upload a test reel to YouTube as Unlisted and send its link. Use the animated sample, not a real player. As the director, open Review, play it and approve it. The YouTube player has never been tested.
8. Allow the public page as the parent. Open its link on a phone that isn't signed in to anything. The page should load and the reel should play.
9. Withdraw permission on the parent's phone, then reload the page on the other one. It should say the page isn't available.
10. Once it's on Netlify, run `curl -I https://your-site/a/test`. The answer should include `x-robots-tag: noindex, nofollow`.
