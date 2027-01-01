import type { PortalSession } from "@/lib/portal/session";
import { customersForSession, inboxForSession, jobsForSession, jobsInShop } from "./access";
import {
  getDemoShopBrandingForBuyer,
  jobBelongsToShop,
  shopIdForSession,
  type DemoShopId,
} from "./demo-shop";
import type { AuditEntry, DemoJob, InboxItem, StatusPillTone } from "./demo-data";
import {
  DEMO_CUSTOMER,
  DEMO_PROJECT,
  getCustomerForJob,
  getProjectForJob,
  INBOX_ITEMS,
  JOBS,
  jobOwnerRole,
  jobStatusLabel,
  jobStatusPillTone,
  jobShopId,
} from "./demo-data";
import { getWorkflowWaitingAttention } from "./workflow-changes";

export type SummaryTile = {
  id: string;
  label: string;
  shortLabel: string;
  count: number;
  href: string;
  tone: StatusPillTone;
};

export type AttentionRow = {
  id: string;
  urgency: number;
  title: string;
  detail: string;
  statusLabel: string;
  tone: StatusPillTone;
  actionLabel: string;
  href: string;
};

export type WorkJobRow = {
  jobId: string;
  customer: string;
  customerId: string;
  project: string;
  jobName: string;
  status: DemoJob["status"];
  statusLabel: string;
  tone: StatusPillTone;
  ownerRole: string;
  stageSince: string;
};

/** Inbox messages featured on shop home (demo storytelling). New shops use every inbox row. */
const FEATURED_INBOX_IDS: Partial<Record<DemoShopId, string[]>> = {
  northridge: ["in-1", "in-2"],
  heaterco: ["hc-in-1"],
};

/** Optional copy tweaks so hero inbox rows match the guided demo. */
const INBOX_ATTENTION_DETAIL: Partial<Record<string, string>> = {
  "in-1": "Need a platform off Line 3 — Meridian Food Plants",
  "in-2": "Small guard email attaches to platform + guard",
  "hc-in-1": "RFQ: 12 cartridge heaters - Lakeshore Mold Systems",
};

function countNeedsReview(jobs: DemoJob[]) {
  return jobs.reduce(
    (n, job) => n + job.checklist.filter((c) => c.reviewState === "needs-review").length,
    0,
  );
}

function countDraftQuestions(jobs: DemoJob[]) {
  return jobs.reduce((n, job) => n + job.questions.length, 0);
}

function featuredInboxIds(shopId: DemoShopId, inbox: InboxItem[]) {
  const configured = FEATURED_INBOX_IDS[shopId];
  const ids = configured ?? inbox.map((item) => item.id);
  return ids.filter((id) => inbox.some((item) => item.id === id));
}

function inboxAttentionDetail(item: InboxItem) {
  return INBOX_ATTENTION_DETAIL[item.id] ?? `${item.subject} — ${item.suggested.customer}`;
}

function conflictAttentionDetail(job: DemoJob) {
  if (job.conflicts.length === 0) {
    return `${job.name}: reconcile conflicting sources`;
  }
  if (job.conflicts.length === 1) {
    const c = job.conflicts[0]!;
    return `${job.name}: ${c.field.toLowerCase()} ${c.left.value} vs ${c.right.value}`;
  }
  const fields = job.conflicts.map((c) => c.field.toLowerCase());
  const tail =
    fields.length > 1 ? `${fields.slice(0, -1).join(", ")}, and ${fields.at(-1)}` : fields[0];
  return `${job.name}: ${tail} across sources`;
}

function conflictAttentionTitle(job: DemoJob) {
  if (job.cpqHandoff) return "Resolve RFQ conflicts";
  if (job.conflicts.length > 1) return "Resolve conflict";
  return "Resolve conflict";
}

function missingChecklistDetail(job: DemoJob) {
  const labels = job.checklist.filter((c) => c.status === "missing").map((c) => c.label);
  if (labels.length === 0) return `${job.name}: close missing-info checklist`;
  return labels.join(", ");
}

function draftQuestionsDetail(job: DemoJob) {
  const drafts = job.questions.filter((q) => !q.sent);
  if (drafts.length === 0) return "";
  if (drafts.length <= 2) {
    const topics = drafts.map((q) => {
      const head = q.prompt.split(/[—?]/)[0]?.trim() ?? q.prompt;
      return head.length > 40 ? `${head.slice(0, 37)}...` : head;
    });
    return `${topics.join(" + ")} drafted, not sent`;
  }
  return `${drafts.map((q) => q.prompt.split(" ")[0]).join(", ")} - DRAFT, NOT SENT`;
}

