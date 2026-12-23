# Spec

## The problem
Club directors get asked for recruiting-video help all season. Match footage exists, but turning it into a reel happens one athlete at a time, usually by a parent, late at night.

## What we're building
Two connected products:

| | Reel maker (`/make`) | Club workspace (`/club`) |
|---|---|---|
| Who | One athlete or parent | Directors and coaches |
| Account | None | Google sign-in |
| Job | One reel, from their own footage | Tag a match once, get a reel for every athlete |
| Why it exists | Gets shared; brings clubs in | The part a club would pay for |
| Status | **Working in this starter** | Database ready, screens to build |

## How it stays free
The browser does the video work. A two-hour match is read from the phone's own storage, frame by frame, and the finished MP4 is written back to the phone. Servers only ever hold text and logos.

| Service | Free limit (checked 23 Dec 2026) | How we stay under it |
|---|---|---|
| Supabase storage | 1 GB, 50 MB per file | Logos only. Finished reels go on the family's own YouTube as unlisted |
| Supabase database | 500 MB | Text rows and tag lists |
| Supabase projects | 2 active; paused after 1 week idle | The maker doesn't use Supabase, so the demo stays up even when paused |
| Netlify | 300 credits a month, hard stop | See below |

Netlify charges 15 credits per production deploy, 20 per GB sent, and 2 per 10,000 requests. Deploy previews are free. So work on branches, check the preview, and merge to `main` about five times a month. That leaves about 225 credits. Estimating 1 MB and 10 requests per visitor, that covers roughly 10,000 visitors a month.

If it takes off, the site stops at the credit limit until next month or an upgrade. The build is plain static files, so it can move to any static host quickly.

**Netlify or Vercel?** Netlify. Vercel's free plan is limited to personal, non-commercial use, so the first paying club would force a move or an upgrade.

## Cut from the original idea, and why
- **Uploading footage in bulk.** One match can be bigger than the whole free storage allowance.
- **AI picking the clips.** Reliable play detection needs a trained model and paid GPUs. Tapping while you watch at 2× works now, and it produces the labelled data a model would need later.
- **Payments.** Add them when a club asks to pay.
- **Other sports.** `rubric.ts` is the only sport-specific file, so this stays cheap to add later.

## Club workspace: main flow
1. The director signs in, creates a club, and adds a logo and color.
2. Adds a team, then athletes by pasting a list: `number, first, last, position, grad year`.
3. Opens a match file and tags it in **roster mode**: tap the jersey number, then the skill. One pass covers everyone.
4. Gets a table of athletes by skill showing who is short of clips.
5. Presses "Make all reels". The laptop renders them one after another and saves the files.
6. Sends each family an invite link.
7. The guardian signs in and gives consent. The family uploads the reel to YouTube as unlisted and pastes the link.
8. Staff approve it. The athlete's page goes live at `/a/<share_id>`.
9. Next season, add new clips to the saved plan instead of starting again.

## Who can do what
Enforced in `supabase/migrations/0001_init.sql` and tested in `tests/access.test.ts`.

| | Director | Coach | Guardian | Athlete | Visitor |
|---|---|---|---|---|---|
| Edit club, invite staff | Yes | No | No | No | No |
| Manage roster and reels, invite families | Yes | Yes | No | No | No |
| See an athlete | Own club | Own club | Own child | Self | No |
| Add or edit a draft reel | Yes | Yes | Yes | Yes | No |
| Approve a reel | Yes | Yes | No | No | No |
| Give or withdraw consent | No | No | **Yes** | No | No |
| See the public page | Only when approved and consented | same | same | same | same |

Known limit: an invite link proves someone had the link, not that they are the parent. That's fine for a demo. Before real clubs use it, have a lawyer who knows US youth-privacy rules review consent, and add a privacy policy, terms and a deletion process.

## Claims to check before publishing them
The market numbers came from IdeaBrowser and haven't been verified. In particular:
- "6 more D1 roster spots per team": the rule change may be about scholarship limits rather than extra roster places. Check the NCAA source.
- "Hudl made auto-highlights free": check what is included, because that is the closest free alternative.
- "333K+ club players", quotes from parents and coaches, and all revenue figures.

## Is it working?
Reels finished ÷ makers started. Sample tries that become real reels. Clubs that tag a second match.
