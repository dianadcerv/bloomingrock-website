import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getDashboardNotificationsForEmail,
  notificationRecipientsForChange,
  type WorkflowChangeProposal,
} from "./workflow-changes.ts";

function threadChange(
  overrides: Omit<
    WorkflowChangeProposal,
    "id" | "isNew" | "proposerSide" | "proposerName" | "createdAt"
  >,
): WorkflowChangeProposal {
  return {
    id: "test",
    isNew: false,
    proposerSide: "customer",
    proposerName: "Test",
    createdAt: "",
    ...overrides,
  };
}

describe("workflow dashboard notifications", () => {
  it("uses the job shop name in email subjects", () => {
    const items = getDashboardNotificationsForEmail("maya@northridge.demo");
    assert.ok(items.length > 0);
    assert.ok(
      items.every((n) => n.emailSubject.startsWith("[Northridge Steel] Workflow:")),
      "northridge demo jobs use northridge branding in subjects",
    );
    assert.equal(
      items.some((n) => n.emailSubject.includes("[Heater Co.")),
      false,
      "northridge notifications must not use heater branding",
    );
  });
});

describe("workflow notification recipients", () => {
  it("notifies only thread participants, not other job viewers", () => {
    const jordanChange = threadChange({
      jobId: "access-platform",
      status: "pending",
      proposerEmail: "jordan@meridian.demo",
      shopApproved: false,
      customerApproved: true,
      kind: "add-step",
      stepLabel: "Test step",
      comments: [
        {
          id: "c1",
          at: "",
          authorName: "Jordan",
          authorEmail: "jordan@meridian.demo",
          body: "",
        },
        {
          id: "c2",
          at: "",
          authorName: "Maya",
          authorEmail: "maya@northridge.demo",
          body: "",
        },
      ],
    });
    const recipients = notificationRecipientsForChange(jordanChange);
    assert.ok(recipients.includes("jordan@meridian.demo"));
    assert.ok(recipients.includes("maya@northridge.demo"));
    assert.equal(recipients.includes("alex@harborview.demo"), false);
  });

  it("includes rejected-in-discussion commenters without notifying outsiders", () => {
    const rejected = threadChange({
      jobId: "machine-guard",
      status: "rejected-in-discussion",
      proposerEmail: "jordan@meridian.demo",
      shopApproved: false,
      customerApproved: true,
      kind: "remove-step",
      stepLabel: "",
      targetStepLabel: "Step",
      comments: [
        {
          id: "c3",
          at: "",
          authorName: "Jordan",
          authorEmail: "jordan@meridian.demo",
          body: "",
        },
        {
          id: "c4",
          at: "",
          authorName: "Maya",
          authorEmail: "maya@northridge.demo",
          body: "",
        },
      ],
    });
    const recipients = notificationRecipientsForChange(rejected);
    assert.ok(recipients.includes("jordan@meridian.demo"));
    assert.ok(recipients.includes("maya@northridge.demo"));
    assert.equal(recipients.includes("alex@harborview.demo"), false);
  });
});