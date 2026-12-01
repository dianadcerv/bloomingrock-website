"use server";

import { headers } from "next/headers";
import { CONTACT_EMAIL } from "@/lib/contact";
import {
  escapeHtml,
  intakeDeliveryNotConfigured,
  resendIdempotencyKey,
  resendMailer,
  trimFormValue,
} from "@/lib/form-server";
import { buildPaidLookInboundPayload } from "@/lib/intake/paid-look-payload";
import { submitInboundIntake } from "@/lib/intake-inbound";
import { clientIpFromHeaders } from "@/lib/client-ip";
import {
  consumeFormSubmitLimits,
  consumePaidLookUploadLimit,
  FORM_SUBMIT_RATE_LIMIT_ERROR,
  UPLOAD_RATE_LIMIT_ERROR,
} from "@/lib/form-rate-limit";
import {
  mintFormToken,
  sanitizeOneLine,
  validateFormToken,
  verifyTurnstile,
} from "@/lib/look-security";
import { genericFormErrorMessage, logServerError } from "@/lib/server-log";
import { buildPaidLookFallbackUploadsHtml } from "@/lib/paid-look-fallback-email";
import {
  buildPaidLookDetails,
  parsePaidLookIntake,
  type PaidLookAnswers,
} from "@/lib/paid-look-intake";
import {
  uploadPaidLookFiles,
  validatePaidLookUploads,
  verifyPaidLookUploadContents,
} from "@/lib/paid-look-intake-upload";

export type PaidLookIntakeFormState = {
  ok: boolean;
  error?: string;
  formToken?: string;
};

function checkbox(formData: FormData, name: string) {
  return formData.get(name) === "on";
}

function list(formData: FormData, name: string) {
  return formData
    .getAll(name)
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter(Boolean);
}

function files(formData: FormData, name: string) {
  return formData
    .getAll(name)
    .filter((value): value is File => value instanceof File && value.size > 0);
}

async function sendPaidLookEmailNotification({
  answers,
  attachments,
}: {
  answers: PaidLookAnswers;
  attachments: { url: string; name: string }[];
}): Promise<boolean> {
  const mailer = resendMailer();
  if (!mailer) return false;

  const uploadBlock = buildPaidLookFallbackUploadsHtml(
    attachments.length,
    attachments.map((file) => file.name),
    answers.itar,
  );

  const body = buildPaidLookDetails(answers);

  const { error } = await mailer.resend.emails.send(
    {
      from: mailer.from,
      to: CONTACT_EMAIL,
      replyTo: answers.email,
      subject: `Paid Look intake: ${answers.shopName}`,
      html: `
      <div style="font-family:Georgia,serif;color:#2C2A26;line-height:1.5">
        <p style="font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#3D6B5A;margin:0 0 8px">
          Paid Look intake
        </p>
        <pre style="margin:0;white-space:pre-wrap;font-family:Georgia,serif">${escapeHtml(body)}</pre>
        ${uploadBlock}
      </div>
    `,
    },
    {
      idempotencyKey: resendIdempotencyKey(
        "paid-look-intake",
        `${answers.email}|${answers.shopName}|${body.slice(0, 200)}`,
      ),
    },
  );

  return !error;
}

export async function submitPaidLookIntake(
  _prev: PaidLookIntakeFormState,
  formData: FormData,
): Promise<PaidLookIntakeFormState> {
  try {
    return await submitPaidLookIntakeInner(formData);
  } catch (error) {
    logServerError("paid-look-intake", error);
    return {
      ok: false,
      formToken: await mintFormToken(),
      error: genericFormErrorMessage,
    };
  }
}

