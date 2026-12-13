"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ReasonModal from "@/app/components/shared/ReasonModal";
import { usePermissions } from "@/utils/permissions";
import { actOnAuction, cancelAuctionBid } from "@/app/api/market-v2";
import { ActionButton, at, Empty, Field, ListingCell, naira, PageHeader, Person, Section, Status, words } from "../../marketV2Ui";
import { outcomeText } from "../auctionUi";

type Act = { kind: "pause" | "resume" | "cancel" } | { kind: "bid"; bid: IMarketAuctionDetail["bids"][number] };

const ACT_TEXT = {
  pause: { title: "Pause this auction?", text: "Bidding stops until you resume it. The clock is held.", label: "Pause", color: "warning" as const },
  resume: { title: "Resume this auction?", text: "Bidding opens again.", label: "Resume", color: "primary" as const },
  cancel: {
    title: "Cancel this auction?",
    text: "It ends with no winner. Bid deposits go back and the seller and bidders are told.",
    label: "Cancel auction",
    color: "failure" as const,
  },
  bid: {
    title: "Cancel this bid?",
    text: "The bid no longer counts; the next highest bid leads and deposits follow.",
    label: "Cancel bid",
    color: "failure" as const,
  },
};

const AuctionDetail = ({ auction: initial }: { auction: IMarketAuctionDetail }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [a, setA] = useState(initial);
  const [act, setAct] = useState<Act | null>(null);
  const canManage = can("content.manage");
  const t = act ? ACT_TEXT[act.kind] : null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={a.listing.title || "Auction"}
        subtitle={`Started ${at(a.starts_at)} · ends ${at(a.ends_at)}${a.window_key ? ` · ${a.window_key}` : ""}`}
        back="/dashboards/markets/auctions"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <Status value={a.status} />
          {canManage && a.can.pause && <ActionButton label="Pause" tone="warning" onClick={() => setAct({ kind: "pause" })} />}
          {canManage && a.can.resume && <ActionButton label="Resume" tone="primary" onClick={() => setAct({ kind: "resume" })} />}
          {canManage && a.can.cancel && <ActionButton label="Cancel auction" tone="error" onClick={() => setAct({ kind: "cancel" })} />}
        </div>
      </PageHeader>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-4">
          <Section title={`Bids (${a.bids.length})`}>
            {a.bids.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-darklink text-left">
                      <th className="py-1.5 font-medium">Bidder</th>
                      <th className="py-1.5 font-medium text-right">Bid</th>
                      <th className="py-1.5 font-medium text-right">Auto-bid up to</th>
                      <th className="py-1.5 font-medium">Status</th>
                      <th className="py-1.5 font-medium">When</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {a.bids.map((b) => (
                      <tr key={b.id} className="border-t border-ld">
                        <td className="py-2">
                          <Person person={b.bidder} sub={b.bidder?.uuid === a.leader?.uuid ? "Leading" : undefined} />
                        </td>
                        <td className="py-2 text-right font-semibold tabular-nums">{naira(b.amount)}</td>
                        <td className="py-2 text-right tabular-nums text-darklink">{b.max_amount ? naira(b.max_amount) : "—"}</td>
                        <td className="py-2">
                          <Status value={b.status} />
                          {b.is_auto && <span className="text-[11px] text-darklink ml-1">auto</span>}
                        </td>
                        <td className="py-2 text-xs text-darklink">{at(b.created_at, "MMM d, h:mm:ss a")}</td>
                        <td className="py-2 text-right">
                          {canManage && b.can_cancel && <ActionButton label="Cancel bid" tone="light" onClick={() => setAct({ kind: "bid", bid: b })} />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty text="No bids yet" />
            )}
          </Section>
          <Section title={`Questions (${a.questions.length})`}>
            {a.questions.length ? (
              a.questions.map((q) => (
                <div key={q.id} className="border-b border-ld pb-2 last:border-0">
                  <p className="text-sm">
                    {q.question} {q.hidden && <Status value="removed" label="Hidden" />}
                  </p>
                  <p className="text-xs text-darklink">
                    @{q.asker?.username ?? "—"} · {at(q.created_at)}
                  </p>
                  {q.answer && <p className="text-sm mt-1 text-darklink">Answer: {q.answer}</p>}
                </div>
              ))
            ) : (
              <Empty text="No questions" />
            )}
          </Section>
        </div>
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          <Section title="Auction">
            <ListingCell listing={a.listing} />
            <Person person={a.seller} sub="Seller" />
            <div>
              <Field label="Starting price">{naira(a.start_price)}</Field>
              <Field label="Reserve">{a.reserve_price ? naira(a.reserve_price) : "None"}</Field>
              <Field label="Buy now">{a.buy_now_price ? naira(a.buy_now_price) : "None"}</Field>
              <Field label="Top bid">{naira(a.current_bid)}</Field>
              <Field label="Bids / bidders">
                {a.bids_count} / {a.bidders_count}
              </Field>
              <Field label="Watching / viewing">
                {a.watchers} / {a.viewers}
              </Field>
              {a.paused_at && <Field label="Paused">{at(a.paused_at)}</Field>}
              {a.viewing && <Field label="Viewing">{`${a.viewing.place}${a.viewing.at ? `, ${at(a.viewing.at)}` : ""}`}</Field>}
            </div>
          </Section>
          {(a.status === "ended" || a.status === "cancelled") && (
            <Section title="Outcome">
              <Field label="Outcome">{outcomeText(a.outcome)}</Field>
              {a.winner && <Field label="Winner">@{a.winner.username ?? a.winner.name}</Field>}
              {a.winning_bid != null && <Field label="Winning bid">{naira(a.winning_bid)}</Field>}
              {a.pay_due_at && <Field label="Pay by">{at(a.pay_due_at)}</Field>}
              {a.paid_at && <Field label="Paid">{at(a.paid_at)}</Field>}
              {a.offer && (
                <Field label="Offered to">
                  @{a.offer.to?.username ?? "—"} at {naira(a.offer.price)} ({words(a.offer.kind)})
                </Field>
              )}
              {a.cancel_reason && <Field label={`Cancelled by ${a.cancelled_by ?? "—"}`}>{a.cancel_reason}</Field>}
            </Section>
          )}
          <Section title="Deposits held">
            {a.deposits.length ? (
              a.deposits.map((d) => (
                <Field key={d.id} label={`@${d.bidder?.username ?? "—"}`}>
                  {naira(d.amount)} · <Status value={d.status} />
                </Field>
              ))
            ) : (
              <Empty text="No deposits" />
            )}
          </Section>
        </div>
      </div>

      <ReasonModal
        open={!!act}
        title={t?.title ?? ""}
        text={t?.text}
        subject={act?.kind === "bid" ? `${naira(act.bid.amount)} by @${act.bid.bidder?.username ?? "—"}` : undefined}
        color={t?.color}
        confirmLabel={t?.label ?? ""}
        optionalReason={act?.kind === "pause" || act?.kind === "resume"}
        onClose={() => setAct(null)}
        onConfirm={async (reason) => {
          if (!act) return;
          const res = act.kind === "bid" ? await cancelAuctionBid(act.bid.id, reason) : await actOnAuction(a.id, act.kind, reason || undefined);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't update the auction");
            return false;
          }
          toast.success(act.kind === "bid" ? "Bid cancelled" : `Auction ${act.kind === "cancel" ? "cancelled" : act.kind === "pause" ? "paused" : "resumed"}`);
          if (res.data) setA(res.data);
          router.refresh();
        }}
      />
    </div>
  );
};

export default AuctionDetail;
