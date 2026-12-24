import type { ReactNode } from 'react'
import { TopBar, usePage } from '../components/ui'

const contact = import.meta.env.VITE_CONTACT_EMAIL as string | undefined

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-3 space-y-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">{children}</div>
    </section>
  )
}

/** Keep this true. Anything new that is stored, or sent to another company, has to be added here. */
export function Privacy() {
  usePage('Privacy')
  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-10">
        <div className="max-w-2xl">
          <h1 className="text-4xl">What we store, and what we don’t</h1>
          <dl className="mt-8 border-b border-line">
            {[
              ['Match footage', 'Never leaves your phone or laptop'],
              ['Dates of birth', 'Never asked for'],
              ['Ads and tracking', 'None'],
              ['An athlete’s public page', 'Off until a parent or guardian allows it'],
            ].map(([what, how]) => (
              <div key={what} className="grid gap-x-6 border-t border-line py-3 sm:grid-cols-[14rem_1fr]"><dt>{what}</dt><dd className="font-bold">{how}</dd></div>
            ))}
          </dl>

          <Part title="Making a reel without an account">
            <p>Your browser cuts the reel itself. Neither the videos you add nor the finished reel is sent to us.</p>
            <p>So you can come back to it, your browser remembers the athlete details you typed, the plays you marked, and the names and sizes of your video files. That stays in this browser, on this device. Clearing this site’s data in your browser settings removes it.</p>
          </Part>

          <Part title="Club accounts">
            <p>Clubs and families sign in with Google. Our database, run by Supabase, then holds:</p>
            <ul>
              <li><b>Your account:</b> the name, email address and profile picture Google gives us, and when you signed in.</li>
              <li><b>The club:</b> its name, color and logo, its teams, and who works for it. Anyone who has a logo’s web address can open the logo.</li>
              <li><b>Each athlete:</b> name, jersey number, position, graduation year, height and a contact email. Clubs type these in.</li>
              <li><b>Each reel:</b> its season, its YouTube link, whether the club approved it, and the marked plays. Plays include the names and sizes of the video files, never the videos.</li>
              <li><b>Family connections:</b> which accounts belong to an athlete’s parent, guardian or the athlete.</li>
              <li><b>Permission:</b> who allowed a public page, when, which wording they agreed to, and when they withdrew it.</li>
              <li><b>Invites:</b> who made them, who they’re for, and when they were used or run out. We keep a scrambled copy of the link, not the link.</li>
            </ul>
            <p>Your browser also keeps you signed in, and holds on to an invite you’ve opened until you use it or close the tab.</p>
          </Part>

          <Part title="Who can see an athlete’s details">
            <ul>
              <li>The staff of their club. They can also see a parent or guardian’s email address, to check that the right person joined.</li>
              <li>Accounts the club connected to that athlete: a parent, a guardian, or the athlete.</li>
              <li>Everyone else sees nothing, unless there’s a public page.</li>
            </ul>
          </Part>

          <Part title="Public athlete pages">
            <p>A page goes live only when the club has approved the reel and a parent or guardian has allowed it. The parent or guardian sees every detail that will show before they decide.</p>
            <p>Anyone with the link can open the page. We ask search engines not to list it. Withdrawing permission takes the page down straight away. The video itself is on the family’s or club’s own YouTube account, so only the owner of that account can remove it.</p>
          </Part>

          <Part title="Other companies involved">
            <ul>
              <li><b>Our web host</b> sends you the pages, and sees the same technical details as any website does, such as your IP address.</li>
              <li><b>Supabase</b> runs the database and sign-in, for the club side and public athlete pages only.</li>
              <li><b>Google</b> handles sign-in, for clubs and families only.</li>
              <li><b>YouTube</b> plays the reels on public pages. It isn’t contacted until you press play.</li>
            </ul>
          </Part>

          <Part title="Getting something deleted">
            <p>Ask the club to delete the athlete. That removes their details, marked plays, reel links and permission records from our database straight away. A video on YouTube has to be deleted there.</p>
            {contact
              ? <p>To delete your account or a whole club, or if the club doesn’t answer, email <a className="font-semibold text-zone underline wrap-anywhere" href={`mailto:${contact}`}>{contact}</a>.</p>
              : <p>Deleting an account or a whole club has to be done by whoever runs this site. They haven’t added a contact address yet.</p>}
          </Part>
        </div>
      </main>
    </>
  )
}
