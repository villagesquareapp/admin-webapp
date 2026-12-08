"use client";

import { useState } from "react";
import ReusableTable from "@/app/components/shared/ReusableTable";
import { createColumnHelper } from "@/utils/table";
import { usePermissions } from "@/utils/permissions";
import { PersonCell } from "../../meetings/meetingsUi";
import { ReverseModal } from "../payoutParts";
import { at, AWARD_STATUS, CANCEL_REASON, Chip, coins, handle, HOW_LABEL, LiveLink, QueryLookup, ReceiptLink } from "../livePlayUi";

const STATUS = [
  { value: "", label: "Any status" },
  { value: "paid", label: "Paid" },
  { value: "decided", label: "Not paid yet" },
  { value: "cancelled", label: "Not paid" },
];
const REVERSED = [
  { value: "", label: "Reversed or not" },
  { value: "yes", label: "Reversed only" },
];

const PayoutsTable = ({
  data,
  message,
  page,
  limit,
}: {
  data: ILivePlayPayoutsPage | null;
  message?: string;
  page: number;
  limit: number;
}) => {
  const { can } = usePermissions();
  const [reversing, setReversing] = useState<ILivePlayAward | null>(null);
  const col = createColumnHelper<ILivePlayAward>();
  const canReverse = can("finance.manage");

  const columns = [
    col.display({
      id: "winner",
      header: () => <span>Winner</span>,
      cell: (i) => <PersonCell person={i.row.original.winner} />,
    }),
    col.display({
      id: "prize",
      header: () => <span>Prize</span>,
      cell: (i) => {
        const a = i.row.original;
        return (
          <div className="text-sm">
            <p className="font-semibold tabular-nums">
              {a.prize_kind === "gift" ? `${a.quantity ?? 1} × ${a.gift?.name ?? "gift"}` : `${coins(a.coins)} Coins`}
            </p>
            <p className="text-[11px] text-darklink">
              {a.prize_kind === "gift" ? `${coins(a.cowries)} Cowries · worth ${coins(a.coins)} Coins` : "Coins"} ·{" "}
              {HOW_LABEL[a.how] ?? a.how}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "from",
      header: () => <span>From</span>,
      cell: (i) => {
        const a = i.row.original;
        return (
          <div className="min-w-0">
            <p className="text-xs">Paid by {handle(a.payer)}</p>
            <LiveLink live={a.livestream} />
            <div>
              <ReceiptLink kind={a.kind} id={a.source_id} />
            </div>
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
            <Chip {...(AWARD_STATUS[a.status] ?? { label: a.status, tone: "" })} />
            <p className="text-[11px] text-darklink">
              {a.status === "paid" ? at(a.paid_at) : a.cancel_reason ? CANCEL_REASON[a.cancel_reason] ?? a.cancel_reason : at(a.created_at)}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "reversal",
      header: () => <span>Reversal (wanted / taken)</span>,
      cell: (i) => {
        const a = i.row.original;
        if (a.reversal) {
          const unit = a.reversal.currency === "vs_coin" ? "Coins" : "Cowries";
          return (
            <div className="text-xs max-w-[240px] whitespace-normal">
              <p className="font-semibold tabular-nums">
                {coins(a.reversal.wanted)} / {coins(a.reversal.taken)} {unit}
              </p>
              <p className="text-darklink">
                {a.reversal.by?.name ?? "Staff"}, {at(a.reversal.created_at)}: {a.reversal.reason}
              </p>
              <p className="text-darklink">Already reversed; it can&apos;t be reversed again.</p>
            </div>
          );
        }
        return a.can_reverse && canReverse ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setReversing(a);
            }}
            className="text-xs font-semibold text-error border border-error/40 px-2.5 py-1 rounded-md whitespace-nowrap"
          >
            Reverse payout
          </button>
        ) : (
          <span className="text-[11px] text-darklink">{a.status === "paid" ? "—" : "Only paid prizes"}</span>
        );
      },
    }),
  ];

  if (!data) return <p className="text-sm text-error">{message || "Couldn't load the payouts"}</p>;

  return (
    <>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={
          data.user
            ? `Payouts won or paid by ${handle(data.user)}`
            : data.window_days
              ? `Payouts, last ${data.window_days} days`
              : "Payouts"
        }
        filterDropdowns={[
          { label: "Status", key: "status", options: STATUS },
          { label: "Reversed", key: "reversed", options: REVERSED },
        ]}
        extraButtons={
          <>
            <QueryLookup param="user" placeholder="Winner or payer: username, email or id" />
            <QueryLookup param="live" placeholder="Live id" icon="solar:play-stream-linear" />
          </>
        }
      />
      <ReverseModal award={reversing} onClose={() => setReversing(null)} onDone={() => setReversing(null)} />
    </>
  );
};

export default PayoutsTable;
