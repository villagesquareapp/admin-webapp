"use client";

import Link from "next/link";
import { Icon } from "@iconify/react";
import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import CardBox from "@/app/components/shared/CardBox";
import { PersonCell } from "../meetings/meetingsUi";

export { PageHeader, QueryLookup, Chip } from "../live-money/livePlayUi";

export const naira = (n?: number | null) =>
  n == null ? "—" : `₦${new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(Number(n))}`;

export const price = (l?: { price?: number | null; currency_symbol?: string | null } | null) =>
  l?.price == null ? "—" : `${l.currency_symbol || "₦"}${new Intl.NumberFormat("en").format(l.price)}`;

export const at = (iso?: string | null, pattern = "MMM d, h:mm a") => {
  if (!iso) return "—";
  try {
    return format(parseISO(iso), pattern);
  } catch {
    return iso;
  }
};

export const ago = (iso?: string | null) => {
  if (!iso) return "—";
  try {
    return formatDistanceToNowStrict(parseISO(iso), { addSuffix: true });
  } catch {
    return iso;
  }
};

export const words = (s?: string | null) => (s ? s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : "—");

export const handle = (p?: Partial<IMarketPerson> | null) =>
  p?.username ? `@${p.username}` : p?.name || p?.uuid?.slice(0, 8) || "Unknown";

const TONES = {
  good: "bg-lightsuccess text-success",
  warn: "bg-lightwarning text-warning",
  bad: "bg-lighterror text-error",
  info: "bg-lightinfo text-info",
  primary: "bg-lightprimary text-primary",
  muted: "bg-lightgray dark:bg-dark text-darklink",
};

// One map for every status these pages show; unknown ones fall back to muted.
const STATUS: Record<string, [string, keyof typeof TONES]> = {
  in_review: ["In review", "warn"],
  price_check: ["Price check", "warn"],
  active: ["Active", "good"],
  rejected: ["Rejected", "bad"],
  removed: ["Removed", "bad"],
  draft: ["Draft", "muted"],
  sold: ["Sold", "info"],
  expired: ["Expired", "muted"],
  archived: ["Archived", "muted"],
  open: ["Open", "warn"],
  upheld: ["Upheld", "muted"],
  overturned: ["Overturned", "good"],
  kept: ["Kept", "muted"],
  scheduled: ["Scheduled", "info"],
  live: ["Live", "good"],
  paused: ["Paused", "warn"],
  ended: ["Ended", "muted"],
  cancelled: ["Cancelled", "bad"],
  running: ["Running", "good"],
  stopped: ["Stopped", "bad"],
  setting_up: ["Setting up", "info"],
  closed: ["Closed", "muted"],
  pending: ["Pending", "warn"],
  manual: ["Needs staff", "warn"],
  passed: ["Passed", "good"],
  failed: ["Failed", "bad"],
  held: ["Held", "warn"],
  disputed: ["Disputed", "bad"],
  released: ["Released", "good"],
  refunded: ["Refunded", "info"],
  forfeited: ["Forfeited", "bad"],
  seller_replied: ["Seller replied", "info"],
  return_requested: ["Return asked", "info"],
  returned: ["Returned", "info"],
  return_check: ["Check the return", "warn"],
  second_look: ["Second look", "bad"],
  sending: ["Sending", "info"],
  sent: ["Sent", "good"],
  completed: ["Completed", "good"],
  sending_back: ["Sending back", "warn"],
  outbid: ["Outbid", "muted"],
  withdrawn: ["Withdrawn", "muted"],
  checking: ["Checking", "bad"],
};

