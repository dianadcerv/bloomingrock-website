import type { Metadata } from "next";
import Link from "next/link";
import { AdminShell } from "@/components/portal/AdminShell";
import { JobIntakeLaunchListClient } from "@/components/portal/JobIntakeLaunchListClient";
import { PageIntro } from "@/components/portal/PortalUi";
import { listWaitlistSignups } from "@/lib/job-intake-waitlist/store";
import { requireSuperAdmin } from "@/lib/portal/auth";

export const metadata: Metadata = { title: "Job Intake launch list" };

export const dynamic = "force-dynamic";

export default async function JobIntakeLaunchListPage() {
  const session = await requireSuperAdmin();
  const signups = await listWaitlistSignups();

  return (
    <AdminShell session={session} current="/admin/job-intake-launch">
      <PageIntro eyebrow="Job Intake App" title="Launch list">
        <p>
          Waitlist signups from{" "}
          <Link href="https://www.bloomingrocksolutions.com/waitlist">/waitlist</Link>
          . Government-fit scores are lead flags only, not compliance checks.
        </p>
        <p>
          <Link href="/admin/job-intake-launch/checklist">Open the 29-step launch checklist</Link>
        </p>
      </PageIntro>
      <JobIntakeLaunchListClient initialSignups={signups} />
    </AdminShell>
  );
}