function waitingCustomerDetail(job: DemoJob) {
  const missing = job.checklist.find((c) => c.status === "missing");
  if (missing) return `${job.name}: ${missing.label.toLowerCase()} missing`;
  return `${job.name}: ${job.summary.split(".")[0] ?? job.summary}`;
}

/** Superadmin has no shop on the session; attention still follows the Northridge guided demo. */
function attentionShopId(session: PortalSession): DemoShopId {
  return shopIdForSession(session) ?? "northridge";
}

function jobsForAttention(session: PortalSession, shopId: DemoShopId) {
  if (shopIdForSession(session)) return jobsInShop(session);
  return JOBS.filter((job) => jobBelongsToShop(jobShopId(job), shopId));
}

function inboxForAttention(session: PortalSession, shopId: DemoShopId) {
  if (shopIdForSession(session)) return inboxForSession(session);
  return INBOX_ITEMS.filter((item) => jobBelongsToShop(item.shopId ?? "northridge", shopId));
}

function jobForReviewAttention(jobs: DemoJob[]): DemoJob | null {
  const candidates = jobs.filter((job) => {
    const reviewCount = job.checklist.filter((c) => c.reviewState === "needs-review").length;
    if (reviewCount === 0) return false;
    if (job.cpqHandoff && job.status === "conflict") return false;
    return true;
  });
  if (candidates.length === 0) return null;
  const conflictWithReview = candidates.find((j) => j.status === "conflict");
  if (conflictWithReview) return conflictWithReview;
  return candidates.reduce((best, job) => {
    const count = job.checklist.filter((c) => c.reviewState === "needs-review").length;
    const bestCount = best.checklist.filter((c) => c.reviewState === "needs-review").length;
    return count > bestCount ? job : best;
  });
}

