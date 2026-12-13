"use client";

import { useState } from "react";
import { toast } from "sonner";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import ReasonModal from "@/app/components/shared/ReasonModal";
import { QueryLink } from "@/app/context/queryNavigation";
import { createColumnHelper } from "@/utils/table";
import { usePermissions } from "@/utils/permissions";
import { returnGiveawayHold } from "@/app/api/live-play";
import { PersonCell } from "../../meetings/meetingsUi";
import { at, Chip, coins, handle, HOLD_STATUS, LiveLink, QueryLookup, ReceiptLink } from "../livePlayUi";

const STATES = [
  { value: "", label: "Open holds" },
  { value: "stuck", label: "Stuck (live ended)" },
  { value: "returned", label: "Returned by staff" },
  { value: "settled", label: "Settled" },
  { value: "all", label: "All holds" },
];

const SOURCE: Record<string, string> = {
  game: "Game",
  share_out: "Fair share",
  sponsor_request: "Sponsor ask",
};

const HoldsTable = ({
  data,
  message,
  page,
  limit,
}: {
  data: ILivePlayHoldsPage | null;
  message?: string;
  page: number;
  limit: number;
}) => {
  const { can } = usePermissions();
  const [returning, setReturning] = useState<ILivePlayHold | null>(null);
  const col = createColumnHelper<ILivePlayHold>();
  const canReturn = can("finance.manage");

  const columns = [
    col.display({
      id: "payer",
      header: () => <span>Payer</span>,
      cell: (i) => {
        const h = i.row.original;
        return <PersonCell person={h.payer} sub={`${handle(h.payer)}${h.is_sponsor ? " · sponsor" : ""}`} />;
      },
    }),
    col.display({
      id: "live",
      header: () => <span>Live</span>,
      cell: (i) => {
        const h = i.row.original;
        return (
          <div className="min-w-0">
            <LiveLink live={h.livestream} />
            <p className="text-[11px] text-darklink">
              Host {handle(h.host)}
              {h.livestream.status ? ` · ${h.livestream.status}` : ""}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "for",
      header: () => <span>For</span>,
      cell: (i) => {
        const h = i.row.original;
        return (
          <div className="flex flex-col gap-0.5">
            <span className="text-sm">{SOURCE[h.source] ?? h.source}</span>
            {h.receipt && <ReceiptLink kind={h.receipt.kind} id={h.receipt.id} />}
          </div>
        );
      },
    }),
    col.display({
      id: "coins",
      header: () => <span>Held / given / returned</span>,
      cell: (i) => {
        const h = i.row.original;
        return (
          <div className="text-xs tabular-nums">
            <p className="text-sm font-semibold">
              {coins(h.held)} · {coins(h.given)} · {coins(h.returned)}
            </p>
            <p className="text-darklink">
              {h.sponsor_fee_held ? `10% held ${coins(h.sponsor_fee_held)}` : ""}
              {h.sponsor_fee ? ` · paid ${coins(h.sponsor_fee)}` : ""}
              {h.unpaid ? ` · ${h.unpaid} prizes unpaid` : ""}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "status",
      header: () => <span>Status</span>,
      cell: (i) => {
        const h = i.row.original;
        return (
          <div className="flex flex-col gap-1 items-start">
            <div className="flex items-center gap-1">
              <Chip {...(HOLD_STATUS[h.status] ?? { label: h.status, tone: "" })} />
              {h.stuck && <Chip label="Stuck" tone="bg-lighterror text-error" />}
            </div>
            <p className="text-[11px] text-darklink">
              {h.status === "held" ? `Since ${at(h.created_at)}` : `${at(h.settled_at)}${h.outcome ? ` · ${h.outcome.replace(/_/g, " ")}` : ""}`}
            </p>
            {h.returned_by && (
              <p className="text-[11px] text-darklink max-w-[220px] whitespace-normal">
                {h.returned_by.name ?? "Staff"}: {h.return_reason}
              </p>
            )}
          </div>
        );
      },
    }),
    col.display({
      id: "action",
      header: () => <span />,
      cell: (i) => {
        const h = i.row.original;
        return h.can_return && canReturn ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setReturning(h);
            }}
            className="text-xs font-semibold bg-error text-white px-3 py-1.5 rounded-md whitespace-nowrap"
          >
            Return this hold
          </button>
        ) : null;
      },
    }),
  ];

  if (!data) {
    return <p className="text-sm text-error">{message || "Couldn't load the holds"}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <QueryLink href="?state=">
          <KpiCard icon="solar:lock-keyhole-linear" value={data.summary.open.count} label="Open holds" tone="bg-lightwarning text-warning" />
        </QueryLink>
        <KpiCard icon="solar:dollar-minimalistic-linear" value={data.summary.open.coins} label="Coins held now" tone="bg-lightprimary text-primary" />
        <QueryLink href="?state=stuck">
          <KpiCard
            icon="solar:danger-triangle-linear"
            value={data.summary.stuck.count}
            label="Stuck (live ended)"
            tone="bg-lighterror text-error"
            extra={data.summary.stuck.oldest_at ? <span className="text-darklink">Oldest {at(data.summary.stuck.oldest_at)}</span> : undefined}
          />
        </QueryLink>
        <KpiCard icon="solar:dollar-minimalistic-linear" value={data.summary.stuck.coins} label="Coins stuck" tone="bg-lighterror text-error" />
      </div>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={`${STATES.find((s) => s.value === (data.state === "open" ? "" : data.state))?.label ?? "Holds"}${
          data.window_days ? `, last ${data.window_days} days` : ""
        }`}
        filterDropdowns={[{ label: "State", key: "state", options: STATES }]}
        extraButtons={
          <>
            <QueryLookup param="user" placeholder="Payer or host: username, email or id" />
            <QueryLookup param="live" placeholder="Live id" icon="solar:play-stream-linear" />
          </>
        }
      />
      <ReasonModal
        open={!!returning}
        title="Return this hold?"
        subject={returning ? `${coins(returning.held)} Coins from ${handle(returning.payer)}` : undefined}
        text="Prizes decided but not paid are cancelled, the rest goes back to the payer with no sponsor fee, and a game or Fair share still running on it stops."
        confirmLabel="Return hold"
        maxLength={200}
        onClose={() => setReturning(null)}
        onConfirm={async (reason) => {
          if (!returning) return;
          const res = await returnGiveawayHold(returning.id, reason);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't return the hold");
            return false;
          }
          toast.success(res.data?.returned_now === false ? "It had already settled" : "Hold returned to the payer");
        }}
      />
    </div>
  );
};

export default HoldsTable;
