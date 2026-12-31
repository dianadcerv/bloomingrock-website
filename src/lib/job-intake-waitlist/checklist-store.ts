import { readJsonBlob, writeJsonBlob } from "./blob-json";

const CHECKLIST_BLOB_PATH = "job-intake-waitlist/checklist-progress.json";

export type ChecklistState = {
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

export async function getLaunchChecklistState(): Promise<ChecklistState> {
  const token = blobToken();
  if (!token) {
    return memoryState;
  }

  const parsed = await readJsonBlob<ChecklistState>(CHECKLIST_BLOB_PATH, token);
  if (!parsed) return { completedIds: [], updatedAt: "" };
  return {
    completedIds: parsed.completedIds ?? [],
    updatedAt: parsed.updatedAt ?? "",
  };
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

  await writeJsonBlob(CHECKLIST_BLOB_PATH, state, token);
  return state;
}