async function submitPaidLookIntakeInner(formData: FormData): Promise<PaidLookIntakeFormState> {
  const submittedToken = trimFormValue(formData.get("form_token"));
  const tokenStillValid = await validateFormToken(submittedToken);
  const nextToken = tokenStillValid ? submittedToken : await mintFormToken();

  if (trimFormValue(formData.get("company_fax"))) {
    return { ok: true };
  }

  const ip = clientIpFromHeaders(await headers());

  if (!tokenStillValid) {
    return {
      ok: false,
      formToken: nextToken,
      error: "That request expired. Refresh the page and try once more.",
    };
  }

  const turnstileToken = trimFormValue(formData.get("cf-turnstile-response"));
  if (!(await verifyTurnstile(turnstileToken, ip))) {
    return {
      ok: false,
      formToken: nextToken,
      error: "Please confirm you’re human and try again.",
    };
  }

  const rawEmail = sanitizeOneLine(trimFormValue(formData.get("email")));
  if (!consumeFormSubmitLimits(ip, rawEmail)) {
    return {
      ok: false,
      formToken: nextToken,
      error: FORM_SUBMIT_RATE_LIMIT_ERROR,
    };
  }

  const uploadList = files(formData, "uploads");
  if (uploadList.length > 0 && !consumePaidLookUploadLimit(ip)) {
    return {
      ok: false,
      formToken: nextToken,
      error: UPLOAD_RATE_LIMIT_ERROR,
    };
  }

  const parsed = parsePaidLookIntake({
    shopName: trimFormValue(formData.get("shop_name")),
    nameAndRole: trimFormValue(formData.get("name_and_role")),
    email: trimFormValue(formData.get("email")),
    phone: trimFormValue(formData.get("phone")),
    website: trimFormValue(formData.get("website")),
    whatYouMake: trimFormValue(formData.get("what_you_make")),
    teamAndQuotes: trimFormValue(formData.get("team_and_quotes")),
    quotesPerWeek: trimFormValue(formData.get("quotes_per_week")),
    quoteSources: list(formData, "quote_sources"),
    quoteSourcesOther: trimFormValue(formData.get("quote_sources_other")),
    comesWith: list(formData, "comes_with"),
    missingUnclear: trimFormValue(formData.get("missing_unclear")),
    requestToQuote: trimFormValue(formData.get("request_to_quote")),
    buildQuotes: trimFormValue(formData.get("build_quotes")),
    buildQuotesErpName: trimFormValue(formData.get("build_quotes_erp_name")),
    buildQuotesOther: trimFormValue(formData.get("build_quotes_other")),
    keepRequests: list(formData, "keep_requests"),
    emailProvider: trimFormValue(formData.get("email_provider")),
    emailProviderOther: trimFormValue(formData.get("email_provider_other")),
    aiTools: list(formData, "ai_tools"),
    aiToolsOther: trimFormValue(formData.get("ai_tools_other")),
    itar: trimFormValue(formData.get("itar")),
    viewOnlyAccount: trimFormValue(formData.get("view_only_account")),
    loopIn: trimFormValue(formData.get("loop_in")),
    stuckLongest: trimFormValue(formData.get("stuck_longest")),
    lostJobSlowQuote: trimFormValue(formData.get("lost_job_slow_quote")),
    trustNewTools: trimFormValue(formData.get("trust_new_tools")),
    magicWand: trimFormValue(formData.get("magic_wand")),
    ackFilesHandling: checkbox(formData, "ack_files_handling"),
    ackNda: checkbox(formData, "ack_nda"),
    walkthroughTimes: trimFormValue(formData.get("walkthrough_times")),
  });

  if (!parsed.ok) {
    return { ok: false, formToken: nextToken, error: parsed.error };
  }

  const uploadValidation = validatePaidLookUploads(uploadList);
  if (!uploadValidation.ok) {
    return { ok: false, formToken: nextToken, error: uploadValidation.error };
  }

  const uploadContents = await verifyPaidLookUploadContents(uploadList);
  if (!uploadContents.ok) {
    return { ok: false, formToken: nextToken, error: uploadContents.error };
  }

  let attachments: Awaited<ReturnType<typeof uploadPaidLookFiles>> = [];
  if (uploadList.length > 0) {
    try {
      attachments = await uploadPaidLookFiles(uploadList);
    } catch (error) {
      logServerError("paid-look-upload", error);
      return {
        ok: false,
        formToken: nextToken,
        error:
          "The uploads did not go through. Try again without files, or email me directly.",
      };
    }
  }

  const { answers, contactName } = parsed;

  const portalOk = await submitInboundIntake(
    buildPaidLookInboundPayload(answers, contactName, attachments),
  );

  let emailOk = false;
  if (!portalOk) {
    emailOk = await sendPaidLookEmailNotification({
      answers,
      attachments,
    });
  }

  if (portalOk || emailOk) {
    return { ok: true };
  }

  if (intakeDeliveryNotConfigured()) {
    return {
      ok: false,
      formToken: nextToken,
      error:
        "The form isn’t connected yet. Email me directly and I’ll send next steps.",
    };
  }

  return {
    ok: false,
    formToken: nextToken,
    error:
      "Something went sideways sending that. Try once more, or email me directly.",
  };
}
