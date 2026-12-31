import { createHash, randomUUID } from "node:crypto";
import type {
  WaitlistSignup,
  WaitlistSignupInput,
  WaitlistStatus,
} from "./types";
import { scoreGovernmentFit } from "./gov-fit";

const BLOB_PREFIX = "job-intake-waitlist/signups/";

const memorySignups = new Map<string, WaitlistSignup>();

export function normalizeWaitlistEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function waitlistBlobKeyForEmail(email: string): string {
  const hash = createHash("sha256")
    .update(normalizeWaitlistEmail(email))
    .digest("hex");
  return `${BLOB_PREFIX}${hash}.json`;
}

function blobToken(): string | null {
  return process.env.BLOB_READ_WRITE_TOKEN?.trim() || null;
}

export function resetWaitlistMemoryStore(): void {
  memorySignups.clear();
}

async function readSignupFromBlob(
  pathname: string,
  token: string,
): Promise<WaitlistSignup | null> {
  const { head } = await import("@vercel/blob");
  try {
    const meta = await head(pathname, { token });
    const response = await fetch(meta.url);
    if (!response.ok) return null;
    return (await response.json()) as WaitlistSignup;
  } catch {
    return null;
  }
}

async function writeSignupToBlob(
  pathname: string,
  signup: WaitlistSignup,
  token: string,
): Promise<void> {
  const { put } = await import("@vercel/blob");
  await put(pathname, JSON.stringify(signup), {
    access: "private" as "public",
    token,
    contentType: "application/json",
    addRandomSuffix: false,
  });
}

export async function getWaitlistSignupByEmail(
  email: string,
): Promise<WaitlistSignup | null> {
  const normalized = normalizeWaitlistEmail(email);
  const token = blobToken();
  const pathname = waitlistBlobKeyForEmail(normalized);

  if (!token) {
    return memorySignups.get(normalized) ?? null;
  }

  return readSignupFromBlob(pathname, token);
}

export async function listWaitlistSignups(): Promise<WaitlistSignup[]> {
  const token = blobToken();

  if (!token) {
    return [...memorySignups.values()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  }

  const { list } = await import("@vercel/blob");
  const result = await list({ prefix: BLOB_PREFIX, token });
  const signups: WaitlistSignup[] = [];

  for (const item of result.blobs) {
    try {
      const response = await fetch(item.url);
      if (!response.ok) continue;
      signups.push((await response.json()) as WaitlistSignup);
    } catch {
      /* skip corrupt blob */
    }
  }

  return signups.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function upsertWaitlistSignup(
  input: WaitlistSignupInput,
): Promise<{ signup: WaitlistSignup; duplicate: boolean }> {
  const email = normalizeWaitlistEmail(input.email);
  const existing = await getWaitlistSignupByEmail(email);
  const now = new Date().toISOString();
  const { level, reason } = scoreGovernmentFit(
    input.govWork,
    input.samRegistered,
  );

  const duplicate = Boolean(existing);

  const signup: WaitlistSignup = {
    id: existing?.id ?? randomUUID(),
    email,
    name: input.name,
    shopName: input.shopName,
    shopType: input.shopType,
    shopSize: input.shopSize,
    govWork: input.govWork,
    samRegistered: input.samRegistered,
    govFit: level,
    govFitReason: reason,
    status: existing?.status ?? "new",
    notes: existing?.notes ?? "",
    invitedAt: existing?.invitedAt,
    referrer: input.referrer ?? existing?.referrer,
    utm: { ...existing?.utm, ...input.utm },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  const token = blobToken();
  const pathname = waitlistBlobKeyForEmail(email);

  if (!token) {
    memorySignups.set(email, signup);
    return { signup, duplicate };
  }

  await writeSignupToBlob(pathname, signup, token);
  return { signup, duplicate };
}

export async function updateWaitlistSignupAdmin(
  email: string,
  patch: {
    status?: WaitlistStatus;
    notes?: string;
    invitedAt?: string | null;
  },
): Promise<WaitlistSignup | null> {
  const existing = await getWaitlistSignupByEmail(email);
  if (!existing) return null;

  const signup: WaitlistSignup = {
    ...existing,
    status: patch.status ?? existing.status,
    notes: patch.notes !== undefined ? patch.notes : existing.notes,
    invitedAt:
      patch.invitedAt === null
        ? undefined
        : patch.invitedAt ?? existing.invitedAt,
    updatedAt: new Date().toISOString(),
  };

  if (patch.status === "invited" && !signup.invitedAt) {
    signup.invitedAt = new Date().toISOString();
  }

  const token = blobToken();
  if (!token) {
    memorySignups.set(normalizeWaitlistEmail(email), signup);
    return signup;
  }

  await writeSignupToBlob(waitlistBlobKeyForEmail(email), signup, token);
  return signup;
}