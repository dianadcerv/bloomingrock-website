"use client";

import { useMemo, useState, useTransition } from "react";
import { updateWaitlistSignupAction } from "@/app/portal/admin/job-intake-launch/actions";
import type {
  GovFitLevel,
  ShopSize,
  ShopType,
  WaitlistSignup,
  WaitlistStatus,
} from "@/lib/job-intake-waitlist/types";
import {
  GOV_FIT_LEVELS,
  SHOP_SIZES,
  SHOP_TYPES,
  WAITLIST_STATUSES,
} from "@/lib/job-intake-waitlist/types";

function formatSource(signup: WaitlistSignup): string {
  const utm = Object.entries(signup.utm)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
  if (utm && signup.referrer) return `${utm} · ref: ${signup.referrer}`;
  return utm || signup.referrer || "direct";
}

export function JobIntakeLaunchListClient({
  initialSignups,
}: {
  initialSignups: WaitlistSignup[];
}) {
  const [signups, setSignups] = useState(initialSignups);
  const [statusFilter, setStatusFilter] = useState<WaitlistStatus | "all">("all");
  const [shopTypeFilter, setShopTypeFilter] = useState<ShopType | "all">("all");
  const [shopSizeFilter, setShopSizeFilter] = useState<ShopSize | "all">("all");
  const [govFitFilter, setGovFitFilter] = useState<GovFitLevel | "all">("all");
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    return signups.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (shopTypeFilter !== "all" && s.shopType !== shopTypeFilter) return false;
      if (shopSizeFilter !== "all" && s.shopSize !== shopSizeFilter) return false;
      if (govFitFilter !== "all" && s.govFit !== govFitFilter) return false;
      return true;
    });
  }, [signups, statusFilter, shopTypeFilter, shopSizeFilter, govFitFilter]);

  function patchSignup(email: string, patch: Partial<WaitlistSignup>) {
    setSignups((rows) =>
      rows.map((row) => (row.email === email ? { ...row, ...patch } : row)),
    );
  }

  function persistAdminRow(
    email: string,
    fields: { status: WaitlistStatus; notes: string },
  ) {
    startTransition(async () => {
      await updateWaitlistSignupAction({
        email,
        status: fields.status,
        notes: fields.notes,
      });
    });
  }

  return (
    <div className="portal-section">
      <div className="portal-launch-toolbar">
        <p className="look-field__hint">
          {filtered.length} of {signups.length} signups shown
          {pending ? " · saving…" : ""}
        </p>
        <a className="btn btn--sm" href="/api/job-intake-waitlist/export">
          Download CSV
        </a>
      </div>

      <div className="portal-launch-filters" aria-label="Filters">
        <label>
          Status
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as WaitlistStatus | "all")}
          >
            <option value="all">All</option>
            {WAITLIST_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Shop type
          <select
            value={shopTypeFilter}
            onChange={(e) => setShopTypeFilter(e.target.value as ShopType | "all")}
          >
            <option value="all">All</option>
            {SHOP_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Size
          <select
            value={shopSizeFilter}
            onChange={(e) => setShopSizeFilter(e.target.value as ShopSize | "all")}
          >
            <option value="all">All</option>
            {SHOP_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Gov fit
          <select
            value={govFitFilter}
            onChange={(e) => setGovFitFilter(e.target.value as GovFitLevel | "all")}
          >
            <option value="all">All</option>
            {GOV_FIT_LEVELS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="portal-table-wrap">
        <table className="portal-table portal-table--launch">
          <thead>
            <tr>
              <th scope="col">Contact</th>
              <th scope="col">Shop</th>
              <th scope="col">Gov fit</th>
              <th scope="col">Source</th>
              <th scope="col">Status</th>
              <th scope="col">Notes</th>
              <th scope="col">Invited</th>
              <th scope="col">Updated</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((signup) => (
              <tr key={signup.id}>
                <td>
                  <strong>{signup.name || "—"}</strong>
                  <br />
                  <a href={`mailto:${signup.email}`}>{signup.email}</a>
                </td>
                <td>
                  {signup.shopName || "—"}
                  <br />
                  <span className="look-field__hint">
                    {signup.shopType} · {signup.shopSize}
                  </span>
                  <br />
                  <span className="look-field__hint">
                    Gov: {signup.govWork}
                    {signup.samRegistered ? ` · SAM: ${signup.samRegistered}` : ""}
                  </span>
                </td>
                <td>
                  <strong>{signup.govFit}</strong>
                  <p className="look-field__hint">{signup.govFitReason}</p>
                </td>
                <td className="portal-table__wrap">{formatSource(signup)}</td>
                <td>
                  <select
                    value={signup.status}
                    aria-label={`Status for ${signup.email}`}
                    onChange={(e) => {
                      const status = e.target.value as WaitlistStatus;
                      patchSignup(signup.email, {
                        status,
                        invitedAt:
                          status === "invited" && !signup.invitedAt
                            ? new Date().toISOString()
                            : signup.invitedAt,
                      });
                      persistAdminRow(signup.email, {
                        status,
                        notes: signup.notes,
                      });
                    }}
                  >
                    {WAITLIST_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <textarea
                    className="portal-launch-notes"
                    defaultValue={signup.notes}
                    rows={2}
                    aria-label={`Notes for ${signup.email}`}
                    onBlur={(e) => {
                      const notes = e.target.value;
                      if (notes === signup.notes) return;
                      patchSignup(signup.email, { notes });
                      persistAdminRow(signup.email, {
                        status: signup.status,
                        notes,
                      });
                    }}
                  />
                </td>
                <td>
                  {signup.invitedAt
                    ? new Date(signup.invitedAt).toLocaleDateString("en-US", {
                        timeZone: "America/Chicago",
                      })
                    : "-"}
                </td>
                <td>
                  {new Date(signup.updatedAt).toLocaleString("en-US", {
                    timeZone: "America/Chicago",
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <p className="look-field__hint">No signups match these filters yet.</p>
        ) : null}
      </div>
    </div>
  );
}