import type { Metadata } from "next";
import Link from "next/link";
import { Accordion } from "@/components/Accordion";
import { CtaSection } from "@/components/CtaSection";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { LOOK_PATH } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Capabilities | BloomingRock Solutions",
  description:
    "Where BloomingRock helps small business owners reclaim time: customer follow-up, scheduling, admin, and workflows that actually get used.",
  alternates: { canonical: "/capabilities" },
};

const CREDLY_ASIS_URL =
  "https://www.credly.com/badges/c06e0b61-f404-4d6f-88cb-b84a3cb9303d/public_url";

const outcomes = [
  {
    title: "Customer follow-up",
    body: "Missed replies, slow quotes, and leads that go quiet. We set up follow-up that happens without you chasing every thread.",
  },
  {
    title: "Scheduling and coordination",
    body: "Back-and-forth to book meetings, jobs, or appointments. We tighten the path from request to confirmed time.",
  },
  {
    title: "Admin and inbox load",
    body: "Repetitive sorting, drafting, filing, and status updates. We automate the boring loops so your week opens up.",
  },
  {
    title: "Simple reporting and summaries",
    body: "Notes, updates, and recaps that take too long to write. We build light workflows that turn activity into clear summaries.",
  },
  {
    title: "Team handoff that sticks",
    body: "A tool only helps if someone can run it. Every engagement ends with a walkthrough so the workflow lives with you, not with us.",
  },
] as const;

const coreCompetencies = [
  {
    title: "The Look.",
    body: "A working session on one problem in the shop. You leave with a ranked list of fixes, written in plain language.",
  },
  {
    title: "Quick Win.",
    body: "Hands-on setup of one workflow, tested in a normal week inside the tools your team already uses.",
  },
  {
    title: "Pre-quote intake.",
    body: "Emails, PDF specs, drawings, RFQs, and notes pulled into one complete request an estimator can price from.",
  },
  {
    title: "Everyday admin.",
    body: "Customer follow-up, scheduling, inbox load, and simple reporting and summaries.",
  },
  {
    title: "Handoff that sticks.",
    body: "A 30-minute walkthrough of what it does, who owns it day to day, where it lives, and when to ask for help.",
  },
] as const;

const differentiators = [
  {
    title: "One focused project.",
    body: "You get one fix that works, not a platform you have to learn. It goes live in your real week, and everything else waits.",
  },
  {
    title: "Your tools first.",
    body: "I set up the quick win inside the tools your week already runs on. New apps only come up if nothing you have can handle the job.",
  },
  {
    title: "A person stays in the loop.",
    body: "Someone on your team reviews it before anything moves. Nothing goes out on its own.",
  },
  {
    title: "Built for small shops.",
    body: "I focus on small shops here in Chicago, not big enterprises.",
  },
  {
    title: "Your team owns it.",
    body: "I hand it off so your team can run it. The workflow lives with you, not with me.",
  },
  {
    title: "Your data stays private.",
    body: (
      <>
        Your drawings and customer data are handled with care and never dropped into random free
        tools.{" "}
        <strong>
          BloomingRock is a US-based business, uses a US-based tech stack, and has strict data
          privacy policies.
        </strong>
      </>
    ),
  },
] as const;

