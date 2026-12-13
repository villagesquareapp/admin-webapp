"use client";

import { useEffect, useState } from "react";
import { Spinner } from "flowbite-react";
import ReusableTable from "@/app/components/shared/ReusableTable";
import SidePanel from "@/app/components/shared/SidePanel";
import { createColumnHelper } from "@/utils/table";
import { getUserStrikes } from "@/app/api/market-v2";
import { at, Empty, ListingCell, Person, QueryLookup, Status, words } from "../marketV2Ui";

const STATES = [
  { value: "", label: "Strikes counting" },
  { value: "paused", label: "Paused now" },
  { value: "all", label: "Everyone with a strike" },
];

const ROLES = [
  { value: "", label: "Sellers and bidders" },
  { value: "seller", label: "Sellers" },
  { value: "bidder", label: "Bidders" },
];

const REASONS: Record<string, string> = {
  relisted_removed: "Listed a removed item again",
  auction_cancelled: "Cancelled an auction with bids",
  unpaid: "Didn't pay for a won auction",
};

const PersonStrikes = ({ userId }: { userId: string }) => {
  const [data, setData] = useState<IMarketUserStrikes | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    getUserStrikes(userId).then((res) => {
      if (!live) return;
      if (res?.status && res.data) setData(res.data);
      else setError(res?.message || "Couldn't load the strikes");
    });
    return () => {
      live = false;
    };
  }, [userId]);
  if (error) return <p className="text-sm text-error">{error}</p>;
  if (!data) return <Spinner size="sm" />;
  if (!data.strikes.length) return <Empty text="No strikes" />;
  return (
    <ol className="flex flex-col gap-3">
      {data.strikes.map((k) => (
        <li key={k.id} className="rounded-lg border border-ld p-3 flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Status value={k.counting ? "active" : "closed"} label={k.counting ? "Counting" : k.cleared_at ? "Cleared" : "Expired"} />
            <span className="text-xs font-semibold">{words(k.role)}</span>
            {k.appeal_status && <Status value={k.appeal_status} label={`Appeal ${words(k.appeal_status).toLowerCase()}`} />}
          </div>
          <p className="text-sm">{REASONS[k.reason] ?? words(k.reason)}</p>
          {k.listing && <ListingCell listing={k.listing} />}
          <p className="text-[11px] text-darklink">
            Given {at(k.at)} · {k.cleared_at ? `cleared ${at(k.cleared_at)}` : `clears ${at(k.clears_at)}`}
          </p>
        </li>
      ))}
    </ol>
  );
};

const StrikesTable = ({ data, page, limit }: { data: IMarketStrikesPage; page: number; limit: number }) => {
  const [open, setOpen] = useState<IMarketStrikeRow | null>(null);
  const col = createColumnHelper<IMarketStrikeRow>();

  const columns = [
    col.display({ id: "who", header: () => <span>Person</span>, cell: (i) => <Person person={i.row.original.user} /> }),
    col.display({ id: "role", header: () => <span>As</span>, cell: (i) => <span className="text-sm">{words(i.row.original.role)}</span> }),
    col.display({
      id: "count",
      header: () => <span>Strikes</span>,
      cell: (i) => {
        const r = i.row.original;
        return (
          <span className="text-sm font-semibold tabular-nums">
            {r.count} of {r.of}
            <span className="text-xs text-darklink font-normal"> · {r.ever} ever</span>
          </span>
        );
      },
    }),
    col.display({
      id: "paused",
      header: () => <span>Paused until</span>,
      cell: (i) =>
        i.row.original.paused_until ? <Status value="paused" label={at(i.row.original.paused_until)} /> : <span className="text-xs text-darklink">Not paused</span>,
    }),
    col.display({
      id: "clears",
      header: () => <span>Clears</span>,
      cell: (i) => {
        const r = i.row.original;
        return (
          <div className="text-xs text-darklink">
            <p>Next {at(r.next_clears_at)}</p>
            <p>All clear {at(r.all_clear_at)}</p>
          </div>
        );
      },
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-darklink">
        {data.rules.pause_after} strikes pause that side for {data.rules.pause_days} days; each strike clears after {data.rules.clear_after_days} days.
      </p>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={STATES.find((s) => s.value === (data.state === "active" ? "" : data.state))?.label ?? "Strikes"}
        filterDropdowns={[
          { label: "Show", key: "state", options: STATES },
          { label: "As", key: "role", options: ROLES },
        ]}
        extraButtons={<QueryLookup param="user" placeholder="Username, email or id" />}
        onRowClick={(row: IMarketStrikeRow) => setOpen(row)}
      />
      <SidePanel
        open={!!open}
        onClose={() => setOpen(null)}
        icon="solar:danger-circle-linear"
        title="Strikes"
        subtitle={open?.user ? `${open.user.name ?? ""} @${open.user.username ?? ""}` : undefined}
      >
        {open?.user && <PersonStrikes userId={open.user.uuid} />}
      </SidePanel>
    </div>
  );
};

export default StrikesTable;
