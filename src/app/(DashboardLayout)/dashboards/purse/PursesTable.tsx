"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import { createColumnHelper } from "@/utils/table";
import { at, naira, Person, QueryLookup, Status } from "../markets/marketV2Ui";

const STATUSES = [
  { value: "", label: "Every status" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "setting_up", label: "Setting up" },
  { value: "closed", label: "Closed" },
];

const LEVELS = [
  { value: "", label: "Every level" },
  { value: "0", label: "Level 0" },
  { value: "1", label: "Level 1" },
  { value: "2", label: "Level 2" },
  { value: "3", label: "Level 3" },
];

const PursesTable = ({
  data,
  summary,
  page,
  limit,
}: {
  data: IMarketPage<IPurseRow>;
  summary: IPurseSummary | null;
  page: number;
  limit: number;
}) => {
  const router = useRouter();
  const col = createColumnHelper<IPurseRow>();

  const columns = [
    col.display({
      id: "who",
      header: () => <span>Person</span>,
      cell: (i) => <Person person={i.row.original.user} sub={i.row.original.legal_name ?? undefined} />,
    }),
    col.display({
      id: "status",
      header: () => <span>Status</span>,
      cell: (i) => {
        const p = i.row.original;
        return (
          <div className="flex flex-col items-start gap-1 max-w-[220px]">
            <div className="flex gap-1">
              <Status value={p.status} />
              {p.open_checks > 0 && <Status value="open" label={`${p.open_checks} open check${p.open_checks > 1 ? "s" : ""}`} />}
            </div>
            {p.paused_reason && <p className="text-[11px] text-darklink whitespace-normal">{p.paused_reason}</p>}
          </div>
        );
      },
    }),
    col.display({ id: "level", header: () => <span>Level</span>, cell: (i) => <span className="text-sm">{i.row.original.level}</span> }),
    col.display({
      id: "balance",
      header: () => <span>Available / on hold</span>,
      cell: (i) => {
        const b = i.row.original.balances;
        return (
          <span className="text-sm tabular-nums">
            <span className="font-semibold">{naira(b.available)}</span> <span className="text-darklink">/ {naira(b.held)}</span>
          </span>
        );
      },
    }),
    col.display({
      id: "id",
      header: () => <span>ID</span>,
      cell: (i) => {
        const p = i.row.original;
        return <span className="text-xs text-darklink uppercase">{p.id_type ? `${p.id_type} •••• ${p.id_last4 ?? ""}` : "—"}</span>;
      },
    }),
    col.display({ id: "updated", header: () => <span>Updated</span>, cell: (i) => <span className="text-xs text-darklink">{at(i.row.original.updated_at)}</span> }),
  ];

  return (
    <div className="flex flex-col gap-4">
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          <Link href="/dashboards/purse/verifications">
            <KpiCard icon="solar:user-check-linear" value={summary.work.verifications} label="Checks waiting" tone="bg-lightwarning text-warning" />
          </Link>
          <Link href="/dashboards/purse/disputes">
            <KpiCard icon="solar:chat-round-dots-linear" value={summary.work.disputes} label="Problems to decide" tone="bg-lighterror text-error" />
          </Link>
          <Link href="/dashboards/purse/holds?state=checking">
            <KpiCard icon="solar:shield-warning-linear" value={summary.work.holds_checking} label="Payments on check" tone="bg-lighterror text-error" />
          </Link>
          <Link href="/dashboards/purse/withdrawals?status=failed">
            <KpiCard icon="solar:card-send-linear" value={summary.money.withdrawals_failed} label="Failed withdrawals (30 days)" tone="bg-lightwarning text-warning" />
          </Link>
          <Link href="/dashboards/purse/sent-back">
            <KpiCard icon="solar:undo-left-round-linear" value={summary.money.sending_back} label="Money to send back" tone="bg-lightinfo text-info" />
          </Link>
          <KpiCard icon="solar:lock-keyhole-linear" value={summary.money.on_hold} prefix="₦" label="Money on hold" tone="bg-lightprimary text-primary" />
        </div>
      )}
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={summary ? `Purses · ${summary.purses.active} active, ${summary.purses.paused} paused` : "Purses"}
        filterDropdowns={[
          { label: "Status", key: "status", options: STATUSES },
          { label: "Level", key: "level", options: LEVELS },
        ]}
        extraButtons={<QueryLookup param="user" placeholder="Username, email or id" />}
        onRowClick={(row: IPurseRow) => row.user && router.push(`/dashboards/purse/${row.user.uuid}`)}
      />
    </div>
  );
};

export default PursesTable;
