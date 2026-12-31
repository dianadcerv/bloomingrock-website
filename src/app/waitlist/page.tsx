import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WaitlistForm } from "./WaitlistForm";

export const dynamic = "force-dynamic";

const PAGE_TITLE = "Job Intake App waitlist | BloomingRock Solutions";
const PAGE_DESCRIPTION =
  "Early access for owner-estimators at small fab, machine, and maker shops: catch quote requests, files, and missing details before the spreadsheet opens.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/waitlist" },
  openGraph: { title: PAGE_TITLE, description: PAGE_DESCRIPTION },
  twitter: { title: PAGE_TITLE, description: PAGE_DESCRIPTION },
};

export default function WaitlistPage() {
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  return (
    <div className="site">
      <SiteHeader tone="on-stone" />
      <main className="site-main">
        <section className="stone r-section hero hero--compact" aria-label="Job Intake App waitlist">
          <div className="wrap">
            <p className="label">Job Intake App</p>
            <h1>
              Stop losing quote details before your estimator opens the spreadsheet.
            </h1>
            <p className="sub">
              For owner-estimators at small fabrication, machine, and maker shops
              who still quote in Excel. Join the waitlist for early access.
            </p>
          </div>
        </section>

        <section className="moss r-section" id="signup">
          <div className="wrap look-panel">
            <Suspense fallback={<p className="sub">Loading form…</p>}>
              <WaitlistForm turnstileSiteKey={turnstileSiteKey} />
            </Suspense>
          </div>
        </section>

        <section className="stone r-section">
          <div className="wrap">
            <p className="label">What you get</p>
            <h2>One intake home for each job, before pricing starts.</h2>
            <ul className="prose">
              <li>Customer files and your notes in one place</li>
              <li>A missing-details checklist your team can trust</li>
              <li>Sign-off before anything leaves the shop</li>
            </ul>
            <p className="sub">
              Curious how we work with shops today?{" "}
              <Link className="text-link" href="/product">
                See the product overview
              </Link>
              .
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}