import { headers } from "next/headers";
import { clientIpFromHeaders } from "@/lib/client-ip";
import {
  consumeFormSubmitLimits,
  FORM_SUBMIT_RATE_LIMIT_ERROR,
} from "@/lib/form-rate-limit";
import { trimFormValue } from "@/lib/form-server";
import {
  mintFormToken,
  sanitizeOneLine,
  validateFormToken,
  verifyTurnstile,
} from "@/lib/look-security";

export type MarketingFormGuardResult =
  | { kind: "honeypot" }
  | { kind: "fail"; formToken: string; error: string }
  | { kind: "ok"; ip: string; formToken: string };

export async function guardMarketingFormSubmit(
  formData: FormData,
  turnstileFailureMessage: string,
): Promise<MarketingFormGuardResult> {
  const submittedToken = trimFormValue(formData.get("form_token"));
  const tokenStillValid = await validateFormToken(submittedToken);
  const nextToken = tokenStillValid ? submittedToken : await mintFormToken();

  if (trimFormValue(formData.get("company_fax"))) {
    return { kind: "honeypot" };
  }

  const ip = clientIpFromHeaders(await headers());

  if (!tokenStillValid) {
    return {
      kind: "fail",
      formToken: nextToken,
      error: "That request expired. Refresh the page and try once more.",
    };
  }

  const turnstileToken = trimFormValue(formData.get("cf-turnstile-response"));
  if (!(await verifyTurnstile(turnstileToken, ip))) {
    return {
      kind: "fail",
      formToken: nextToken,
      error: turnstileFailureMessage,
    };
  }

  const rawEmail = sanitizeOneLine(trimFormValue(formData.get("email")));
  if (!consumeFormSubmitLimits(ip, rawEmail)) {
    return {
      kind: "fail",
      formToken: nextToken,
      error: FORM_SUBMIT_RATE_LIMIT_ERROR,
    };
  }

  return { kind: "ok", ip, formToken: nextToken };
}