"use client";

import { DashboardNotifications } from "@/components/portal/DashboardNotifications";
import { useWorkflowDemoNotifications } from "@/components/portal/useWorkflowDemoNotifications";
import type { DashboardNotification } from "@/lib/portal/workflow-changes";

export function DashboardNotificationsLive({
  email,
  initialItems,
}: {
  email: string;
  initialItems: DashboardNotification[];
}) {
  const items = useWorkflowDemoNotifications(email, initialItems);
  return <DashboardNotifications items={items} />;
}