function buildShopAttentionRows(session: PortalSession): AttentionRow[] {
  const shopId = attentionShopId(session);
  const jobs = jobsForAttention(session, shopId);
  const inbox = inboxForAttention(session, shopId);
  const rows: AttentionRow[] = [];
  let urgency = 0;

  for (const wf of getWorkflowWaitingAttention(session.email)) {
    rows.push({ ...wf, urgency: urgency++ });
  }

  const featuredInbox = featuredInboxIds(shopId, inbox)
    .map((id) => inbox.find((i) => i.id === id))
    .filter((item): item is InboxItem => !!item);
  const singleMatchInbox = featuredInbox.filter((item) => item.suggested.jobIds.length === 1);
  const dualMatchInbox = featuredInbox.filter((item) => item.suggested.jobIds.length > 1);

  function pushInboxAttention(item: InboxItem, dual: boolean) {
    rows.push({
      id: `att-in-${item.id}`,
      urgency: urgency++,
      title: dual ? "Confirm dual job match" : "Confirm inbox match",
      detail: inboxAttentionDetail(item),
      statusLabel: "Needs confirm",
      tone: "draft",
      actionLabel: "Confirm match",
      href: `/inbox/${item.id}`,
    });
  }

  for (const item of singleMatchInbox) {
    pushInboxAttention(item, false);
  }

  for (const job of jobs) {
    if (job.status === "controlled-hold" || job.controlledHold) {
      rows.push({
        id: `att-controlled-${job.id}`,
        urgency: urgency++,
        title: "Possible controlled job",
        detail: `${job.name}: ITAR / export-controlled / CUI markings — not processed`,
        statusLabel: "Controlled",
        tone: "conflict",
        actionLabel: "Open job",
        href: `/jobs/${job.id}`,
      });
    }
  }

  for (const job of jobs) {
    if (job.status !== "conflict" && job.conflicts.length === 0) continue;
    rows.push({
      id: `att-conflict-${job.id}`,
      urgency: urgency++,
      title: conflictAttentionTitle(job),
      detail: conflictAttentionDetail(job),
      statusLabel: jobStatusLabel(job.status),
      tone: jobStatusPillTone(job.status),
      actionLabel: job.cpqHandoff ? "Open job" : "Resolve conflict",
      href: `/jobs/${job.id}`,
    });
  }

  const reviewJob = jobForReviewAttention(jobs);
  if (reviewJob) {
    const reviewCount = reviewJob.checklist.filter((c) => c.reviewState === "needs-review").length;
    rows.push({
      id: `att-review-${reviewJob.id}`,
      urgency: urgency++,
      title: "Review interpretations",
      detail: `${reviewJob.name}: ${reviewCount} checklist lines need a person`,
      statusLabel: "Needs review",
      tone: "assumed",
      actionLabel: "Review",
      href: `/jobs/${reviewJob.id}`,
    });
  }

  for (const job of jobs) {
    if (!job.cpqHandoff) continue;
    const missing = job.checklist.filter((c) => c.status === "missing");
    if (missing.length === 0) continue;
    rows.push({
      id: `att-missing-${job.id}`,
      urgency: urgency++,
      title: "Missing-info checklist",
      detail: missingChecklistDetail(job),
      statusLabel: "Missing",
      tone: "missing",
      actionLabel: "Review",
      href: `/jobs/${job.id}/missing`,
    });
  }

  for (const item of dualMatchInbox) {
    pushInboxAttention(item, true);
  }

  for (const job of jobs) {
    if (job.status !== "waiting-on-customer") continue;
    rows.push({
      id: `att-waiting-${job.id}`,
      urgency: urgency++,
      title: "Waiting on customer",
      detail: waitingCustomerDetail(job),
      statusLabel: jobStatusLabel(job.status),
      tone: jobStatusPillTone(job.status),
      actionLabel: "Review",
      href: `/jobs/${job.id}`,
    });
  }

  for (const job of jobs) {
    const drafts = job.questions.filter((q) => !q.sent);
    if (drafts.length === 0) continue;
    rows.push({
      id: `att-drafts-${job.id}`,
      urgency: urgency++,
      title: drafts.length > 1 ? "Clarifying question drafts" : "Send customer draft",
      detail: draftQuestionsDetail(job),
      statusLabel: "DRAFT, NOT SENT",
      tone: "draft",
      actionLabel: drafts.length > 1 ? "Edit drafts" : "Send draft",
      href: `/jobs/${job.id}/missing`,
    });
  }

  for (const job of jobs) {
    if (job.status !== "ready-for-signoff") continue;
    rows.push({
      id: `att-signoff-${job.id}`,
      urgency: urgency++,
      title: job.cpqHandoff ? "Requirements ready for review" : "Sign-off invite sent",
      detail: job.cpqHandoff
        ? `${job.name}: shop review before CPQ handoff (demo)`
        : `${job.name}: automatic sign-off code emailed — review checklist on sign-off page`,
      statusLabel: jobStatusLabel(job.status),
      tone: jobStatusPillTone(job.status),
      actionLabel: job.cpqHandoff ? "Open job" : "Review",
      href: job.cpqHandoff ? `/jobs/${job.id}` : `/jobs/${job.id}/workflow`,
    });
  }

  for (const job of jobs) {
    if (!job.handoffBlockers?.length) continue;
    const blocked =
      job.status === "conflict" ||
      job.conflicts.length > 0 ||
      job.checklist.some((c) => c.status === "missing");
    if (!blocked) continue;
    rows.push({
      id: `att-handoff-${job.id}`,
      urgency: urgency++,
      title: "Ready for handoff (blocked)",
      detail: `Sign-off blocked until ${job.handoffBlockers.map((b) => b.toLowerCase()).join(", ")} are cleared`,
      statusLabel: "Blocked",
      tone: "conflict",
      actionLabel: "Preview packet",
      href: `/jobs/${job.id}/handoff`,
    });
  }

  return rows;
}

export function getShopSummaryTiles(session: PortalSession): SummaryTile[] {
  const jobs = jobsInShop(session);
  const inbox = inboxForSession(session);
  const conflictJobs = jobs.filter((j) => j.status === "conflict" || j.conflicts.length > 0);
  const waitingJobs = jobs.filter((j) => j.status === "waiting-on-customer");
  const needsReview = countNeedsReview(jobs);
  const drafts = countDraftQuestions(jobs);

  return [
    {
      id: "inbox",
      label: "New emails to match",
      shortLabel: "Emails",
      count: inbox.length,
      href: "/inbox",
      tone: "draft",
    },
    {
      id: "conflicts",
      label: "Conflicts",
      shortLabel: "Conflicts",
      count: conflictJobs.length,
      href: "/jobs?status=conflict",
      tone: "conflict",
    },
    {
      id: "review",
      label: "Items needing review",
      shortLabel: "Review",
      count: needsReview,
      href: "/jobs?filter=needs-review",
      tone: "assumed",
    },
    {
      id: "waiting",
      label: "Waiting on customer",
      shortLabel: "Waiting",
      count: waitingJobs.length,
      href: "/jobs?status=waiting-on-customer",
      tone: "missing",
    },
    {
      id: "drafts",
      label: "Drafts ready to send",
      shortLabel: "Drafts",
      count: drafts,
      href: "/jobs?filter=drafts",
      tone: "draft",
    },
  ];
}

