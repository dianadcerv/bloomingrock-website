import { createHash, randomUUID } from "node:crypto";
import {
  listAllBlobs,
  readJsonBlob,
  writeJsonBlob,
} from "./blob-json";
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

export async function getWaitlistSignupByEmail(
  email: string,
): Promise<WaitlistSignup | null> {
  const normalized = normalizeWaitlistEmail(email);
  const token = blobToken();
  const pathname = waitlistBlobKeyForEmail(normalized);

  if (!token) {
    return memorySignups.get(normalized) ?? null;
  }

  return readJsonBlob<WaitlistSignup>(pathname, token);
}

export async function listWaitlistSignups(): Promise<WaitlistSignup[]> {
  const token = blobToken();

  if (!token) {
    return [...memorySignups.values()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  }

  const blobs = await listAllBlobs(BLOB_PREFIX, token);
  const signups: WaitlistSignup[] = [];

  for (const { pathname } of blobs) {
    if (!pathname.endsWith(".json")) continue;
    try {
      const signup = await readJsonBlob<WaitlistSignup>(pathname, token);
      if (signup?.email) signups.push(signup);
    } catch {
      // Skip unreadable blobs so one bad object does not break the admin list.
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
    name: input.name.trim() || existing?.name || "",
    shopName: input.shopName.trim() || existing?.shopName || "",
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

  await writeJsonBlob(pathname, signup, token);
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
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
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

  await writeJsonBlob(waitlistBlobKeyForEmail(email), signup, token);
  return signup;
}