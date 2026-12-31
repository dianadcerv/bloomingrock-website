import type { WaitlistSignup } from "./types";

function hubspotToken(): string | null {
  return process.env.HUBSPOT_ACCESS_TOKEN?.trim() || null;
}

function buildNoteBody(signup: WaitlistSignup): string {
  const lines = [
    "Job Intake App waitlist signup",
    `Shop type: ${signup.shopType}`,
    `Shop size: ${signup.shopSize}`,
    `Government or defense work: ${signup.govWork}`,
  ];
  if (signup.samRegistered) {
    lines.push(`SAM.gov registered: ${signup.samRegistered}`);
  }
  lines.push(
    `Government-fit (lead flag): ${signup.govFit}. ${signup.govFitReason}`,
  );
  lines.push(`Waitlist status: ${signup.status}`);
  const utmParts = Object.entries(signup.utm)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${v}`);
  if (utmParts.length) lines.push(`UTM: ${utmParts.join(", ")}`);
  if (signup.referrer) lines.push(`Referrer: ${signup.referrer}`);
  lines.push(`Signup updated: ${signup.updatedAt}`);
  return lines.join("\n");
}

export async function syncWaitlistSignupToHubSpot(
  signup: WaitlistSignup,
): Promise<void> {
  const token = hubspotToken();
  if (!token) return;

  const nameParts = signup.name.trim().split(/\s+/).filter(Boolean);
  const firstname = nameParts[0] ?? "";
  const lastname = nameParts.slice(1).join(" ");

  try {
    const upsertRes = await fetch(
      "https://api.hubapi.com/crm/v3/objects/contacts/batch/upsert",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: [
            {
              idProperty: "email",
              id: signup.email,
              properties: {
                email: signup.email,
                ...(firstname ? { firstname } : {}),
                ...(lastname ? { lastname } : {}),
                ...(signup.shopName ? { company: signup.shopName } : {}),
              },
            },
          ],
        }),
      },
    );

    if (!upsertRes.ok) {
      console.error(
        "[job-intake-waitlist] HubSpot contact upsert failed",
        upsertRes.status,
      );
      return;
    }

    const upsertJson = (await upsertRes.json()) as {
      results?: { id: string }[];
    };
    const contactId = upsertJson.results?.[0]?.id;
    if (!contactId) return;

    const noteRes = await fetch("https://api.hubapi.com/crm/v3/objects/notes", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        properties: {
          hs_timestamp: Date.now().toString(),
          hs_note_body: buildNoteBody(signup),
        },
        associations: [
          {
            to: { id: contactId },
            types: [
              {
                associationCategory: "HUBSPOT_DEFINED",
                associationTypeId: 202,
              },
            ],
          },
        ],
      }),
    });

    if (!noteRes.ok) {
      console.error(
        "[job-intake-waitlist] HubSpot note create failed",
        noteRes.status,
      );
    }
  } catch (error) {
    console.error(
      "[job-intake-waitlist] HubSpot sync error",
      error instanceof Error ? error.message : "unknown",
    );
  }
}