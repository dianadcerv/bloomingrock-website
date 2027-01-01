"use client";

import { useEffect, useState } from "react";
import type { DashboardNotification } from "@/lib/portal/workflow-changes";
import {
  WORKFLOW_DEMO_UPDATED_EVENT,
  notificationsForEmail,
} from "@/lib/portal/workflow-demo-store";

export function useWorkflowDemoNotifications(
  email: string,
  initialItems: DashboardNotification[],
): DashboardNotification[] {
  const [items, setItems] = useState(initialItems);

  useEffect(() => {
    const refresh = () => setItems(notificationsForEmail(email));
    refresh();
    window.addEventListener(WORKFLOW_DEMO_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(WORKFLOW_DEMO_UPDATED_EVENT, refresh);
  }, [email]);

  return items.length ? items : initialItems;
}