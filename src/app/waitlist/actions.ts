"use server";

import { clientIpFromHeaders } from "@/lib/client-ip";
import { submitJobIntakeWaitlist } from "@/lib/job-intake-waitlist/submit";
import { trimFormValue } from "@/lib/form-server";
import { genericFormErrorMessage } from "@/lib/server-log";
import { headers } from "next/headers";

export type WaitlistFormState = {
  ok: boolean;
  error?: string;
  duplicate?: boolean;
};

function parseUtmFromForm(formData: FormData) {
  const utm: Record<string, string> = {};
  for (const key of ["source", "medium", "campaign", "term", "content"] as const) {
    const value = trimFormValue(formData.get(`utm_${key}`));
    if (value) utm[key] = value;
  }
  return utm;
}

export async function submitWaitlistForm(
  _prev: WaitlistFormState,
  formData: FormData,
): Promise<WaitlistFormState> {
  const headerList = await headers();
  const ip = clientIpFromHeaders(headerList);

  const body = {
    email: trimFormValue(formData.get("email")),
    name: trimFormValue(formData.get("name")),
    shopName: trimFormValue(formData.get("shopName")),
    shopType: trimFormValue(formData.get("shopType")),
    shopSize: trimFormValue(formData.get("shopSize")),
    govWork: trimFormValue(formData.get("govWork")),
    samRegistered: trimFormValue(formData.get("samRegistered")) || undefined,
    referrer: trimFormValue(formData.get("referrer")),
    utm: parseUtmFromForm(formData),
    turnstileToken: trimFormValue(formData.get("cf-turnstile-response")),
  };

  const result = await submitJobIntakeWaitlist(body, {
    turnstileToken: body.turnstileToken,
    ip,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  return { ok: true, duplicate: result.duplicate };
}

export async function submitWaitlistFormSafe(
  prev: WaitlistFormState,
  formData: FormData,
): Promise<WaitlistFormState> {
  try {
    return await submitWaitlistForm(prev, formData);
  } catch {
    return { ok: false, error: genericFormErrorMessage };
  }
}