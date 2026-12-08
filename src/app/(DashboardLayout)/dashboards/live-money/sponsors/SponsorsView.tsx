"use client";

import ReusableTable from "@/app/components/shared/ReusableTable";
import { QueryLink } from "@/app/context/queryNavigation";
import { createColumnHelper } from "@/utils/table";
import { PersonCell } from "../../meetings/meetingsUi";
import { at, Chip, coins, handle, LiveLink, QueryLookup, ReceiptLink } from "../livePlayUi";

export type SponsorTab = "offers" | "asks" | "pairs";

const TABS: { key: SponsorTab; label: string }[] = [
  { key: "offers", label: "Offers" },
  { key: "asks", label: "Asks" },
  { key: "pairs", label: "Repeated pairs" },
];

export const SponsorTabs = ({ tab }: { tab: SponsorTab }) => (
  <div className="flex items-center gap-1 border-b border-ld">
    {TABS.map((t) => (
      <QueryLink
        key={t.key}
        href={t.key === "offers" ? "?tab=" : `?tab=${t.key}`}
        className={`px-3 py-2 text-sm font-semibold border-b-2 -mb-px ${
          tab === t.key ? "border-primary text-primary" : "border-transparent text-darklink hover:text-primary"
        }`}
      >
        {t.label}
      </QueryLink>
    ))}
  </div>
);

const OFFER_STATUS = ["open", "accepted", "passed", "used", "withdrawn", "ended"];
const ASK_STATUS = ["pending", "paid", "declined", "expired", "cancelled", "used", "returned"];
const options = (list: string[]) => [{ value: "", label: "Any status" }, ...list.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))];
const FLAGGED = {
  label: "Flagged",
  key: "flagged",
  options: [
    { value: "", label: "Every pair" },
    { value: "yes", label: "Repeated pairs only" },
  ],
};

const lastDays = (data: { window_days: number | null }) => (data.window_days ? `, last ${data.window_days} days` : "");

// pair_times counts the pair's sponsorships in the week up to this offer or ask.
const Pair = ({ s }: { s: ILivePlaySponsorBase }) => (
  <div className="flex flex-col gap-1.5">
    <PersonCell person={s.sponsor} sub={`Sponsor ${handle(s.sponsor)}`} />
    <p className="text-[11px] text-darklink">
      for host {handle(s.host)}
      {s.repeated_pair && (
        <span className="ms-1">
          <Chip label={`${s.pair_times}× that week`} tone="bg-lighterror text-error" />
        </span>
      )}
    </p>
  </div>
);

const Money = ({ s }: { s: ILivePlaySponsorBase }) => (
  <div className="text-xs tabular-nums">
    <p>
      Held <b>{coins(s.held)}</b> · given <b>{coins(s.given)}</b>
    </p>
    <p className="text-darklink">
      10% paid {coins(s.fee_paid)} · returned {coins(s.returned)}
    </p>
  </div>
);

const Toolbar = () => (
  <>
    <QueryLookup param="user" placeholder="Sponsor or host: username, email or id" />
    <QueryLookup param="live" placeholder="Live id" icon="solar:play-stream-linear" />
  </>
);

export const OffersTable = ({
  data,
  message,
  page,
  limit,
}: {
  data: ILivePlaySponsorsPage<ILivePlayOffer> | null;
  message?: string;
  page: number;
  limit: number;
}) => {
  const col = createColumnHelper<ILivePlayOffer>();
  const columns = [
    col.display({ id: "pair", header: () => <span>Sponsor and host</span>, cell: (i) => <Pair s={i.row.original} /> }),
    col.display({ id: "live", header: () => <span>Live</span>, cell: (i) => <LiveLink live={i.row.original.livestream} /> }),
    col.display({
      id: "offer",
      header: () => <span>Offer</span>,
      cell: (i) => {
        const o = i.row.original;
        return (
          <div className="text-xs tabular-nums">
            <p className="text-sm">
              <b>{coins(o.used_coins)}</b> of {coins(o.up_to)} used
            </p>
            <p className="text-darklink">
              {o.uses} use{o.uses === 1 ? "" : "s"}
              {o.open_uses ? ` · ${o.open_uses} still held` : ""}
            </p>
          </div>
        );
      },
    }),
    col.display({ id: "money", header: () => <span>Coins</span>, cell: (i) => <Money s={i.row.original} /> }),
    col.display({
      id: "status",
      header: () => <span>Status</span>,
      cell: (i) => {
        const o = i.row.original;
        return (
          <div className="flex flex-col gap-1 items-start">
            <Chip label={o.status} tone="bg-lightgray text-darklink dark:bg-dark capitalize" />
            <p className="text-[11px] text-darklink">{at(o.created_at)}</p>
          </div>
        );
      },
    }),
    col.display({
      id: "receipts",
      header: () => <span>Receipts</span>,
      cell: (i) => (
        <div className="flex flex-col gap-0.5">
          {i.row.original.receipts.length
            ? i.row.original.receipts.map((r, n) => (
                <ReceiptLink key={r.hold_id} kind={r.kind} id={r.id} label={`${r.kind === "game" ? "Game" : "Fair share"} ${n + 1}`} />
              ))
            : <span className="text-[11px] text-darklink">Not used</span>}
        </div>
      ),
    }),
  ];
  if (!data) return <p className="text-sm text-error">{message || "Couldn't load the offers"}</p>;
  return (
    <ReusableTable
      tableData={data.data}
      columns={columns}
      totalPages={data.last_page || 1}
      currentPage={page}
      pageSize={limit}
      dense
      compactTitle
      tableTitle={`Offers${lastDays(data)} · ${coins(data.total ?? 0)}`}
      filterDropdowns={[{ label: "Status", key: "status", options: options(OFFER_STATUS) }, FLAGGED]}
      extraButtons={<Toolbar />}
    />
  );
};

