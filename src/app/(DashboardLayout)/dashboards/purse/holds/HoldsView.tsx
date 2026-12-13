"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import ReasonModal from "@/app/components/shared/ReasonModal";
import { QueryLink } from "@/app/context/queryNavigation";
import { createColumnHelper } from "@/utils/table";
import { usePermissions } from "@/utils/permissions";
import { checkPurseHold, clearPurseHold, closePurseCheck } from "@/app/api/purse";
import { ActionButton, at, Empty, ListingCell, naira, Person, QueryLookup, Section, Status, words } from "../../markets/marketV2Ui";
import { CHECK_KIND } from "../purseUi";

const STATES = [
  { value: "", label: "Open holds" },
  { value: "checking", label: "On check" },
  { value: "held", label: "Held" },
  { value: "disputed", label: "Disputed" },
  { value: "done", label: "Finished" },
  { value: "all", label: "All holds" },
];

const KINDS = [
  { value: "", label: "Payments and deposits" },
  { value: "payment", label: "Deal payments" },
  { value: "deposit", label: "Bid deposits" },
];

type Act = { kind: "check"; hold: IPurseHold } | { kind: "clear"; hold: IPurseHold } | { kind: "close"; check: IPurseCheck };

const HoldsView = ({
  holds,
  checks,
  page,
  limit,
}: {
  holds: IPurseHoldsPage;
  checks: IPurseChecksPage | null;
  page: number;
  limit: number;
}) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [act, setAct] = useState<Act | null>(null);
  const col = createColumnHelper<IPurseHold>();
  const canManage = can("finance.manage");

  const columns = [
    col.display({
      id: "what",
      header: () => <span>For</span>,
      cell: (i) => {
        const h = i.row.original;
        return h.listing ? (
          <ListingCell listing={h.listing} href={h.auction_id ? `/dashboards/markets/auctions/${h.auction_id}` : undefined} />
        ) : (
          <span className="text-xs text-darklink">{words(h.kind)}</span>
        );
      },
    }),
    col.display({ id: "buyer", header: () => <span>Buyer</span>, cell: (i) => <Person person={i.row.original.buyer} /> }),
    col.display({ id: "seller", header: () => <span>Seller</span>, cell: (i) => <Person person={i.row.original.seller} /> }),
    col.display({
      id: "amount",
      header: () => <span>Amount</span>,
      cell: (i) => {
        const h = i.row.original;
        return (
          <div className="text-xs">
            <p className="text-sm font-semibold tabular-nums">{naira(h.amount)}</p>
            <p className="text-darklink">
              {words(h.kind)}
              {h.buyer_fee ? ` · fees ${naira(h.buyer_fee + h.seller_fee)}` : ""}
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
          <div className="flex flex-col gap-1 items-start max-w-[240px]">
            <div className="flex gap-1">
              <Status value={h.status} />
              {h.checking && <Status value="checking" label="On check" />}
            </div>
            {h.check && (
              <p className="text-[11px] text-darklink whitespace-normal">
                {h.check.reason} · {h.check.opened_by?.name ?? "Staff"} · due {at(h.check.due_at)}
              </p>
            )}
            <p className="text-[11px] text-darklink">
              Since {at(h.created_at)}
              {h.auto_release_at && h.status === "held" ? ` · releases ${at(h.auto_release_at)}` : ""}
              {h.released_at ? ` · released ${at(h.released_at)}` : ""}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "actions",
      header: () => <span />,
      cell: (i) => {
        const h = i.row.original;
        if (!canManage) return null;
        if (h.can?.clear) return <ActionButton label="Clear" tone="success" onClick={() => setAct({ kind: "clear", hold: h })} />;
        if (h.can?.check) return <ActionButton label="Put on check" tone="warning" onClick={() => setAct({ kind: "check", hold: h })} />;
        return null;
      },
    }),
  ];

  const texts =
    act?.kind === "check"
      ? { title: "Put this payment on check?", text: "The handover code stops working until you clear it. Buyer and seller are told it's being checked.", label: "Put on check", color: "warning" as const }
      : act?.kind === "clear"
        ? { title: "Clear this payment?", text: "The handover code works again and the open check closes.", label: "Clear", color: "success" as const }
        : { title: "Close this check?", text: "It leaves the open checks list.", label: "Close check", color: "primary" as const };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <QueryLink href="?state=held">
          <KpiCard icon="solar:lock-keyhole-linear" value={holds.counts.held} label="Held" tone="bg-lightwarning text-warning" />
        </QueryLink>
        <QueryLink href="?state=checking">
          <KpiCard icon="solar:shield-warning-linear" value={holds.counts.checking} label="On check" tone="bg-lighterror text-error" />
        </QueryLink>
        <QueryLink href="?state=disputed">
          <KpiCard icon="solar:chat-round-dots-linear" value={holds.counts.disputed} label="Disputed" tone="bg-lighterror text-error" />
        </QueryLink>
        <KpiCard icon="solar:wallet-linear" value={holds.counts.amount} prefix="₦" label="Money held now" tone="bg-lightprimary text-primary" />
      </div>
      <ReusableTable
        tableData={holds.data}
        columns={columns}
        totalPages={holds.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={STATES.find((s) => s.value === (holds.state === "open" ? "" : holds.state))?.label ?? "Holds"}
        filterDropdowns={[
          { label: "Show", key: "state", options: STATES },
          { label: "Kind", key: "kind", options: KINDS },
        ]}
        extraButtons={<QueryLookup param="user" placeholder="Buyer or seller: username, email or id" />}
      />
      <Section title={`Open checks${checks ? ` (${checks.total})` : ""}`}>
        {checks?.data.length ? (
          <div className="flex flex-col">
            {checks.data.map((c) => (
              <div key={c.id} className="flex items-start justify-between gap-3 py-2 border-b border-ld last:border-0">
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium">{CHECK_KIND[c.kind] ?? words(c.kind)}</span>
                    {c.answered_at && <Status value="active" label="Answered" />}
                  </div>
                  <Person person={c.user ?? null} />
                  {c.reason && <p className="text-xs whitespace-pre-wrap">{c.reason}</p>}
                  {c.answer && (
                    <p className="text-xs text-darklink">
                      Answer: {words(c.answer.source)}
                      {c.answer.text ? `, ${c.answer.text}` : ""}
                    </p>
                  )}
                  <p className="text-[11px] text-darklink">
                    {c.opened_by?.name ?? "System"} · {at(c.created_at)}
                    {c.due_at ? ` · due ${at(c.due_at)}` : ""}
                  </p>
                </div>
                {canManage && c.kind !== "pause" && c.kind !== "payment" && (
                  <ActionButton label="Close" tone="light" onClick={() => setAct({ kind: "close", check: c })} />
                )}
              </div>
            ))}
          </div>
        ) : (
          <Empty text="No open checks" />
        )}
      </Section>
      <ReasonModal
        open={!!act}
        title={texts.title}
        text={texts.text}
        subject={act && act.kind !== "close" ? `${naira(act.hold.amount)} from @${act.hold.buyer?.username ?? "—"}` : undefined}
        color={texts.color}
        confirmLabel={texts.label}
        needsReason={act?.kind === "check"}
        placeholder="What are you checking? Goes in the staff log."
        onClose={() => setAct(null)}
        onConfirm={async (reason) => {
          if (!act) return;
          const res =
            act.kind === "check"
              ? await checkPurseHold(act.hold.id, reason)
              : act.kind === "clear"
                ? await clearPurseHold(act.hold.id)
                : await closePurseCheck(act.check.id);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't update");
            return false;
          }
          toast.success(act.kind === "check" ? "Payment on check" : act.kind === "clear" ? "Payment cleared" : "Check closed");
          router.refresh();
        }}
      />
    </div>
  );
};

export default HoldsView;
