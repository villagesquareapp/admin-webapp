"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { TextInput } from "flowbite-react";
import { Icon } from "@iconify/react";
import { format, parseISO } from "date-fns";
import { Button } from "@/app/components/shared/Button";
import { useQueryNavigation } from "@/app/context/queryNavigation";

export const GAME_LABEL: Record<string, string> = {
  trivia: "Trivia",
  lyric: "Finish the lyric",
  guess_price: "Guess the price",
  hot_seat: "Hot seat",
  alo: "Àlọ́ night",
  palaver: "Palaver",
};

export const MODE_LABEL: Record<string, string> = {
  first_right: "First right",
  i_pick: "I pick",
  no_question: "No question",
};

export const STATE: Record<LivePlayState, { label: string; tone: string }> = {
  running: { label: "Running", tone: "bg-lightsuccess text-success" },
  picking: { label: "Picking", tone: "bg-lightinfo text-info" },
  settled: { label: "Settled", tone: "bg-lightgray text-darklink dark:bg-dark" },
  ended_early: { label: "Ended early", tone: "bg-lightwarning text-warning" },
  live_ended: { label: "Live ended", tone: "bg-lightwarning text-warning" },
};

export const HOLD_STATUS: Record<string, { label: string; tone: string }> = {
  held: { label: "Held", tone: "bg-lightwarning text-warning" },
  settled: { label: "Settled", tone: "bg-lightsuccess text-success" },
  returned: { label: "Returned by staff", tone: "bg-lightinfo text-info" },
};

export const AWARD_STATUS: Record<string, { label: string; tone: string }> = {
  decided: { label: "Not paid yet", tone: "bg-lightwarning text-warning" },
  paid: { label: "Paid", tone: "bg-lightsuccess text-success" },
  cancelled: { label: "Not paid", tone: "bg-lighterror text-error" },
};

// Why a prize wasn't paid (the main API's cancel reasons).
export const CANCEL_REASON: Record<string, string> = {
  staff_return: "Staff returned the hold",
  hold_closed: "Hold closed first",
  hold_short: "Hold ran short",
  frozen: "Wallet frozen",
  no_wallet: "No wallet",
  restricted: "Restricted",
  removed: "Removed from the live",
  blocked: "Blocked by the payer",
  at_limit: "At limit",
};

export const HOW_LABEL: Record<string, string> = {
  first_right: "First right",
  picked: "Picked",
  no_question: "No question",
  hot_seat: "Hot seat pot",
};

export const END_REASON: Record<string, string> = {
  finished: "Played to the end",
  ended_early: "Host ended it early",
  live_ended: "The live ended",
  not_picked: "Nobody picked",
  staff: "Staff stopped it",
  stopped: "Stopped",
};

export const coins = (n?: number | null) => (n ?? 0).toLocaleString("en-US", { maximumFractionDigits: 2 });

export const at = (iso?: string | null, pattern = "MMM d, h:mm a") => {
  if (!iso) return "—";
  try {
    return format(parseISO(iso), pattern);
  } catch {
    return iso;
  }
};

export const seconds = (ms?: number | null) => (ms == null ? "—" : `+${(ms / 1000).toFixed(1)} s`);

export const handle = (p?: Partial<ILivestreamPerson> | null) =>
  p?.username ? `@${p.username}` : p?.name || p?.uuid?.slice(0, 8) || "Unknown";

