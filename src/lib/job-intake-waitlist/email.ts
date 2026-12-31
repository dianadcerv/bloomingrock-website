import { CONTACT_EMAIL } from "@/lib/contact";
import { escapeHtml, resendIdempotencyKey, resendMailer } from "@/lib/form-server";
import type { WaitlistSignup } from "./types";

export const WAITLIST_CONFIRMATION_SUBJECT =
  "You're on the Job Intake App waitlist";

const WAITLIST_WEBSITE_URL = "https://bloomingrocksolutions.com";
const WAITLIST_WEBSITE_LABEL = "bloomingrocksolutions.com";

export function waitlistConfirmationReplyToAddress(): string {
  return CONTACT_EMAIL;
}

function firstName(signup: WaitlistSignup): string {
  return signup.name.trim().split(/\s+/)[0] ?? "";
}

export function buildWaitlistConfirmationEmail(signup: WaitlistSignup): {
  subject: string;
  html: string;
  text: string;
} {
  const greetingName = firstName(signup);
  const hi = greetingName
    ? `Hi ${escapeHtml(greetingName)},`
    : "Hi,";
  const hiPlain = greetingName ? `Hi ${greetingName},` : "Hi,";

  const html = `
      <div style="font-family:Georgia,serif;color:#2C2A26;line-height:1.5;max-width:560px">
        <p style="font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#3D6B5A;margin:0 0 8px">
          BloomingRock Solutions
        </p>
        <h1 style="font-size:22px;font-weight:500;margin:0 0 16px">
          Thanks for raising your hand
        </h1>
        <p style="margin:0 0 16px">
          ${hi}
        </p>
        <p style="margin:0 0 16px">
          You&apos;re on the early list for the Job Intake App: one place to catch quote
          requests, files, and missing details before your estimator opens the
          spreadsheet.
        </p>
        <p style="margin:0 0 16px">
          <strong>What happens next:</strong> I&apos;ll reach out as we open the first
          beta slots for shops like yours. Early access goes to owners who are a
          strong fit and who reply when we ask follow-up questions.
        </p>
        <p style="margin:0 0 16px">
          <strong>Your next step:</strong> Reply to this email now with one example of
          how quote requests land in your inbox today (even a sentence helps).
        </p>
        <div style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e0ddd6">
          <p style="margin:0 0 4px;font-size:15px;color:#2C2A26">
            Diana Diaco Cervantes, Founder
          </p>
          <p style="margin:0 0 8px;font-size:14px;color:#5C574F">
            BloomingRock Solutions LLC
          </p>
          <p style="margin:0;font-size:14px">
            <a href="${WAITLIST_WEBSITE_URL}" style="color:#3D6B5A;text-decoration:underline">${WAITLIST_WEBSITE_LABEL}</a>
          </p>
        </div>
      </div>
      `;

  const text = `${hiPlain}

You're on the early list for the Job Intake App: one place to catch quote requests, files, and missing details before your estimator opens the spreadsheet.

What happens next: I'll reach out as we open the first beta slots for shops like yours. Early access goes to owners who are a strong fit and who reply when we ask follow-up questions.

Your next step: Reply to this email now with one example of how quote requests land in your inbox today (even a sentence helps).

Diana Diaco Cervantes, Founder
BloomingRock Solutions LLC
${WAITLIST_WEBSITE_LABEL}
${WAITLIST_WEBSITE_URL}
`;

  return {
    subject: WAITLIST_CONFIRMATION_SUBJECT,
    html,
    text,
  };
}

export async function sendWaitlistConfirmationEmail(
  signup: WaitlistSignup,
): Promise<boolean> {
  const mailer = resendMailer();
  if (!mailer) {
    console.info(
      "[job-intake-waitlist] RESEND_API_KEY not set; skipping confirmation email",
    );
    return false;
  }

  const { subject, html, text } = buildWaitlistConfirmationEmail(signup);

  const { error } = await mailer.resend.emails.send(
    {
      from: mailer.from,
      to: signup.email,
      replyTo: CONTACT_EMAIL,
      subject,
      html,
      text,
    },
    {
      idempotencyKey: resendIdempotencyKey(
        "job-intake-waitlist",
        `${signup.id}:${signup.updatedAt}`,
      ),
    },
  );

  if (error) {
    console.error("[job-intake-waitlist] confirmation email failed", error.message);
    return false;
  }

  return true;
}