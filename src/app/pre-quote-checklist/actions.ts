"use server";

import { headers } from "next/headers";
import { buildChecklistPlainText } from "./checklist-content";
import { CONTACT_EMAIL } from "@/lib/contact";
import {
  escapeHtml,
  intakeDeliveryNotConfigured,
  resendIdempotencyKey,
  resendMailer,
  trimFormValue,
} from "@/lib/form-server";
import { SITE_URL } from "@/lib/site";
import { submitInboundIntake } from "@/lib/intake-inbound";
import { clientIpFromHeaders } from "@/lib/client-ip";
import {
  consumeFormSubmitLimits,
  FORM_SUBMIT_RATE_LIMIT_ERROR,
} from "@/lib/form-rate-limit";
import {
  isValidEmail,
  mintFormToken,
  sanitizeOneLine,
  validateFormToken,
  verifyTurnstile,
} from "@/lib/look-security";
import { genericFormErrorMessage, logServerError } from "@/lib/server-log";

export type ChecklistFormState = {
  ok: boolean;
  error?: string;
  formToken?: string;
  /** True when Resend delivered the visitor email (attachment + link). */
  visitorEmailSent?: boolean;
};

const CHECKLIST_DETAILS = "Pre-quote checklist download";
const CHECKLIST_PRINT_URL = `${SITE_URL}/pre-quote-checklist/print`;
const CHECKLIST_ATTACHMENT_NAME = "bloomingrock-pre-quote-checklist.txt";

async function sendChecklistVisitorEmail({
  name,
  email,
}: {
  name: string;
  email: string;
}): Promise<boolean> {
  const mailer = resendMailer();
  if (!mailer) return false;

  const firstName = escapeHtml(name.split(/\s+/)[0] || name);
  const printUrl = escapeHtml(CHECKLIST_PRINT_URL);

  const { error } = await mailer.resend.emails.send(
    {
      from: mailer.from,
      to: email,
      replyTo: CONTACT_EMAIL,
      subject: "Your pre-quote checklist",
      html: `
      <div style="font-family:Georgia,serif;color:#2C2A26;line-height:1.6;max-width:32em">
        <p style="margin:0 0 16px">Hi ${firstName},</p>
        <p style="margin:0 0 16px">
          Here's the pre-quote checklist you asked for. I've attached a copy you can save,
          and you can
          <a href="${printUrl}" style="color:#243a2f">open the printable version</a>
          anytime if you'd rather print or save a PDF from your browser.
        </p>
        <p style="margin:0 0 16px">
          If something's missing for your shop, just reply and tell me.
        </p>
        <p style="margin:0">~Diana</p>
      </div>
    `,
      attachments: [
        {
          filename: CHECKLIST_ATTACHMENT_NAME,
          content: Buffer.from(buildChecklistPlainText(), "utf8"),
        },
      ],
    },
    {
      idempotencyKey: resendIdempotencyKey(
        "checklist-visitor",
        email.toLowerCase(),
      ),
    },
  );

  return !error;
}

async function sendChecklistEmailNotification({
  name,
  email,
  business,
}: {
  name: string;
  email: string;
  business: string;
}): Promise<boolean> {
  const mailer = resendMailer();
  if (!mailer) return false;

  const businessLine = business
    ? `<p style="margin:0 0 8px"><strong>Business:</strong> ${escapeHtml(business)}</p>`
    : "";

  const { error } = await mailer.resend.emails.send(
    {
      from: mailer.from,
      to: CONTACT_EMAIL,
      replyTo: email,
      subject: `Pre-quote checklist: ${name}`,
      html: `
      <div style="font-family:Georgia,serif;color:#2C2A26;line-height:1.5">
        <p style="font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#3D6B5A;margin:0 0 8px">
          Pre-quote checklist download
        </p>
        <p style="margin:0 0 8px"><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p style="margin:0 0 8px"><strong>Email:</strong> ${escapeHtml(email)}</p>
        ${businessLine}
        <p style="margin:0">${escapeHtml(CHECKLIST_DETAILS)}</p>
      </div>
    `,
    },
    {
      idempotencyKey: resendIdempotencyKey(
        "checklist-request",
        `${email}|${name}|${business}`,
      ),
    },
  );

  return !error;
}

export async function submitChecklistRequest(
  _prev: ChecklistFormState,
  formData: FormData,
): Promise<ChecklistFormState> {
  try {
    return await submitChecklistRequestInner(formData);
  } catch (error) {
    logServerError("pre-quote-checklist", error);
    return {
      ok: false,
      formToken: await mintFormToken(),
      error: genericFormErrorMessage,
    };
  }
}

async function submitChecklistRequestInner(formData: FormData): Promise<ChecklistFormState> {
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
      error:
        "Please check the box to show you're not a bot, then try again.",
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

  const name = sanitizeOneLine(trimFormValue(formData.get("name")));
  const email = sanitizeOneLine(trimFormValue(formData.get("email")));
  const business = sanitizeOneLine(trimFormValue(formData.get("business")));

  if (name.length < 2 || name.length > 80) {
    return { ok: false, formToken: nextToken, error: "Please add your name." };
  }
  if (!isValidEmail(email)) {
    return {
      ok: false,
      formToken: nextToken,
      error: "Please add a work email I can reply to.",
    };
  }
  if (business.length > 120) {
    return {
      ok: false,
      formToken: nextToken,
      error: "Please keep the business name short.",
    };
  }

  const emailKey = email.toLowerCase();

  const portalOk = await submitInboundIntake({
    name,
    email,
    business: business || name,
    details: CHECKLIST_DETAILS,
    source: "website-checklist",
  });

  let ownerEmailOk = false;
  if (!portalOk) {
    ownerEmailOk = await sendChecklistEmailNotification({ name, email, business });
  }

  const leadCaptured = portalOk || ownerEmailOk;

  if (leadCaptured) {
    const visitorEmailSent = await sendChecklistVisitorEmail({ name, email });
    if (!visitorEmailSent) {
      console.error("[pre-quote-checklist] Visitor checklist email failed", {
        email: emailKey,
      });
    }
    return { ok: true, visitorEmailSent };
  }

  if (intakeDeliveryNotConfigured()) {
    return {
      ok: false,
      formToken: nextToken,
      error:
        "The form isn’t connected yet. Email me directly and I’ll send the checklist.",
    };
  }

  return {
    ok: false,
    formToken: nextToken,
    error:
      "Something went sideways sending that. Try once more, or email me directly.",
  };
}