export const AsksTable = ({
  data,
  message,
  page,
  limit,
}: {
  data: ILivePlaySponsorsPage<ILivePlayAsk> | null;
  message?: string;
  page: number;
  limit: number;
}) => {
  const col = createColumnHelper<ILivePlayAsk>();
  const columns = [
    col.display({ id: "pair", header: () => <span>Sponsor and host</span>, cell: (i) => <Pair s={i.row.original} /> }),
    col.display({ id: "live", header: () => <span>Live</span>, cell: (i) => <LiveLink live={i.row.original.livestream} /> }),
    col.display({
      id: "ask",
      header: () => <span>Ask</span>,
      cell: (i) => {
        const a = i.row.original;
        return (
          <div className="text-xs tabular-nums">
            <p className="text-sm">
              <b>{coins(a.room_coins)}</b> Coins + {coins(a.host_cut)} for the host
            </p>
            <p className="text-darklink">
              For {a.for_kind === "fair_share" ? "Fair share" : a.for_type ? a.for_type.replace(/_/g, " ") : "a game"}
            </p>
          </div>
        );
      },
    }),
    col.display({ id: "money", header: () => <span>Coins</span>, cell: (i) => <Money s={i.row.original} /> }),
    col.display({
      id: "status",
      header: () => <span>Status</span>,
      cell: (i) => {
        const a = i.row.original;
        return (
          <div className="flex flex-col gap-1 items-start">
            <Chip label={a.status} tone="bg-lightgray text-darklink dark:bg-dark capitalize" />
            <p className="text-[11px] text-darklink">{at(a.created_at)}</p>
          </div>
        );
      },
    }),
    col.display({
      id: "receipt",
      header: () => <span>Receipt</span>,
      cell: (i) => {
        const a = i.row.original;
        return a.receipt ? <ReceiptLink kind={a.receipt.kind} id={a.receipt.id} /> : <span className="text-[11px] text-darklink">Not used</span>;
      },
    }),
  ];
  if (!data) return <p className="text-sm text-error">{message || "Couldn't load the asks"}</p>;
  return (
    <ReusableTable
      tableData={data.data}
      columns={columns}
      totalPages={data.last_page || 1}
      currentPage={page}
      pageSize={limit}
      dense
      compactTitle
      tableTitle={`Asks${lastDays(data)} · ${coins(data.total ?? 0)}`}
      filterDropdowns={[{ label: "Status", key: "status", options: options(ASK_STATUS) }, FLAGGED]}
      extraButtons={<Toolbar />}
    />
  );
};

type PairRow = ILivePlayPairs["pairs"][number];

export const PairsTable = ({ data, message }: { data: ILivePlayPairs | null; message?: string }) => {
  const col = createColumnHelper<PairRow>();
  const columns = [
    col.display({ id: "sponsor", header: () => <span>Sponsor</span>, cell: (i) => <PersonCell person={i.row.original.sponsor} /> }),
    col.display({ id: "host", header: () => <span>Host</span>, cell: (i) => <PersonCell person={i.row.original.host} /> }),
    col.display({
      id: "times",
      header: () => <span>Times</span>,
      cell: (i) => (
        <p className="text-sm tabular-nums">
          <b>{i.row.original.times}</b> on {i.row.original.lives} live{i.row.original.lives === 1 ? "" : "s"}
        </p>
      ),
    }),
    col.display({
      id: "coins",
      header: () => <span>Given · 10% paid</span>,
      cell: (i) => (
        <p className="text-sm tabular-nums">
          {coins(i.row.original.given)} · <b>{coins(i.row.original.fee_paid)}</b>
        </p>
      ),
    }),
    col.display({
      id: "when",
      header: () => <span>When</span>,
      cell: (i) => (
        <p className="text-xs text-darklink">
          {at(i.row.original.first_at)} – {at(i.row.original.last_at)}
        </p>
      ),
    }),
    col.display({
      id: "open",
      header: () => <span />,
      cell: (i) => (
        <QueryLink href={`?tab=offers&flagged=yes&user=${encodeURIComponent(i.row.original.sponsor.uuid)}`} className="text-xs font-semibold text-primary">
          Their records
        </QueryLink>
      ),
    }),
  ];
  if (!data) return <p className="text-sm text-error">{message || "Couldn't load the pairs"}</p>;
  return (
    <>
      <p className="text-xs text-darklink">
        The same sponsor and host {data.rule.times} or more times in {data.rule.days} days. The host&apos;s 10% turns a sponsor&apos;s Coins
        into host earnings without a gift, so look at these first.
      </p>
      <ReusableTable
        tableData={data.pairs}
        columns={columns}
        paginated={false}
        dense
        compactTitle
        tableTitle={`Repeated pairs · ${data.pairs.length}`}
      />
    </>
  );
};
