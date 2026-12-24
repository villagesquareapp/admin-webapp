"use client";

import { useRouter } from "next/navigation";
import ReusableTable from "@/app/components/shared/ReusableTable";
import { createColumnHelper } from "@/utils/table";
import { PersonCell } from "../../meetings/meetingsUi";
import { at, Chip, coins, handle, kindText, LiveLink, QueryLookup, receiptHref, StateChip } from "../livePlayUi";

const ReceiptsByPerson = ({
  data,
  message,
  page,
  limit,
}: {
  data: ILivePlayPersonReceipts | null;
  message?: string;
  page: number;
  limit: number;
}) => {
  const router = useRouter();
  const col = createColumnHelper<ILivePlayPersonReceipt>();
  const columns = [
    col.display({
      id: "what",
      header: () => <span>Game or Fair share</span>,
      cell: (i) => {
        const r = i.row.original;
        return (
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold">{kindText(r)}</p>
            <div className="flex items-center gap-1.5">
              <StateChip state={r.state} />
              <span className="text-[11px] text-darklink">{at(r.created_at)}</span>
            </div>
          </div>
        );
      },
    }),
    col.display({
      id: "live",
      header: () => <span>Live</span>,
      cell: (i) => (
        <div>
          <LiveLink live={i.row.original.livestream} />
          <p className="text-[11px] text-darklink">Host {handle(i.row.original.host)}</p>
        </div>
      ),
    }),
    col.display({
      id: "answered",
      header: () => <span>Answered</span>,
      cell: (i) => (
        <p className="text-sm tabular-nums">
          {i.row.original.answered} · {i.row.original.right} right
        </p>
      ),
    }),
    col.display({
      id: "won",
      header: () => <span>Won</span>,
      cell: (i) => {
        const r = i.row.original;
        if (!r.won && !r.cancelled) return <span className="text-xs text-darklink">Nothing</span>;
        return (
          <div className="text-xs tabular-nums">
            <p className="text-sm font-semibold">
              {r.won_coins ? `${coins(r.won_coins)} Coins` : ""}
              {r.won_coins && r.won_cowries ? " · " : ""}
              {r.won_cowries ? `${coins(r.won_cowries)} Cowries` : ""}
              {!r.won_coins && !r.won_cowries ? `${r.won} place${r.won === 1 ? "" : "s"}` : ""}
            </p>
            <p className="text-darklink">
              {r.paid} paid{r.won - r.paid > 0 ? ` · ${r.won - r.paid} waiting` : ""}
              {r.cancelled ? ` · ${r.cancelled} not paid` : ""}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "open",
      header: () => <span />,
      cell: () => <Chip label="Receipt" tone="bg-lightprimary text-primary" />,
    }),
  ];

  return (
    <div className="flex flex-col gap-3">
      {data?.user && (
        <div className="flex items-center gap-3">
          <PersonCell person={data.user} />
        </div>
      )}
      {!data && message && <p className="text-sm text-error">{message}</p>}
      <ReusableTable
        tableData={data?.data ?? []}
        columns={columns}
        totalPages={data?.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={data ? `Games and Fair shares · ${coins(data.total ?? 0)}` : "Look up a person"}
        onRowClick={(r: ILivePlayPersonReceipt) => router.push(receiptHref(r.kind, r.id))}
        extraButtons={<QueryLookup param="user" placeholder="Username, email or user id" />}
      />
    </div>
  );
};

export default ReceiptsByPerson;
