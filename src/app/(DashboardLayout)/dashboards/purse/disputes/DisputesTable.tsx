"use client";

import { useRouter } from "next/navigation";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import { QueryLink } from "@/app/context/queryNavigation";
import { createColumnHelper } from "@/utils/table";
import { at, ListingCell, naira, Person, QueryLookup, Status } from "../../markets/marketV2Ui";

const STATES = [
  { value: "", label: "Waiting for staff" },
  { value: "open", label: "Waiting for the seller" },
  { value: "seller_replied", label: "Seller replied" },
  { value: "return_check", label: "Check the return" },
  { value: "second_look", label: "Second look asked" },
  { value: "returning", label: "Item being returned" },
  { value: "closed", label: "Closed" },
  { value: "all", label: "All problems" },
];

const DisputesTable = ({ data, page, limit }: { data: IPurseDisputesPage; page: number; limit: number }) => {
  const router = useRouter();
  const col = createColumnHelper<IPurseDispute>();

  const columns = [
    col.display({ id: "listing", header: () => <span>Deal</span>, cell: (i) => <ListingCell listing={i.row.original.listing} href={`/dashboards/purse/disputes/${i.row.original.id}`} /> }),
    col.display({ id: "buyer", header: () => <span>Buyer</span>, cell: (i) => <Person person={i.row.original.buyer} /> }),
    col.display({ id: "seller", header: () => <span>Seller</span>, cell: (i) => <Person person={i.row.original.seller} /> }),
    col.display({
      id: "what",
      header: () => <span>Problem</span>,
      cell: (i) => {
        const d = i.row.original;
        return (
          <div className="text-xs">
            <p className="text-sm">{d.reason_label}</p>
            <p className="text-darklink tabular-nums">{naira(d.amount)} on hold</p>
          </div>
        );
      },
    }),
    col.display({
      id: "stage",
      header: () => <span>Stage</span>,
      cell: (i) => {
        const d = i.row.original;
        return (
          <div className="flex flex-col gap-1 items-start">
            <div className="flex gap-1">
              <Status value={d.stage} />
              {d.overdue && <Status value="failed" label="Past due" />}
            </div>
            <p className="text-[11px] text-darklink">
              {d.stage === "second_look"
                ? `Asked ${at(d.second_look_asked_at)}`
                : d.due_at
                  ? `Due ${at(d.due_at)}`
                  : d.outcome
                    ? `${d.outcome === "refund" ? "Refunded" : "Seller paid"} · ${at(d.decided_at)}`
                    : `Opened ${at(d.created_at)}`}
            </p>
          </div>
        );
      },
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <QueryLink href="?state=seller_replied">
          <KpiCard icon="solar:chat-round-check-linear" value={data.counts.seller_replied} label="Seller replied" tone="bg-lightinfo text-info" />
        </QueryLink>
        <QueryLink href="?state=return_check">
          <KpiCard icon="solar:box-linear" value={data.counts.return_check} label="Check the return" tone="bg-lightwarning text-warning" />
        </QueryLink>
        <QueryLink href="?state=second_look">
          <KpiCard icon="solar:eye-linear" value={data.counts.second_look} label="Second look asked" tone="bg-lighterror text-error" />
        </QueryLink>
        <QueryLink href="?state=open">
          <KpiCard icon="solar:hourglass-linear" value={data.counts.open} label="Waiting for the seller" tone="bg-lightprimary text-primary" />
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
        tableTitle={STATES.find((s) => s.value === (data.state === "waiting" ? "" : data.state))?.label ?? "Problems"}
        filterDropdowns={[{ label: "Stage", key: "state", options: STATES }]}
        extraButtons={<QueryLookup param="user" placeholder="Buyer or seller: username, email or id" />}
        onRowClick={(row: IPurseDispute) => router.push(`/dashboards/purse/disputes/${row.id}`)}
      />
    </div>
  );
};

export default DisputesTable;
