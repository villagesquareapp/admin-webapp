"use client";

import { useRouter } from "next/navigation";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import { QueryLink } from "@/app/context/queryNavigation";
import { createColumnHelper } from "@/utils/table";
import { ago, at, ListingCell, naira, Person, QueryLookup, Status } from "../marketV2Ui";
import { outcomeText } from "./auctionUi";

const STATES = [
  { value: "", label: "Live (and paused)" },
  { value: "ending_soon", label: "Ending soon" },
  { value: "scheduled", label: "Scheduled" },
  { value: "ended", label: "Ended" },
  { value: "all", label: "All auctions" },
];

const AuctionsTable = ({ data, page, limit }: { data: IMarketAuctionsPage; page: number; limit: number }) => {
  const router = useRouter();
  const col = createColumnHelper<IMarketAuction>();

  const columns = [
    col.display({ id: "listing", header: () => <span>Listing</span>, cell: (i) => <ListingCell listing={i.row.original.listing} href={`/dashboards/markets/auctions/${i.row.original.id}`} /> }),
    col.display({ id: "seller", header: () => <span>Seller</span>, cell: (i) => <Person person={i.row.original.seller} /> }),
    col.display({
      id: "bid",
      header: () => <span>Top bid</span>,
      cell: (i) => {
        const a = i.row.original;
        return (
          <div className="text-xs">
            <p className="text-sm font-semibold tabular-nums">{naira(a.winning_bid ?? a.current_bid ?? a.start_price)}</p>
            <p className="text-darklink">
              {a.bids_count} bids · {a.bidders_count} bidders{a.leader ? ` · @${a.leader.username ?? "?"}` : ""}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "when",
      header: () => <span>Ends</span>,
      cell: (i) => {
        const a = i.row.original;
        return (
          <div className="text-xs text-darklink">
            <p className="text-dark dark:text-white">{at(a.ends_at)}</p>
            <p>{a.status === "scheduled" ? `Starts ${ago(a.starts_at)}` : ago(a.ended_at ?? a.ends_at)}</p>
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
          <div className="flex flex-col items-start gap-1">
            <Status value={a.status} />
            {a.outcome && <span className="text-[11px] text-darklink">{outcomeText(a.outcome)}</span>}
          </div>
        );
      },
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <QueryLink href="?state=">
          <KpiCard icon="solar:hammer-linear" value={data.counts.live} label="Live" tone="bg-lightsuccess text-success" />
        </QueryLink>
        <QueryLink href="?state=ending_soon">
          <KpiCard icon="solar:alarm-linear" value={data.counts.ending_soon} label={`Ending within ${data.ending_soon_minutes} min`} tone="bg-lightwarning text-warning" />
        </QueryLink>
        <QueryLink href="?state=">
          <KpiCard icon="solar:pause-circle-linear" value={data.counts.paused} label="Paused" tone="bg-lighterror text-error" />
        </QueryLink>
        <QueryLink href="?state=scheduled">
          <KpiCard icon="solar:calendar-linear" value={data.counts.scheduled} label="Scheduled" tone="bg-lightinfo text-info" />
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
        tableTitle={STATES.find((s) => s.value === (data.state === "live" ? "" : data.state))?.label ?? "Auctions"}
        filterDropdowns={[{ label: "Show", key: "state", options: STATES }]}
        extraButtons={<QueryLookup param="user" placeholder="Seller or bidder: username, email or id" />}
        onRowClick={(row: IMarketAuction) => router.push(`/dashboards/markets/auctions/${row.id}`)}
      />
    </div>
  );
};

export default AuctionsTable;