export const Status = ({ value, label }: { value?: string | null; label?: string }) => {
  const [text, tone] = STATUS[value ?? ""] ?? [words(value), "muted" as const];
  return (
    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${TONES[tone]}`}>
      {label ?? text}
    </span>
  );
};

export const Person = ({ person, sub }: { person?: IMarketPerson | null; sub?: string }) =>
  person ? (
    <Link href={`/dashboards/users/${person.uuid}`} onClick={(e) => e.stopPropagation()} className="hover:opacity-80">
      <PersonCell person={person} sub={sub} />
    </Link>
  ) : (
    <span className="text-xs text-darklink">—</span>
  );

export const ListingCell = ({ listing, href }: { listing?: IMarketListingBrief | null; href?: string }) => {
  if (!listing) return <span className="text-xs text-darklink">—</span>;
  const body = (
    <div className="flex items-center gap-3 min-w-0">
      <div className="size-10 rounded-lg overflow-hidden bg-lightgray dark:bg-dark shrink-0">
        {listing.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.photo} alt="" className="size-10 object-cover" />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium truncate max-w-[220px]">{listing.title || "Untitled listing"}</p>
        <p className="text-xs text-darklink">{price(listing)}</p>
      </div>
    </div>
  );
  const to = href ?? `/dashboards/markets/review/${listing.id}`;
  return (
    <Link href={to} onClick={(e) => e.stopPropagation()} className="hover:opacity-80">
      {body}
    </Link>
  );
};

export const Section = ({
  title,
  extra,
  children,
  className = "",
}: {
  title: string;
  extra?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) => (
  <CardBox className={className}>
    <div className="flex items-center justify-between gap-3">
      <h5 className="text-sm font-semibold text-dark dark:text-white">{title}</h5>
      {extra}
    </div>
    {children}
  </CardBox>
);

export const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-3 text-sm border-b border-ld py-1.5 last:border-0">
    <span className="text-darklink shrink-0">{label}</span>
    <span className="font-medium text-right min-w-0 break-words">{children}</span>
  </div>
);

export const Empty = ({ text }: { text: string }) => <p className="text-sm text-darklink py-6 text-center">{text}</p>;

export const LoadError = ({ message }: { message?: string }) => (
  <CardBox>
    <div className="py-12 text-center text-sm text-error">{message || "Couldn't load this page"}</div>
  </CardBox>
);

export const ActionButton = ({
  label,
  onClick,
  tone = "primary",
  icon,
  disabled,
}: {
  label: string;
  onClick: () => void;
  tone?: "primary" | "error" | "warning" | "success" | "light";
  icon?: string;
  disabled?: boolean;
}) => {
  const tones: Record<string, string> = {
    primary: "bg-primary text-white",
    error: "bg-error text-white",
    warning: "bg-warning text-white",
    success: "bg-success text-white",
    light: "border border-ld text-dark dark:text-white hover:bg-lightgray dark:hover:bg-white/5",
  };
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md whitespace-nowrap disabled:opacity-50 ${tones[tone]}`}
    >
      {icon && <Icon icon={icon} height={14} />}
      {label}
    </button>
  );
};

export const MARKET_V2_NAV = [
  { href: "/dashboards/markets/review", label: "Review queue", icon: "solar:checklist-minimalistic-linear" },
  { href: "/dashboards/markets/appeals", label: "Appeals", icon: "solar:scale-linear" },
  { href: "/dashboards/markets/strikes", label: "Strikes", icon: "solar:danger-circle-linear" },
  { href: "/dashboards/markets/review-reports", label: "Reported reviews", icon: "solar:star-linear" },
  { href: "/dashboards/markets/flash-deals", label: "Flash deals", icon: "solar:bolt-linear" },
  { href: "/dashboards/markets/promotions", label: "Promotions", icon: "solar:rocket-linear" },
  { href: "/dashboards/markets/auctions", label: "Auctions", icon: "solar:hammer-linear" },
  { href: "/dashboards/markets/rules", label: "Rules", icon: "solar:document-text-linear" },
  { href: "/dashboards/markets/settings", label: "Settings", icon: "solar:settings-linear" },
];

export const PURSE_NAV = [
  { href: "/dashboards/purse", label: "Purses", icon: "solar:wallet-linear" },
  { href: "/dashboards/purse/verifications", label: "Checks", icon: "solar:user-check-linear" },
  { href: "/dashboards/purse/holds", label: "Holds and checks", icon: "solar:lock-keyhole-linear" },
  { href: "/dashboards/purse/disputes", label: "Problems", icon: "solar:chat-round-dots-linear" },
  { href: "/dashboards/purse/withdrawals", label: "Withdrawals", icon: "solar:card-send-linear" },
  { href: "/dashboards/purse/sent-back", label: "Money sent back", icon: "solar:undo-left-round-linear" },
];

export const SubNav = ({ items, active }: { items: { href: string; label: string; icon: string }[]; active: string }) => (
  <div className="flex items-center gap-2 flex-wrap">
    {items.map((n) => (
      <Link
        key={n.href}
        href={n.href}
        className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition ${
          n.href === active ? "border-primary text-primary bg-lightprimary" : "border-ld hover:border-primary hover:text-primary"
        }`}
      >
        <Icon icon={n.icon} height={15} /> {n.label}
      </Link>
    ))}
  </div>
);
