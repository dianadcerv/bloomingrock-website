const CHECKLIST_BLOB_PATH = "job-intake-waitlist/checklist-progress.json";

type ChecklistState = {
  completedIds: string[];
  updatedAt: string;
};

let memoryState: ChecklistState = { completedIds: [], updatedAt: "" };

function blobToken(): string | null {
  return process.env.BLOB_READ_WRITE_TOKEN?.trim() || null;
}

export function resetLaunchChecklistMemoryStore(): void {
  memoryState = { completedIds: [], updatedAt: "" };
}

async function readChecklistFromBlob(token: string): Promise<ChecklistState> {
  const { head } = await import("@vercel/blob");
  try {
    const meta = await head(CHECKLIST_BLOB_PATH, { token });
    const response = await fetch(meta.url);
    if (!response.ok) return { completedIds: [], updatedAt: "" };
    const parsed = (await response.json()) as ChecklistState;
    return {
      completedIds: parsed.completedIds ?? [],
      updatedAt: parsed.updatedAt ?? "",
    };
  } catch {
    return { completedIds: [], updatedAt: "" };
  }
}

async function writeChecklistToBlob(
  state: ChecklistState,
  token: string,
): Promise<void> {
  const { put } = await import("@vercel/blob");
  await put(CHECKLIST_BLOB_PATH, JSON.stringify(state), {
    access: "private" as "public",
    token,
    contentType: "application/json",
    addRandomSuffix: false,
  });
}

export async function getLaunchChecklistState(): Promise<ChecklistState> {
  const token = blobToken();
  if (!token) {
    return memoryState;
  }
  return readChecklistFromBlob(token);
}

export async function setLaunchChecklistCompleted(
  completedIds: string[],
): Promise<ChecklistState> {
  const unique = [...new Set(completedIds)];
  const state: ChecklistState = {
    completedIds: unique,
    updatedAt: new Date().toISOString(),
  };

  const token = blobToken();
  if (!token) {
    memoryState = state;
    return state;
  }

  await writeChecklistToBlob(state, token);
  return state;
}