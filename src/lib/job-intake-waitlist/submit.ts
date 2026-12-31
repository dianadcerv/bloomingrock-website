import {
  consumeFormSubmitLimits,
  FORM_SUBMIT_RATE_LIMIT_ERROR,
} from "@/lib/form-rate-limit";
import { verifyTurnstile } from "@/lib/look-security";
import { sendWaitlistConfirmationEmail } from "./email";
import { syncWaitlistSignupToHubSpot } from "./hubspot";
import { parseWaitlistBody } from "./parse";
import { upsertWaitlistSignup } from "./store";
import type { WaitlistSubmitResult } from "./types";

export async function submitJobIntakeWaitlist(
  body: unknown,
  options?: {
    turnstileToken?: string;
    skipTurnstile?: boolean;
    ip?: string;
    skipSideEffects?: boolean;
  },
): Promise<WaitlistSubmitResult> {
  const ip = options?.ip?.trim() || "test";

  if (!options?.skipTurnstile) {
    const turnstileToken = options?.turnstileToken?.trim() ?? "";
    if (!(await verifyTurnstile(turnstileToken, ip))) {
      return { ok: false, error: "Please complete the verification check." };
    }
  }

  const parsed = parseWaitlistBody(body);
  if (!parsed.ok) return parsed;

  if (!consumeFormSubmitLimits(ip, parsed.email)) {
    return { ok: false, error: FORM_SUBMIT_RATE_LIMIT_ERROR };
  }

  const { signup, duplicate } = await upsertWaitlistSignup(parsed);

  if (!options?.skipSideEffects) {
    await Promise.all([
      sendWaitlistConfirmationEmail(signup),
      syncWaitlistSignupToHubSpot(signup),
    ]);
  }

  return { ok: true, signup, duplicate };
}