export function getShopAttentionItems(
  session: PortalSession,
  limit?: number,
): AttentionRow[] {
  const rows = buildShopAttentionRows(session);
  return limit ? rows.slice(0, limit) : rows;
}

export function getWorkInProgressRows(
  session: PortalSession,
  customerId?: string,
): WorkJobRow[] {
  return jobsInShop(session).filter((job) => {
    if (!customerId || customerId === "all") return true;
    const customer = getCustomerForJob(job);
    return customer?.id === customerId;
  }).map((job) => {
    const customer = getCustomerForJob(job);
    const project = getProjectForJob(job);
    return {
      jobId: job.id,
      customer: customer?.name ?? "—",
      customerId: customer?.id ?? "",
      project: project?.name ?? "—",
      jobName: job.name,
      status: job.status,
      statusLabel: jobStatusLabel(job.status),
      tone: jobStatusPillTone(job.status),
      ownerRole: jobOwnerRole(job),
      stageSince: job.stageSince,
    };
  });
}

export function groupJobsByStage(rows: WorkJobRow[]) {
  const map = new Map<string, WorkJobRow[]>();
  for (const row of rows) {
    const key = row.statusLabel;
    const list = map.get(key) ?? [];
    list.push(row);
    map.set(key, list);
  }
  return [...map.entries()];
}

export function getRecentAuditAcrossJobs(
  session: PortalSession,
  limit = 7,
): (AuditEntry & { jobId: string; jobName: string })[] {
  const merged = jobsInShop(session).flatMap((job) =>
    job.auditLog.map((entry) => ({
      ...entry,
      jobId: job.id,
      jobName: job.name,
    })),
  );
  return merged
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, limit);
}

export function getCustomerSummaryTiles(session: PortalSession): SummaryTile[] {
  const jobs = jobsForSession(session);
  const waiting = jobs.filter((j) => j.status === "waiting-on-customer").length;
  const ready = jobs.filter((j) => j.status === "ready-for-signoff").length;
  return [
    {
      id: "jobs",
      label: "Your jobs",
      shortLabel: "Jobs",
      count: jobs.length,
      href: "/jobs",
      tone: "draft",
    },
    {
      id: "waiting-you",
      label: "Waiting on you",
      shortLabel: "Action",
      count: getCustomerWaitingItems(session).length,
      href: "#waiting-on-you",
      tone: waiting > 0 ? "missing" : "ok",
    },
    {
      id: "signoff",
      label: "Ready for sign-off",
      shortLabel: "Sign-off",
      count: ready,
      href: "/documents",
      tone: ready > 0 ? "ok" : "draft",
    },
  ];
}

