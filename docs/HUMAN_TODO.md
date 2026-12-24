# Things only you can do

In the order to do them. The Netlify deploy is last.

You don't need steps 1 to 6 to put the reel maker and the demo club online. If that's all you want for now, go straight to step 7 and skip the parts about Supabase.

## 1. Check the name
"RosterReel" is a working name. Look for an existing trademark and a free domain before you share it widely.

## 2. Ask a volleyball coach
Have one college or club coach correct the numbers and tips in `src/lib/rubric.ts`. Don't describe the ordering as coach-validated until a named coach has.

## 3. Check any numbers before you publish them
`SPEC.md` lists market claims that nobody has verified. None of them are used on the site. Check the source before using one in a post or a pitch.

## 4. Before real clubs use it
- Have a lawyer who knows US youth-privacy rules review the consent page, `/privacy`, and how invites work. Ask whether you also need terms of use.
- Choose an email address for deletion requests, and set it as `VITE_CONTACT_EMAIL` in step 7. Everyone can see it, so don't use a personal one. Until it's set, the privacy page says there's no contact address yet.
- Decide how you'll answer those requests. A club can delete an athlete in the app. Deleting an account or a whole club has to be done in the Supabase dashboard.

## 5. Get a Supabase project
It has to be a project that nothing else uses. **Don't run these migrations in a project that already has an app in it:** the first one removes API access to every table in its `public` schema, which would break the other app.

A free account can have two active projects, and paused ones don't count. Then follow `DEPLOY.md`, part 2, steps 1 and 2. Run all four files in `supabase/migrations`, in order, once each.

## 6. Set up Google sign-in
Follow `DEPLOY.md`, part 2, step 3. Leave the site address until step 7, when you'll have one.

## 7. Deploy to Netlify, then test it
**Done so far:** the reel maker and demo club are live at https://roster-reel.netlify.app, without a database.

1. Connect GitHub so every push updates the site: run `netlify init` in a terminal in this folder, and approve access. Until then, `netlify deploy --prod` updates it from this computer. Each live update costs 15 of the 300 free monthly credits.
2. If you did steps 5 and 6, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as environment variables. Add `VITE_CONTACT_EMAIL` too if you have one. Never add a secret or service_role key. Then deploy again, because these are read when the site is built.
3. Put your Netlify address into Supabase, as in `DEPLOY.md`, part 2, step 4.
4. Paste the site's address into a chat app. The preview should show the court picture.

### Test on real phones
Nothing in this project has run on a real phone yet. Every check so far used desktop Chrome at phone size. Use an iPhone in Safari and an Android phone in Chrome:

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

### Test the club side
Only a real Supabase project can prove these:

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
