import type { Metadata } from "next";
import Link from "next/link";
import { AdminShell } from "@/components/portal/AdminShell";
import { JobIntakeLaunchChecklistClient } from "@/components/portal/JobIntakeLaunchChecklistClient";
import { PageIntro } from "@/components/portal/PortalUi";
import { getLaunchChecklistState } from "@/lib/job-intake-waitlist/checklist-store";
import { requireSuperAdmin } from "@/lib/portal/auth";

export const metadata: Metadata = { title: "Job Intake launch checklist" };

export const dynamic = "force-dynamic";

export default async function JobIntakeLaunchChecklistPage() {
  const session = await requireSuperAdmin();
  const checklist = await getLaunchChecklistState();

  return (
    <AdminShell session={session} current="/admin/job-intake-launch/checklist">
      <PageIntro eyebrow="Job Intake App" title="Pre-launch checklist">
        <p>
          29 steps from the approved waitlist research, grouped by phase. Progress saves
          automatically for your BloomingRock superadmin account.
        </p>
        <p>
          <Link href="/admin/job-intake-launch">Back to the launch list</Link>
        </p>
      </PageIntro>
      <JobIntakeLaunchChecklistClient initialCompletedIds={checklist.completedIds} />
    </AdminShell>
  );
}