export function getCustomerWaitingItems(session: PortalSession): AttentionRow[] {
  const jobs = jobsForSession(session);
  const buyerShopId = jobs[0] ? jobShopId(jobs[0]) : undefined;
  const shopName = getDemoShopBrandingForBuyer(session, buyerShopId).name;
  const rows: AttentionRow[] = [];

  for (const wf of getWorkflowWaitingAttention(session.email)) {
    rows.push({
      id: wf.id,
      urgency: wf.urgency,
      title: wf.title,
      detail: wf.detail,
      statusLabel: wf.statusLabel,
      tone: wf.tone,
      actionLabel: wf.actionLabel,
      href: wf.href,
    });
  }

  for (const job of jobs) {
    if (job.status === "conflict") {
      const conflictDetail = job.cpqHandoff
        ? `${job.name}: your shop is reconciling the RFQ sources before handoff to CPQ (demo).`
        : `${job.name}: your shop is reconciling sources before sign-off (demo).`;
      rows.push({
        id: `conflict-${job.id}`,
        urgency: 0,
        title: "Requirements under review",
        detail: conflictDetail,
        statusLabel: jobStatusLabel(job.status, {
          role: "buyer",
          buyerLabel: job.buyerStatusLabel,
        }),
        tone: jobStatusPillTone(job.status),
        actionLabel: "View status",
        href: `/jobs/${job.id}`,
      });
    }
    if (job.status === "waiting-on-customer") {
      rows.push({
        id: `wait-${job.id}`,
        urgency: 1,
        title: "Provide missing information",
        detail: job.summary,
        statusLabel: jobStatusLabel(job.status),
        tone: jobStatusPillTone(job.status),
        actionLabel: "View job",
        href: `/jobs/${job.id}`,
      });
    }
    if (job.status === "ready-for-signoff") {
      rows.push({
        id: `sign-${job.id}`,
        urgency: 2,
        title: "Review requirements sign-off",
        detail: `${job.name} — one-time code emailed automatically when requirements were marked ready`,
        statusLabel: jobStatusLabel(job.status),
        tone: jobStatusPillTone(job.status),
        actionLabel: "Open sign-off",
        href: `/jobs/${job.id}/sign-off`,
      });
    }
    for (const q of job.questions) {
      if (q.askedOf === "customer" && q.sent) {
        rows.push({
          id: `req-${q.id}`,
          urgency: 3,
          title: `Upcoming request from ${shopName}`,
          detail: q.prompt,
          statusLabel: "Action needed",
          tone: "draft",
          actionLabel: "View requests",
          href: "/requests",
        });
      }
    }
  }

  return rows.sort((a, b) => a.urgency - b.urgency);
}

export function getCustomerJobRows(session: PortalSession): WorkJobRow[] {
  return jobsForSession(session).map((job) => {
    const customer = getCustomerForJob(job);
    const project = getProjectForJob(job);
    return {
      jobId: job.id,
      customer: customer?.name ?? session.org,
      customerId: customer?.id ?? "",
      project: project?.name ?? "—",
      jobName: job.name,
      status: job.status,
      statusLabel: jobStatusLabel(job.status, {
        role: session.role === "buyer" ? "buyer" : undefined,
        buyerLabel: job.buyerStatusLabel,
      }),
      tone: jobStatusPillTone(job.status),
      ownerRole: jobOwnerRole(job),
      stageSince: job.stageSince,
    };
  });
}

export function customerFilterOptions(session: PortalSession) {
  return [
    { id: "all", label: "All customers" },
    ...customersForSession(session).map((c) => ({ id: c.id, label: c.name })),
  ];
}

export type ShopNavModule = {
  href: string;
  eyebrow: string;
  title: string;
  body: string;
};

export function getShopNavModules(session: PortalSession): ShopNavModule[] {
  const inbox = inboxForSession(session);
  if (shopIdForSession(session) === "heaterco") {
    return [
      {
        href: "/inbox",
        eyebrow: "Inbox",
        title: `${inbox.length} to match`,
        body: "Pre-CPQ RFQ intake - confirm customer, then reconcile sources",
      },
      {
        href: "/customers/lakeshore",
        eyebrow: "Jobs / projects",
        title: "Lakeshore new injection mold",
        body: "12 cartridge heaters - conflicts open across email, drawing, spreadsheet",
      },
      {
        href: "/jobs/lakeshore-cartridge-heaters/workflow",
        eyebrow: "Workflows",
        title: "RFQ to confirmed packet",
        body: "Does not replace Infor CPQ, CRM, or ERP",
      },
      {
        href: "/jobs/lakeshore-cartridge-heaters/handoff",
        eyebrow: "Handoff",
        title: "Ready for Infor CPQ (demo)",
        body: "Confirmed packet preview - send button disabled",
      },
    ];
  }

  return [
    {
      href: "/inbox",
      eyebrow: "Inbox",
      title: `${inbox.length} to match`,
      body: "Suggested customer and job matches to confirm",
    },
    {
      href: `/customers/${DEMO_CUSTOMER.id}/projects/${DEMO_PROJECT.id}`,
      eyebrow: "Jobs / projects",
      title: DEMO_PROJECT.name,
      body: "Meridian Line 3: platform + machine guard",
    },
    {
      href: "/workflows",
      eyebrow: "Workflows",
      title: "Steps by job",
      body: "Minimum, ideal, and added steps",
    },
    {
      href: "/documents",
      eyebrow: "Sign-off / documents",
      title: "Draft outputs",
      body: "Sign-off, agreement, BOM, and PDF",
    },
  ];
}