export type LaunchChecklistPhase = "A" | "B" | "C" | "D" | "E" | "F";

export type LaunchChecklistStep = {
  id: string;
  phase: LaunchChecklistPhase;
  title: string;
  note: string;
};

export const LAUNCH_CHECKLIST_PHASE_LABELS: Record<LaunchChecklistPhase, string> =
  {
    A: "Before the waitlist goes live",
    B: "Waitlist live: first 48 hours",
    C: "While the list grows (weekly)",
    D: "Before launch day",
    E: "Launch day",
    F: "First 30 days",
  };

/** 29 steps from approved pre-launch research (section 3). */
export const LAUNCH_CHECKLIST_STEPS: LaunchChecklistStep[] = [
  {
    id: "step-01",
    phase: "A",
    title: "Settle the app name",
    note: "Pick a final name or keep the working name Job Intake App on the public page.",
  },
  {
    id: "step-02",
    phase: "A",
    title: "Write the waitlist page",
    note: "Headline with the owner-estimator outcome, one sentence, one proof point, and the short form.",
  },
  {
    id: "step-03",
    phase: "A",
    title: "Pick form questions",
    note: "Keep shop fit and government questions short; no extra fields.",
  },
  {
    id: "step-04",
    phase: "A",
    title: "Write confirmation email and thank-you page",
    note: "Say what happens next and give one clear next step.",
  },
  {
    id: "step-05",
    phase: "A",
    title: "Add the privacy note",
    note: "State what signup data is used for in plain commitments that match the product.",
  },
  {
    id: "step-06",
    phase: "A",
    title: "Make tagged links",
    note: "Create one UTM link per channel you will share (LinkedIn, email, events).",
  },
  {
    id: "step-07",
    phase: "A",
    title: "Test end to end",
    note: "Submit from phone and laptop, check confirmation email and admin list with source fields.",
  },
  {
    id: "step-08",
    phase: "B",
    title: "Message 20 likely owners",
    note: "Personal notes to people who feel the quote-intake pain; ask for honest feedback.",
  },
  {
    id: "step-09",
    phase: "B",
    title: "Post where owners gather",
    note: "Lead with the problem, follow group rules, link to the waitlist page.",
  },
  {
    id: "step-10",
    phase: "B",
    title: "Update profiles and signature",
    note: "Add the waitlist link to LinkedIn and your email signature.",
  },
  {
    id: "step-11",
    phase: "B",
    title: "Reply to every response",
    note: "Thank people who sign up; ask why if someone passes.",
  },
  {
    id: "step-12",
    phase: "B",
    title: "Read the first 48 hour signals",
    note: "Few visits means reach; visits without signups means page copy; signups without email means delivery.",
  },
  {
    id: "step-13",
    phase: "C",
    title: "Send a short update",
    note: "Every two to three weeks: what shipped, a clip, one question to reply to.",
  },
  {
    id: "step-14",
    phase: "C",
    title: "Review the launch list weekly",
    note: "Check new gov-fit flags and who asked for a call.",
  },
  {
    id: "step-15",
    phase: "C",
    title: "Book demo calls",
    note: "Talk with good-fit shops about how quote requests arrive today.",
  },
  {
    id: "step-16",
    phase: "C",
    title: "Capture objections and phrases",
    note: "Log language shop owners use for future launch copy.",
  },
  {
    id: "step-17",
    phase: "D",
    title: "Finish launch readiness",
    note: "Login, password reset, backups, error monitoring, plain error messages, branded emails.",
  },
  {
    id: "step-18",
    phase: "D",
    title: "Privacy policy and terms",
    note: "Have drafts ready; attorney review stays a separate step.",
  },
  {
    id: "step-19",
    phase: "D",
    title: "Decide invite order",
    note: "Best-fit shops and active replies first, then the rest.",
  },
  {
    id: "step-20",
    phase: "D",
    title: "Write invite and launch emails",
    note: "Invite email with one first task; launch email with the date.",
  },
  {
    id: "step-21",
    phase: "D",
    title: "Invite the first small group",
    note: "One week before launch; ask for honest onboarding feedback.",
  },
  {
    id: "step-22",
    phase: "D",
    title: "Send a warm-up note",
    note: "One day before launch, remind the full list of the date.",
  },
  {
    id: "step-23",
    phase: "E",
    title: "Open access and announce",
    note: "Send the launch email to the first group and post the founder note on LinkedIn.",
  },
  {
    id: "step-24",
    phase: "E",
    title: "Reply the same day",
    note: "Answer every comment and email; fix onboarding issues as they appear.",
  },
  {
    id: "step-25",
    phase: "F",
    title: "Day 1 reminder",
    note: "Nudge people who did not open the invite with a new subject line.",
  },
  {
    id: "step-26",
    phase: "F",
    title: "Day 3 to 7 follow-up",
    note: "Share early wins with permission; ask stalled shops what blocked setup.",
  },
  {
    id: "step-27",
    phase: "F",
    title: "Invite the next group",
    note: "Open the next batch once onboarding works without a live call.",
  },
  {
    id: "step-28",
    phase: "F",
    title: "Weekly metrics",
    note: "Track signups, invites, activations, and calls; review High and Medium gov-fit leads.",
  },
  {
    id: "step-29",
    phase: "F",
    title: "Day 30 retrospective",
    note: "Write what worked, what did not, and the next product step.",
  },
];

export function launchChecklistProgress(
  completedIds: string[],
): { done: number; total: number; percent: number } {
  const total = LAUNCH_CHECKLIST_STEPS.length;
  const done = LAUNCH_CHECKLIST_STEPS.filter((s) =>
    completedIds.includes(s.id),
  ).length;
  return {
    done,
    total,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}