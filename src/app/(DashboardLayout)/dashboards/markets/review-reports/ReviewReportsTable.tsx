"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import ReasonModal from "@/app/components/shared/ReasonModal";
import SidePanel from "@/app/components/shared/SidePanel";
import { createColumnHelper } from "@/utils/table";
import { usePermissions } from "@/utils/permissions";
import { hideReportedReview, keepReportedReview } from "@/app/api/market-v2";
import { ActionButton, at, Field, ListingCell, Person, Status, words } from "../marketV2Ui";

const STATUSES = [
  { value: "", label: "Open reports" },
  { value: "removed", label: "Review hidden" },
  { value: "kept", label: "Review kept" },
  { value: "all", label: "All reports" },
];

const Stars = ({ rating }: { rating: number }) => (
  <span className="inline-flex items-center gap-0.5 text-warning">
    {Array.from({ length: 5 }, (_, i) => (
      <Icon key={i} icon={i < Math.round(rating) ? "solar:star-bold" : "solar:star-linear"} height={13} />
    ))}
  </span>
);

const ReviewReportsTable = ({ data, page, limit }: { data: IMarketReviewReportsPage; page: number; limit: number }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [open, setOpen] = useState<IMarketReviewReport | null>(null);
  const [acting, setActing] = useState<{ report: IMarketReviewReport; action: "hide" | "keep" } | null>(null);
  const col = createColumnHelper<IMarketReviewReport>();
  const canManage = can("reports.manage");

  const actions = (r: IMarketReviewReport) =>
    r.status === "open" && canManage ? (
      <div className="flex gap-1.5">
        <ActionButton label="Hide review" tone="error" onClick={() => setActing({ report: r, action: "hide" })} />
        <ActionButton label="Keep" tone="light" onClick={() => setActing({ report: r, action: "keep" })} />
      </div>
    ) : null;

  const columns = [
    col.display({
      id: "review",
      header: () => <span>Review</span>,
      cell: (i) => {
        const r = i.row.original.review;
        return (
          <div className="max-w-[300px] whitespace-normal">
            <div className="flex items-center gap-2">
              <Stars rating={r.rating} />
              {!r.visible && <Status value="removed" label="Hidden" />}
            </div>
            <p className="text-sm line-clamp-2">{r.comment || "No text"}</p>
            <p className="text-[11px] text-darklink">
              by @{r.reviewer?.username ?? "—"} about @{r.about?.username ?? "—"}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "reason",
      header: () => <span>Report</span>,
      cell: (i) => {
        const r = i.row.original;
        return (
          <div className="max-w-[240px] whitespace-normal">
            <p className="text-sm line-clamp-2">{r.reason}</p>
            <p className="text-[11px] text-darklink">
              @{r.reporter?.username ?? "—"} · {at(r.created_at)}
              {r.reports_count > 1 ? ` · ${r.reports_count} reports on this review` : ""}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "status",
      header: () => <span>Status</span>,
      cell: (i) => {
        const r = i.row.original;
        return (
          <div className="flex flex-col gap-1 items-start">
            <div className="flex gap-1">
              <Status value={r.status} label={r.status === "removed" ? "Hidden" : undefined} />
              {r.overdue && <Status value="failed" label="Reply overdue" />}
            </div>
            <p className="text-[11px] text-darklink">
              {r.status === "open" ? `Reply by ${at(r.reply_by)}` : `${r.resolved_by?.name ?? "Staff"} · ${at(r.resolved_at)}`}
            </p>
          </div>
        );
      },
    }),
    col.display({ id: "actions", header: () => <span />, cell: (i) => actions(i.row.original) }),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard icon="solar:flag-linear" value={data.counts.open} label="Open reports" tone="bg-lightwarning text-warning" />
      </div>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={STATUSES.find((s) => s.value === (data.status === "open" ? "" : data.status))?.label ?? "Reports"}
        filterDropdowns={[{ label: "Status", key: "status", options: STATUSES }]}
        onRowClick={(row: IMarketReviewReport) => setOpen(row)}
      />

      <SidePanel open={!!open} onClose={() => setOpen(null)} icon="solar:star-linear" title="Reported review" subtitle={open ? at(open.review.created_at) : undefined}>
        {open && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Stars rating={open.review.rating} />
              {open.review.confirmed && <Status value="active" label="Confirmed sale" />}
              {!open.review.visible && <Status value="removed" label="Hidden" />}
            </div>
            <p className="text-sm whitespace-pre-wrap">{open.review.comment || "No text."}</p>
            {open.review.reply && <p className="text-xs text-darklink whitespace-pre-wrap">Reply: {open.review.reply}</p>}
            <div>
              <p className="text-xs text-darklink mb-1">Written by ({words(open.review.reviewer_role)})</p>
              <Person person={open.review.reviewer} />
            </div>
            <div>
              <p className="text-xs text-darklink mb-1">About</p>
              <Person person={open.review.about} />
            </div>
            {open.review.listing && <ListingCell listing={open.review.listing} />}
            <div>
              <Field label="Reported by">@{open.reporter?.username ?? "—"}</Field>
              <Field label="Why">{open.reason}</Field>
              <Field label="Reports on this review">{open.reports_count}</Field>
            </div>
            {actions(open)}
          </div>
        )}
      </SidePanel>

      <ReasonModal
        open={!!acting}
        title={acting?.action === "hide" ? "Hide this review?" : "Keep this review?"}
        text={
          acting?.action === "hide"
            ? "It no longer shows on the store or profile. Every open report on it closes."
            : "It stays up. Every open report on it closes."
        }
        color={acting?.action === "hide" ? "failure" : "primary"}
        confirmLabel={acting?.action === "hide" ? "Hide review" : "Keep review"}
        optionalReason={acting?.action === "keep"}
        onClose={() => setActing(null)}
        onConfirm={async (reason) => {
          if (!acting) return;
          const res =
            acting.action === "hide"
              ? await hideReportedReview(acting.report.id, reason)
              : await keepReportedReview(acting.report.id, reason || undefined);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't update the report");
            return false;
          }
          toast.success(acting.action === "hide" ? "Review hidden" : "Review kept");
          setOpen(null);
          router.refresh();
        }}
      />
    </div>
  );
};

export default ReviewReportsTable;