const founderExperience = [
  {
    title: "Injection molding, specialty vehicles, and fluid handling.",
    body: "Manufacturers quoted complex, custom products from spreadsheets and many versions of the same file. They moved onto one standard quoting system, so teams priced from a shared set of rules.",
    attribution: "Tacton, 2021–2025",
  },
  {
    title: "Manufacturers getting quoting software live.",
    body: "New clients needed a live system their team could run, and established clients needed existing tools to cover more of how they sold. Teams went live with training, and existing tools were extended to match the work.",
    attribution: "Configure One, 2020–2021",
  },
  {
    title: "NAASE.",
    body: "President of the North American Association of Sales Engineers (NAASE), supporting both aspiring sales engineers and experienced ones who want to grow their careers and mentor others.",
  },
  {
    title: "Background.",
    body: (
      <>
        18 years in SaaS implementation, customer success, and enterprise sales engineering. ASIS
        International member,{" "}
        <a
          className="text-link"
          href={CREDLY_ASIS_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          verifiable on Credly
        </a>
        .
      </>
    ),
  },
  {
    title: "BloomingRock.",
    body: "Formal past performance for the firm will be added as work is completed.",
  },
] as const;

export default function CapabilitiesPage() {
  return (
    <div className="site">
      <SiteHeader current="capabilities" />
      <main className="site-main">
        <section className="moss r-section hero" aria-label="Capabilities">
          <div className="wrap">
            <p className="label">Capabilities</p>
            <h1>Capabilities built around your real week.</h1>
            <p className="sub">
              We help owners reclaim time in the places work already piles up, then set up one
              workflow so it actually gets used.
            </p>
            <Link className="btn" href={LOOK_PATH}>
              Book a free 15-minute look
            </Link>
          </div>
        </section>

        <section className="stone r-section" id="where-we-help">
          <div className="wrap">
            <p className="label">Where we help</p>
            <h2>Owner outcomes, not a tool catalog.</h2>
            <p className="sub">
              If one of these sounds like your week, that&apos;s usually where we start. We pick the
              highest-leverage quick win from discovery, not every shiny AI app on the market.
            </p>
            <div className="cols">
              {outcomes.map((item) => (
                <div key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="moss r-section" id="how-it-works">
          <div className="wrap">
            <p className="label">How an engagement works</p>
            <h2>Audit, Quick Win, Handoff. One focused package.</h2>
            <Accordion
              items={[
                {
                  num: "01",
                  title: "Discovery",
                  body: "A short call to hear where your week gets repetitive or eaten up.",
                  defaultOpen: true,
                },
                {
                  num: "02",
                  title: "Scope",
                  body: "A clear scoping document with plan, timeline, and investment.",
                },
                {
                  num: "03",
                  title: "Build",
                  body: "Audit the workflow, choose one quick win, and set it up carefully.",
                },
                {
                  num: "04",
                  title: "Handoff",
                  body: "Walk through it together so your team can run it without us.",
                },
              ]}
            />
          </div>
        </section>

        <section className="stone r-section" id="scope">
          <div className="wrap">
            <p className="label">Scope</p>
            <h2>Clarity up front keeps the engagement useful and finishable.</h2>
            <div className="two">
              <div>
                <h3>Included</h3>
                <ul>
                  <li>Workflow audit with 1–3 written improvement opportunities</li>
                  <li>Hands-on setup of one selected AI workflow, tested and working</li>
                  <li>30-minute handoff so you and your team can run it</li>
                  <li>Tools chosen to fit how you already operate</li>
                </ul>
              </div>
              <div>
                <h3>Not included (unless scoped later)</h3>
                <ul>
                  <li>Ongoing retainer or unlimited support</li>
                  <li>Additional workflows beyond the one quick win</li>
                  <li>Broad staff training beyond the handoff session</li>
                  <li>Custom software builds or full system replacements</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="moss r-section" id="core-competencies">
          <div className="wrap">
            <p className="label">Core competencies</p>
            <h2>This is the work behind the one-pager.</h2>
            <div className="cols">
              {coreCompetencies.map((item) => (
                <div key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="stone r-section" id="how-were-different">
          <div className="wrap">
            <p className="label">How BloomingRock is different</p>
            <h2>One fix that works in your real week.</h2>
            <div className="cols">
              {differentiators.map((item) => (
                <div key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="moss r-section" id="founder-experience">
          <div className="wrap">
            <p className="label">Founder experience</p>
            <p className="sub">
              <strong>How I work:</strong> audit how you work, pick the one high-value fix, ship it,
              hand it off.
            </p>
            <div className="cols cols--stacked">
              {founderExperience.map((item) => (
                <div key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  {"attribution" in item && item.attribution ? (
                    <p className="meta">{item.attribution}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="stone r-section" id="company-data">
          <div className="wrap">
            <p className="label">Company and procurement data</p>
            <h2>Details for buyers and contracting officers.</h2>
            <dl className="proc-data">
              <div>
                <dt>Legal name</dt>
                <dd>BloomingRock Solutions LLC</dd>
              </div>
              <div>
                <dt>Entity</dt>
                <dd>Illinois LLC</dd>
              </div>
              <div>
                <dt>Ownership</dt>
                <dd>Woman-owned</dd>
              </div>
              <div>
                <dt>Founded</dt>
                <dd>2026</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>Chicago, IL</dd>
              </div>
              <div>
                <dt>NAICS (federal)</dt>
                <dd>
                  <ul>
                    <li>
                      <strong>541611</strong> — Administrative Management and General Management
                      Consulting Services (Primary)
                    </li>
                    <li>
                      <strong>541512</strong> — Computer Systems Design Services
                    </li>
                    <li>
                      <strong>541618</strong> — Other Management Consulting Services
                    </li>
                  </ul>
                </dd>
              </div>
              <div>
                <dt>NIGP (state, local, and schools)</dt>
                <dd>
                  <ul>
                    <li>
                      <strong>918-75</strong> — Management Consulting (Primary)
                    </li>
                    <li>
                      <strong>918-06</strong> — Administrative Consulting
                    </li>
                    <li>
                      <strong>918-29</strong> — Computer Software Consulting
                    </li>
                  </ul>
                </dd>
              </div>
              <div>
                <dt>Payment</dt>
                <dd>We accept Government Purchase Cards (GPC).</dd>
              </div>
              <div>
                <dt>Contact</dt>
                <dd>
                  Diana Diaco Cervantes, Founder and CEO ·{" "}
                  <a className="text-link" href="mailto:diana@bloomingrocksolutions.com">
                    diana@bloomingrocksolutions.com
                  </a>{" "}
                  · 312-450-0314 ·{" "}
                  <a
                    className="text-link"
                    href="https://www.bloomingrocksolutions.com"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    bloomingrocksolutions.com
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="moss r-section" id="download-one-pager" aria-label="Download capability statement">
          <div className="wrap">
            <p className="label">Download</p>
            <h2>Take the one-pager with you.</h2>
            <p className="sub">
              Same story as this page, formatted for procurement folders and quick shares.
            </p>
            <a
              className="btn"
              href="/BloomingRock_Capability_Statement.pdf"
              download="BloomingRock_Capability_Statement.pdf"
            >
              Download the one-page capability statement (PDF)
            </a>
          </div>
        </section>

        <CtaSection
          title="Not sure which outcome fits? Start with a free look."
          buttonLabel="Book a free 15-minute look"
        >
          <p className="sub">
            Fifteen minutes. Tell me what a typical week looks like. I&apos;ll tell you whether
            there&apos;s a quick fix worth doing.
          </p>
        </CtaSection>
      </main>
      <SiteFooter />
    </div>
  );
}