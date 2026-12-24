# RosterReel: recruiting reels made in the browser

Volleyball athletes send college coaches a short video of their best plays. The match footage usually exists. Someone still has to find the plays, cut them and put them in an order that suits the athlete's position, one athlete at a time.

RosterReel does that on a phone or laptop. It has to run on free hosting plans, and most of the people in it are under 18. Those two facts shaped nearly every decision.

## Free plans meant no uploads
A two-hour match is several gigabytes. Storing and processing files like that costs money from the first user, so the footage never leaves the device. The browser reads the original file, cuts the marked plays and writes an MP4 with its built-in encoder. The server only sends the page.

That's also the strongest privacy promise available: we can't leak video we never had.

| Measured | Result |
|---|---|
| Opening a 4.9 GB, two-hour file | 1.9 s |
| Making a 24-second reel of 3 plays from it | 6.4 s |
| Requests to anywhere but the site itself, from opening the sample to downloading the reel | 0 |

*The first two come from one run in desktop Chrome on a Windows laptop. The file was an animated sample on repeat, padded to size. The last is checked by an automated test.*

**The cost of this choice** is that we depend on each device's encoder and memory. So most of the work went into failures: files the browser can't decode, a half-copied video, an encoder that stops answering, a page hidden mid-export. Each has a message that says what to do next. One early version exported a half-copied video as a frozen picture and reported success. It now stops and names the play.

## One pass for a whole team
Making twelve reels by watching a match twelve times isn't realistic. In roster mode, staff watch once, tap a jersey number, then tap the skill. A table shows who is still missing which skills, and one button makes every reel.

Finding the right skill takes a second, and at double speed that's two seconds of match. So the play is marked when the number is tapped.

Reels are ordered by a plain table of weights for each position. It isn't machine learning, and no coach has reviewed the weights yet.

## Consent lives in the database
An athlete's page is public only while two things are both true: club staff approved the reel, and a parent or guardian allows the page. A visitor can call just one database function, and it returns nothing unless both hold. A bug in the interface can't get around that.

Testing it by trying to break it found real problems:

- **Consent nobody could withdraw.** Removing a guardian from an athlete left their permission active. Removing them now ends it.
- **A video swapped after review.** A family could change the link between staff watching the reel and approving it. Staff now approve the exact link they watched.
- **An old reel coming back.** Taking down the approved reel could have put an earlier one live. Each athlete can now have only one approved reel.

When a page isn't available, it never says why. A wrong link and a withdrawn permission look the same.

## A demo that needs no account
All club data goes through one interface with two versions: Supabase, and an invented club held in memory. The demo uses the same screens as the real thing, so a visitor can tag a match, approve a reel and withdraw consent without signing up. It's also how every club screen gets tested.

## Speed and accessibility
Lighthouse, simulating a mid-range phone on a slow connection, on a local production build. Middle of three runs:

| Page | Performance | Accessibility | Main content visible |
|---|---|---|---|
| Home | 97 | 100 | 0.8 s |
| Maker, with the sample match open | 85 | 100 | 2.0 s |
| Demo club | 98 | 100 | 2.4 s |

The home page is 189 KB in total. The video library is another 142 KB, and loads only when it's needed. The main screens are also checked by automated tests for accessibility problems, 48-pixel touch targets, and sideways scrolling at 320 pixels wide.

## What isn't proven yet
- It hasn't run on a real phone. That's the biggest open question, because phones have less memory and different encoders.
- The database code passes its tests against a real Postgres and PostgREST on a laptop, but not against a live Supabase project. Google sign-in hasn't been run.
- An invite link proves that someone had the link, not that they're the parent. A lawyer should review consent before real clubs use it.
- Nobody has used it yet, so there are no usage results to report.
