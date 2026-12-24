# RosterReel

Turn volleyball match footage into a recruiting reel ordered for your position, with your club's name and colors on it. Your browser makes the video, so the footage is never uploaded.

<p>
  <img src="docs/images/home.png" width="240" alt="Home page: a volleyball court with a circle to tap for each position">
  <img src="docs/images/plays.png" width="240" alt="Marking plays: an animated match above buttons for attack, serve receive, dig, block and serve">
  <img src="docs/images/public-page.png" width="240" alt="A public athlete page in club colors, with a play button">
</p>

Everyone in these pictures is invented.

## What it does
- **For one athlete:** pick a position, mark the best plays, download an MP4. No account needed.
- **For a club:** watch a match once, tapping a jersey number and then a skill, and make every athlete's reel in one go.
- **For families:** nothing about an athlete is public until club staff approve the reel and a parent or guardian allows the page. The database enforces both.

![A club's team page, with the roster and a button to tag a match](docs/images/club.png)

## Run it
You need Node 24.

```
npm install
npm run dev
```

Open the address it prints and choose "Try it with a sample match", or add `/club/demo` to see the club side. Neither needs a database.

## Check it
| Command | What it checks |
|---|---|
| `npm test` | Clip ordering, roster pasting, and the database's access rules on an in-memory Postgres |
| `npm run build` | Types, and the production build |
| `npm run e2e` | Real flows in Chrome at phone and laptop size. Needs Chrome and `ffmpeg` |
| `npm run test:api` | The app's database code against a real Postgres and PostgREST. See `scripts/api-check.mjs` |

## How it's built
React, TypeScript, Vite and Tailwind. [Mediabunny](https://mediabunny.dev) reads and writes video with the browser's own encoder. Supabase handles sign-in and data for clubs.

- [Case study](docs/CASE_STUDY.md): the decisions behind it, with measurements
- [Spec](docs/SPEC.md), [progress](docs/PROGRESS.md) and [decisions](docs/DECISIONS.md)
- [Putting it online](docs/DEPLOY.md)

It hasn't been tested on real phones or against a live Supabase project yet. "RosterReel" is a working name.
