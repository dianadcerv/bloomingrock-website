import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/portal/PortalUi";
import { PortalShell } from "@/components/portal/PortalShell";
import { jobsForSession } from "@/lib/portal/access";
import { requireSession } from "@/lib/portal/auth";
import { getDemoShopBranding, shopIdForSession } from "@/lib/portal/demo-shop";
import { isShopStaff } from "@/lib/portal/roles";
import { getCustomerForJob } from "@/lib/portal/demo-data";
import { jobDocumentItems } from "@/lib/portal/job-documents";

export const metadata: Metadata = { title: "Documents" };

export default async function DocumentsPage() {
  const session = await requireSession();
  const jobs = jobsForSession(session);
  const shopId = shopIdForSession(session);
  const shopName = getDemoShopBranding(session).name;

  return (
    <PortalShell session={session} current="/documents">
      <PageIntro eyebrow="Sign-off / documents" title="Documents">
        <p>
          Drafts per job. Nothing sent in the demo.
          {isShopStaff(session.role)
            ? shopId
              ? ` Each job for ${shopName} is listed by customer below.`
              : " Each job is listed by customer below."
            : ""}
        </p>
      </PageIntro>
      {jobs.map((job) => {
        const customer = getCustomerForJob(job);
        const items = jobDocumentItems(job, { includeControlled: isShopStaff(session.role) });
        return (
          <section key={job.id} className="portal-jobs-group">
            <h2>
              {customer?.name} · {job.name}
            </h2>
            <ul className="portal-list">
              {items.map((item) => (
                <li key={item.href} className="portal-list__item">
                  <div>
                    <h3>{item.title}</h3>
                  </div>
                  <Link className="btn btn--primary" href={item.href}>
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </PortalShell>
  );
}
