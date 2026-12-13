"use client";

import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import { QueryLink } from "@/app/context/queryNavigation";
import { createColumnHelper } from "@/utils/table";
import { at, naira, Person, QueryLookup, Status, words } from "../../markets/marketV2Ui";

const STATUSES = [
  { value: "", label: "All withdrawals" },
  { value: "pending", label: "Pending" },
  { value: "sending", label: "Sending" },
  { value: "sent", label: "Sent" },
  { value: "failed", label: "Failed" },
  { value: "returned", label: "Returned" },
];

const WithdrawalsTable = ({ data, page, limit }: { data: IPurseWithdrawalsPage; page: number; limit: number }) => {
  const col = createColumnHelper<IPurseWithdrawal>();
  const columns = [
    col.display({ id: "who", header: () => <span>Person</span>, cell: (i) => <Person person={i.row.original.user} /> }),
    col.display({
      id: "amount",
      header: () => <span>Amount</span>,
      cell: (i) => {
        const w = i.row.original;
        return (
          <div className="text-xs">
            <p className="text-sm font-semibold tabular-nums">{naira(w.amount)}</p>
            <p className="text-darklink">fee {naira(w.fee)}</p>
          </div>
        );
      },
    }),
    col.display({
      id: "to",
      header: () => <span>To</span>,
      cell: (i) => {
        const w = i.row.original;
        return w.bank ? (
          <div className="text-xs">
            <p className="text-sm">{w.bank.name}</p>
            <p className="text-darklink">
              {w.bank.account_number} · {w.bank.account_name}
            </p>
          </div>
        ) : (
          <span className="text-xs text-darklink">{words(w.method)}</span>
        );
      },
    }),
    col.display({
      id: "status",
      header: () => <span>Status</span>,
      cell: (i) => {
        const w = i.row.original;
        return (
          <div className="flex flex-col items-start gap-0.5 max-w-[260px]">
            <Status value={w.status} />
            {w.failure && <span className="text-[11px] text-error whitespace-normal">{w.failure}</span>}
            {w.provider_ref && <span className="text-[11px] text-darklink">Ref {w.provider_ref}</span>}
          </div>
        );
      },
    }),
    col.display({
      id: "when",
      header: () => <span>When</span>,
      cell: (i) => {
        const w = i.row.original;
        return (
          <div className="text-xs text-darklink">
            <p>Asked {at(w.created_at)}</p>
            {w.sent_at && <p>Sent {at(w.sent_at)}</p>}
          </div>
        );
      },
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <QueryLink href="?status=pending">
          <KpiCard icon="solar:hourglass-linear" value={data.counts.pending} label="Pending" tone="bg-lightwarning text-warning" />
        </QueryLink>
        <QueryLink href="?status=sending">
          <KpiCard icon="solar:card-send-linear" value={data.counts.sending} label="Sending" tone="bg-lightinfo text-info" />
        </QueryLink>
        <QueryLink href="?status=failed">
          <KpiCard icon="solar:danger-triangle-linear" value={data.counts.failed_30d} label="Failed (30 days)" tone="bg-lighterror text-error" />
        </QueryLink>
      </div>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle="Withdrawals"
        filterDropdowns={[{ label: "Status", key: "status", options: STATUSES }]}
        extraButtons={<QueryLookup param="user" placeholder="Username, email or id" />}
      />
    </div>
  );
};

export default WithdrawalsTable;
