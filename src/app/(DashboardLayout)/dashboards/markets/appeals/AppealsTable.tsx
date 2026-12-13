"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import ReasonModal from "@/app/components/shared/ReasonModal";
import SidePanel from "@/app/components/shared/SidePanel";
import { QueryLink } from "@/app/context/queryNavigation";
import { createColumnHelper } from "@/utils/table";
import { usePermissions } from "@/utils/permissions";
import { decideMarketAppeal } from "@/app/api/market-v2";
import { ActionButton, at, Field, ListingCell, Person, Status, words } from "../marketV2Ui";

const STATUSES = [
  { value: "", label: "Open" },
  { value: "upheld", label: "Upheld" },
  { value: "overturned", label: "Overturned" },
  { value: "all", label: "All appeals" },
];

const SUBJECTS = [
  { value: "", label: "Listings and strikes" },
  { value: "listing", label: "Removed listings" },
  { value: "strike", label: "Strikes" },
];

const REASONS: Record<string, string> = {
  not_prohibited: "It isn't a banned item",
  described_wrongly: "We read it wrongly",
  paid_in_time: "I paid in time",
  not_my_fault: "It wasn't my fault",
  other: "Something else",
};

const What = ({ a }: { a: IMarketAppeal }) =>
  a.subject_type === "listing" ? (
    <ListingCell listing={a.listing} />
  ) : (
    <div className="text-sm">
      <p className="font-medium">{words(a.strike?.role)} strike</p>
      <p className="text-xs text-darklink">{words(a.strike?.reason)}</p>
    </div>
  );

const AppealsTable = ({ data, page, limit }: { data: IMarketAppealsPage; page: number; limit: number }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [open, setOpen] = useState<IMarketAppeal | null>(null);
  const [deciding, setDeciding] = useState<{ appeal: IMarketAppeal; decision: "uphold" | "overturn" } | null>(null);
  const col = createColumnHelper<IMarketAppeal>();
  const canManage = can("content.manage");

  const columns = [
    col.display({ id: "who", header: () => <span>From</span>, cell: (i) => <Person person={i.row.original.user} /> }),
    col.display({ id: "what", header: () => <span>About</span>, cell: (i) => <What a={i.row.original} /> }),
    col.display({
      id: "reason",
      header: () => <span>Their reason</span>,
      cell: (i) => {
        const a = i.row.original;
        return (
          <div className="max-w-[260px] whitespace-normal">
            <p className="text-sm">{REASONS[a.reason] ?? words(a.reason)}</p>
            {a.text && <p className="text-xs text-darklink line-clamp-2">{a.text}</p>}
          </div>
        );
      },
    }),
    col.display({
      id: "status",
      header: () => <span>Status</span>,
      cell: (i) => {
        const a = i.row.original;
        return (
          <div className="flex flex-col gap-1 items-start">
            <div className="flex items-center gap-1">
              <Status value={a.status} />
              {a.overdue && <Status value="failed" label="Reply overdue" />}
            </div>
            <p className="text-[11px] text-darklink">
              {a.status === "open" ? `Reply by ${at(a.reply_by)}` : `${a.decided_by?.name ?? "Staff"} · ${at(a.decided_at)}`}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "actions",
      header: () => <span />,
      cell: (i) => {
        const a = i.row.original;
        return a.status === "open" && canManage ? (
          <div className="flex gap-1.5">
            <ActionButton label="Overturn" tone="success" onClick={() => setDeciding({ appeal: a, decision: "overturn" })} />
            <ActionButton label="Uphold" tone="light" onClick={() => setDeciding({ appeal: a, decision: "uphold" })} />
          </div>
        ) : null;
      },
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <QueryLink href="?status=">
          <KpiCard icon="solar:scale-linear" value={data.counts.open} label="Open appeals" tone="bg-lightwarning text-warning" />
        </QueryLink>
        <KpiCard icon="solar:alarm-linear" value={data.counts.overdue} label="Past the reply date" tone="bg-lighterror text-error" />
      </div>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={`${STATUSES.find((s) => s.value === (data.status === "open" ? "" : data.status))?.label ?? "Appeals"} appeals`}
        filterDropdowns={[
          { label: "Status", key: "status", options: STATUSES },
          { label: "About", key: "subject", options: SUBJECTS },
        ]}
        onRowClick={(row: IMarketAppeal) => setOpen(row)}
      />

      <SidePanel
        open={!!open}
        onClose={() => setOpen(null)}
        icon="solar:scale-linear"
        title="Appeal"
        subtitle={open ? `${open.user?.name ?? "Someone"} · ${at(open.created_at)}` : undefined}
      >
        {open && (
          <div className="flex flex-col gap-4">
            <What a={open} />
            {open.listing && (
              <div>
                <Field label="Removed">{at(open.listing.removed_at)}</Field>
                <Field label="Removed by">{open.listing.removed_by?.name ?? "—"}</Field>
                <Field label="Reason we sent">{open.listing.removed_reason ?? "—"}</Field>
              </div>
            )}
            {open.strike && (
              <div>
                <Field label="Strike given">{at(open.strike.at)}</Field>
                <Field label="Clears">{at(open.strike.clears_at)}</Field>
              </div>
            )}
            <div>
              <p className="text-xs text-darklink mb-1">Their appeal: {REASONS[open.reason] ?? words(open.reason)}</p>
              <p className="text-sm whitespace-pre-wrap">{open.text || "No text."}</p>
            </div>
            {open.attachments.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {open.attachments.map((f, i) => (
                  <a key={i} href={f.url} target="_blank" rel="noreferrer noopener" className="aspect-square rounded-lg overflow-hidden bg-lightgray dark:bg-dark">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.thumbnail || f.url} alt="" className="size-full object-cover" />
                  </a>
                ))}
              </div>
            )}
            <div>
              <Field label="Status">
                <Status value={open.status} />
              </Field>
              <Field label="Reply by">{at(open.reply_by)}</Field>
              {open.decision_note && <Field label="Our answer">{open.decision_note}</Field>}
            </div>
            {open.status === "open" && canManage && (
              <div className="flex gap-2">
                <ActionButton label="Overturn" tone="success" onClick={() => setDeciding({ appeal: open, decision: "overturn" })} />
                <ActionButton label="Uphold" tone="light" onClick={() => setDeciding({ appeal: open, decision: "uphold" })} />
              </div>
            )}
          </div>
        )}
      </SidePanel>

      <ReasonModal
        open={!!deciding}
        title={deciding?.decision === "overturn" ? "Overturn this appeal?" : "Uphold the decision?"}
        text={
          deciding?.decision === "overturn"
            ? deciding.appeal.subject_type === "listing"
              ? "The listing goes back up and the seller is told."
              : "The strike is cleared and the person is told."
            : "The decision stands and the person is told."
        }
        color={deciding?.decision === "overturn" ? "success" : "primary"}
        icon="solar:scale-bold-duotone"
        confirmLabel={deciding?.decision === "overturn" ? "Overturn" : "Uphold"}
        optionalReason
        placeholder="Note sent with the answer (optional)"
        onClose={() => setDeciding(null)}
        onConfirm={async (note) => {
          if (!deciding) return;
          const res = await decideMarketAppeal(deciding.appeal.id, deciding.decision, note || undefined);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't answer the appeal");
            return false;
          }
          toast.success(deciding.decision === "overturn" ? "Appeal overturned" : "Decision upheld");
          setOpen(null);
          router.refresh();
        }}
      />
    </div>
  );
};

export default AppealsTable;
