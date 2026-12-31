"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { saveLaunchChecklistAction } from "@/app/portal/admin/job-intake-launch/actions";
import {
  LAUNCH_CHECKLIST_PHASE_LABELS,
  LAUNCH_CHECKLIST_STEPS,
  launchChecklistProgress,
  type LaunchChecklistPhase,
} from "@/lib/job-intake-waitlist/checklist-content";

const PHASE_ORDER: LaunchChecklistPhase[] = ["A", "B", "C", "D", "E", "F"];

export function JobIntakeLaunchChecklistClient({
  initialCompletedIds,
}: {
  initialCompletedIds: string[];
}) {
  const [completed, setCompleted] = useState(new Set(initialCompletedIds));
  const [pending, startTransition] = useTransition();
  const saveQueue = useRef(Promise.resolve());

  const progress = useMemo(
    () => launchChecklistProgress([...completed]),
    [completed],
  );

  const byPhase = useMemo(() => {
    const map = new Map<LaunchChecklistPhase, typeof LAUNCH_CHECKLIST_STEPS>();
    for (const phase of PHASE_ORDER) {
      map.set(
        phase,
        LAUNCH_CHECKLIST_STEPS.filter((step) => step.phase === phase),
      );
    }
    return map;
  }, []);

  function queueChecklistSave(completedIds: string[]) {
    startTransition(() => {
      saveQueue.current = saveQueue.current
        .then(() => saveLaunchChecklistAction(completedIds))
        .catch(() => undefined);
    });
  }

  function toggle(stepId: string) {
    setCompleted((prev) => {
      const next = new Set(prev);
      if (next.has(stepId)) next.delete(stepId);
      else next.add(stepId);
      queueChecklistSave([...next]);
      return next;
    });
  }

  return (
    <div className="portal-section">
      <p className="look-field__hint" role="status">
        {progress.done} of {progress.total} steps complete ({progress.percent}%)
        {pending ? " · saving…" : ""}
      </p>

      {PHASE_ORDER.map((phase) => (
        <section key={phase} className="portal-launch-phase">
          <h2>
            Phase {phase}: {LAUNCH_CHECKLIST_PHASE_LABELS[phase]}
          </h2>
          <ul className="portal-launch-checklist">
            {(byPhase.get(phase) ?? []).map((step) => {
              const checked = completed.has(step.id);
              return (
                <li key={step.id}>
                  <label className="portal-launch-checklist__label">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(step.id)}
                    />
                    <span>
                      <strong>{step.title}</strong>
                      <span className="look-field__hint"> {step.note}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}