export const Chip = ({ label, tone }: { label: string; tone: string }) => (
  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${tone}`}>{label}</span>
);

export const StateChip = ({ state }: { state?: LivePlayState | null }) =>
  state ? <Chip {...(STATE[state] ?? { label: state, tone: STATE.settled.tone })} /> : null;

// "5 × Rose each", "100 Coins each" or "Bragging rights".
export const prizeText = (p?: ILivePlayPrize | null) => {
  if (!p || p.kind === "none") return "Bragging rights";
  if (p.kind === "gift") return `${p.quantity_each ?? 1} × ${p.gift?.name ?? "gift"} each`;
  return `${coins(p.coins_each ?? p.each_coins)} Coins each`;
};

export const kindText = (r: { kind: LivePlayKind; type?: string | null; mode?: string | null }) =>
  r.kind === "game" ? GAME_LABEL[r.type ?? ""] ?? r.type ?? "Game" : `Fair share · ${MODE_LABEL[r.mode ?? ""] ?? r.mode ?? ""}`;

export const receiptHref = (kind: LivePlayKind, id: string) => `/dashboards/live-money/receipts/${kind}/${id}`;

export const ReceiptLink = ({ kind, id, label = "Receipt" }: { kind: LivePlayKind; id: string; label?: string }) => (
  <Link
    href={receiptHref(kind, id)}
    onClick={(e) => e.stopPropagation()}
    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
  >
    <Icon icon="solar:bill-list-linear" height={14} />
    {label}
  </Link>
);

export const LiveLink = ({ live }: { live?: { uuid: string; title: string | null } | null }) =>
  live ? (
    <Link
      href={`/dashboards/livestreams/${live.uuid}?tab=play`}
      onClick={(e) => e.stopPropagation()}
      className="text-xs text-primary hover:underline truncate max-w-[180px] inline-block align-bottom"
      title={live.title ?? live.uuid}
    >
      {live.title || "Untitled live"}
    </Link>
  ) : (
    <span className="text-xs text-darklink">—</span>
  );

export const PageHeader = ({
  title,
  subtitle,
  back,
  children,
}: {
  title: string;
  subtitle: string;
  back?: string;
  children?: React.ReactNode;
}) => (
  <div className="flex items-start justify-between gap-3 flex-wrap">
    <div className="flex items-start gap-2 min-w-0">
      {back && (
        <Link href={back} className="p-1.5 -ml-1.5 rounded-full text-darklink hover:bg-lightgray dark:hover:bg-white/5" aria-label="Back">
          <Icon icon="solar:alt-arrow-left-linear" height={20} />
        </Link>
      )}
      <div className="min-w-0">
        <h4 className="text-lg font-bold">{title}</h4>
        <p className="text-sm text-darklink">{subtitle}</p>
      </div>
    </div>
    {children}
  </div>
);

// Sets one query param on Enter (a person or a live id); each lookup is a query.
export const QueryLookup = ({
  param,
  placeholder,
  icon = "solar:user-id-linear",
}: {
  param: string;
  placeholder: string;
  icon?: string;
}) => {
  const searchParams = useSearchParams();
  const { replaceQuery } = useQueryNavigation();
  const [value, setValue] = useState(searchParams.get(param) || "");
  const go = (next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next.trim()) params.set(param, next.trim());
    else params.delete(param);
    params.set("page", "1");
    replaceQuery(params);
  };
  return (
    <form
      className="flex items-center gap-2 min-w-[240px]"
      onSubmit={(e) => {
        e.preventDefault();
        go(value);
      }}
    >
      <TextInput
        className="flex-1"
        icon={() => <Icon icon={icon} height={16} className="text-darklink" />}
        value={value}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
      />
      <Button type="submit" color="primary" className="h-10 whitespace-nowrap">
        Look up
      </Button>
      {searchParams.get(param) && (
        <button
          type="button"
          onClick={() => {
            setValue("");
            go("");
          }}
          className="p-2 rounded-full text-darklink hover:bg-lightgray dark:hover:bg-white/5"
          aria-label="Clear"
        >
          <Icon icon="solar:close-circle-linear" height={18} />
        </button>
      )}
    </form>
  );
};

export const EmptyNote = ({ text }: { text: string }) => <p className="text-sm text-darklink py-2">{text}</p>;

export const MoneyFigures = ({ m, compact }: { m: Pick<ILivePlayMoney, "held" | "given" | "returned" | "sponsor_fee">; compact?: boolean }) => (
  <div className={`grid grid-cols-2 ${compact ? "" : "sm:grid-cols-4"} gap-2`}>
    {[
      ["Held", m.held],
      ["Given", m.given],
      ["Returned", m.returned],
      ["Sponsor's 10% paid", m.sponsor_fee],
    ].map(([label, n]) => (
      <div key={label as string} className="rounded-xl border border-ld px-3 py-2">
        <p className="text-[11px] text-darklink">{label}</p>
        <p className="text-sm font-bold tabular-nums">{coins(n as number)} <span className="text-[11px] font-normal text-darklink">Coins</span></p>
      </div>
    ))}
  </div>
);
