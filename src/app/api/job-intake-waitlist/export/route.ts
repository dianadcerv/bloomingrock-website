import { requireSuperAdmin } from "@/lib/portal/auth";
import { waitlistSignupsToCsv } from "@/lib/job-intake-waitlist/csv";
import { listWaitlistSignups } from "@/lib/job-intake-waitlist/store";
import { NextResponse } from "next/server";

export async function GET() {
  await requireSuperAdmin();
  const signups = await listWaitlistSignups();
  const csv = waitlistSignupsToCsv(signups);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="job-intake-waitlist.csv"',
      "Cache-Control": "no-store",
    },
  });
}