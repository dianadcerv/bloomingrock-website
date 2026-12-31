import type { WaitlistSignup } from "./types";

function escapeCsv(value: string): string {
  let cell = value;
  if (/^[=+\-@\t\r]/.test(cell)) {
    cell = `'${cell}`;
  }
  if (/[",\n\r]/.test(cell)) {
    return `"${cell.replaceAll('"', '""')}"`;
  }
  return cell;
}

export function waitlistSignupsToCsv(signups: WaitlistSignup[]): string {
  const headers = [
    "email",
    "name",
    "shopName",
    "shopType",
    "shopSize",
    "govWork",
    "samRegistered",
    "govFit",
    "govFitReason",
    "status",
    "notes",
    "invitedAt",
    "referrer",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "createdAt",
    "updatedAt",
  ];

  const rows = signups.map((s) =>
    [
      s.email,
      s.name,
      s.shopName,
      s.shopType,
      s.shopSize,
      s.govWork,
      s.samRegistered ?? "",
      s.govFit,
      s.govFitReason,
      s.status,
      s.notes,
      s.invitedAt ?? "",
      s.referrer ?? "",
      s.utm.source ?? "",
      s.utm.medium ?? "",
      s.utm.campaign ?? "",
      s.utm.term ?? "",
      s.utm.content ?? "",
      s.createdAt,
      s.updatedAt,
    ]
      .map((cell) => escapeCsv(String(cell)))
      .join(","),
  );

  return [headers.join(","), ...rows].join("\n");
}