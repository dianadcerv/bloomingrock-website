import { clientIpFromHeaders } from "@/lib/client-ip";
import { submitJobIntakeWaitlist } from "@/lib/job-intake-waitlist/submit";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const headerList = await headers();
  const ip = clientIpFromHeaders(headerList);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const record =
    body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : {};
  const turnstileToken =
    typeof record.turnstileToken === "string" ? record.turnstileToken : "";

  const result = await submitJobIntakeWaitlist(record, {
    turnstileToken,
    ip,
  });

  if (!result.ok) {
    const status =
      result.error === "Please complete the verification check." ? 403 : 400;
    return NextResponse.json(result, { status });
  }

  return NextResponse.json({
    ok: true,
    duplicate: result.duplicate,
    id: result.signup.id,
  });
}