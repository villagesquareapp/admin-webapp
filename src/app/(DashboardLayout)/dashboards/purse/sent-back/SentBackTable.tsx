"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import ReasonModal from "@/app/components/shared/ReasonModal";
import { createColumnHelper } from "@/utils/table";
import { usePermissions } from "@/utils/permissions";
import { markPurseSentBack } from "@/app/api/purse";
import { ActionButton, ago, at, naira, Person, QueryLookup, Status, words } from "../../markets/marketV2Ui";

const STATUSES = [
  { value: "", label: "Waiting to go back" },
  { value: "returned", label: "Sent back" },
  { value: "completed", label: "Added" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "all", label: "All money added" },
];

const SentBackTable = ({ data, page, limit }: { data: IPurseTopupsPage; page: number; limit: number }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [marking, setMarking] = useState<IPurseTopup | null>(null);
  const col = createColumnHelper<IPurseTopup>();
  const canManage = can("finance.manage");

  const columns = [
    col.display({ id: "who", header: () => <span>Purse of</span>, cell: (i) => <Person person={i.row.original.user ?? null} sub={i.row.original.legal_name ?? undefined} /> }),
    col.display({
      id: "payer",
      header: () => <span>Paid by</span>,
      cell: (i) => {
        const t = i.row.original;
        return (
          <div className="text-xs">
            <p className="text-sm">{t.payer_name ?? (t.card_last4 ? `Card •••• ${t.card_last4}` : "—")}</p>
            {t.name_matches === false && <p className="text-error">Name doesn't match the Purse</p>}
            {t.provider_ref && <p className="text-darklink">Ref {t.provider_ref}</p>}
          </div>
        );
      },
    }),
    col.display({
      id: "amount",
      header: () => <span>Amount</span>,
      cell: (i) => (
        <div className="text-xs">
          <p className="text-sm font-semibold tabular-nums">{naira(i.row.original.amount)}</p>
          <p className="text-darklink">{words(i.row.original.method)}</p>
        </div>
      ),
    }),
    col.display({
      id: "status",
      header: () => <span>Status</span>,
      cell: (i) => {
        const t = i.row.original;
        return (
          <div className="flex flex-col items-start gap-0.5">
            <Status value={t.status} label={t.status === "returned" ? "Sent back" : undefined} />
            <span className="text-[11px] text-darklink">
              Came in {at(t.created_at)} ({ago(t.created_at)})
              {t.completed_at ? ` · done ${at(t.completed_at)}` : ""}
            </span>
          </div>
        );
      },
    }),
    col.display({
      id: "actions",
      header: () => <span />,
      cell: (i) =>
        i.row.original.status === "sending_back" && canManage ? (
          <ActionButton label="Mark sent back" tone="primary" onClick={() => setMarking(i.row.original)} />
        ) : null,
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard icon="solar:undo-left-round-linear" value={data.counts.sending_back} label="Waiting to go back" tone="bg-lightwarning text-warning" />
        <KpiCard icon="solar:wallet-linear" value={data.counts.amount} prefix="₦" label="Amount to send back" tone="bg-lightprimary text-primary" />
      </div>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={STATUSES.find((s) => s.value === (data.status === "sending_back" ? "" : data.status))?.label ?? "Money added"}
        filterDropdowns={[{ label: "Status", key: "status", options: STATUSES }]}
        extraButtons={<QueryLookup param="user" placeholder="Username, email or id" />}
      />
      <ReasonModal
        open={!!marking}
        title="Mark as sent back?"
        subject={marking ? `${naira(marking.amount)} to ${marking.payer_name ?? "the payer"}` : undefined}
        text="Only once the payment partner has sent the money back to the payer."
        color="primary"
        icon="solar:undo-left-round-bold-duotone"
        confirmLabel="Mark sent back"
        needsReason={false}
        onClose={() => setMarking(null)}
        onConfirm={async () => {
          if (!marking) return;
          const res = await markPurseSentBack(marking.id);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't mark it");
            return false;
          }
          toast.success("Marked as sent back");
          router.refresh();
        }}
      />
    </div>
  );
};

export default SentBackTable;
