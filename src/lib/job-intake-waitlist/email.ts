import { escapeHtml, resendIdempotencyKey, resendMailer } from "@/lib/form-server";
import type { WaitlistSignup } from "./types";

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

  const { error } = await mailer.resend.emails.send(
    {
      from: mailer.from,
      to: signup.email,
      subject: "You’re on the Job Intake App waitlist",
      html: `
      <div style="font-family:Georgia,serif;color:#2C2A26;line-height:1.5;max-width:560px">
        <p style="font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#3D6B5A;margin:0 0 8px">
          BloomingRock Solutions
        </p>
        <h1 style="font-size:22px;font-weight:500;margin:0 0 16px">
          Thanks for raising your hand
        </h1>
        <p style="margin:0 0 16px">
          Hi${signup.name ? ` ${escapeHtml(signup.name.split(" ")[0] ?? "")}` : ""},
        </p>
        <p style="margin:0 0 16px">
          You’re on the early list for the Job Intake App: one place to catch quote
          requests, files, and missing details before your estimator opens the
          spreadsheet.
        </p>
        <p style="margin:0 0 16px">
          <strong>What happens next:</strong> I’ll reach out as we open the first
          beta slots for shops like yours. Early access goes to owners who are a
          strong fit and who reply when we ask follow-up questions.
        </p>
        <p style="margin:0 0 16px">
          <strong>Your next step:</strong> Star this email or save it. When you
          hear from BloomingRock, reply with one example of how quote requests
          land in your inbox today (even a sentence helps).
        </p>
        <p style="margin:0;font-size:14px;color:#5C574F">
          Diana Cervantes, BloomingRock Solutions
        </p>
      </div>
      `,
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