# Put it online for free

## Part 1: The site (no database)
1. In this folder: `git init && git add -A && git commit -m "Starter"`. Create an empty GitHub repository and push to it.
2. In Netlify, choose to add a new project from GitHub and pick the repository. `netlify.toml` already holds the build settings.
3. Open the link on your phone and export the sample reel.

Work on branches after this. Each pull request gets its own free preview link. Each merge to `main` uses 15 of your 300 monthly credits.

## Part 2: Supabase (from Phase 2)
1. Create a free project. You can have two active, so pause an old one if you need the slot. Don't reuse a project that another app depends on: the first migration removes API access to every table in its `public` schema.
2. In the SQL editor, run every file in `supabase/migrations` in number order, starting with `0001_init.sql`. Run each once.
3. Turn on Google under the authentication providers. It asks for a client ID and secret from Google Cloud, which is free. Use Google rather than email links: Supabase's built-in email is meant for testing and is tightly rate limited.
4. In the authentication URL settings, set the site URL to your Netlify address and add these redirect URLs, stars included: `https://<your-site>.netlify.app/**` and `http://localhost:5173/**`. Sign-in returns people to the page they started from, so the plain address isn’t enough.
5. Copy `.env.example` to `.env.local` and fill in the project URL and **publishable** key. Add the same two to Netlify's environment variables, then deploy again, because they're read when the site is built. Never use the secret key here.
6. Run Supabase's security advisor and fix anything it flags.

A free project pauses after a week without activity. Resume it from the dashboard. The maker keeps working either way.
