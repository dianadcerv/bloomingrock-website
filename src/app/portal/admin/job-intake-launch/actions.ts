"use server";

import { requireSuperAdmin } from "@/lib/portal/auth";
import {
  setLaunchChecklistCompleted,
} from "@/lib/job-intake-waitlist/checklist-store";
import { updateWaitlistSignupAdmin } from "@/lib/job-intake-waitlist/store";
import type { WaitlistStatus } from "@/lib/job-intake-waitlist/types";

export async function saveLaunchChecklistAction(completedIds: string[]) {
  await requireSuperAdmin();
  await setLaunchChecklistCompleted(completedIds);
}

export async function updateWaitlistSignupAction(input: {
  email: string;
  status?: WaitlistStatus;
  notes?: string;
}) {
  await requireSuperAdmin();
  await updateWaitlistSignupAdmin(input.email, {
    status: input.status,
    notes: input.notes,
  });
}