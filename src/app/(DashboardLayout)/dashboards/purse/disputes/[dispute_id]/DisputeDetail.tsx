"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ReasonModal from "@/app/components/shared/ReasonModal";
import { usePermissions } from "@/utils/permissions";
import { decidePurseDispute } from "@/app/api/purse";
import { ActionButton, at, Field, ListingCell, naira, PageHeader, Person, Section, Status, words } from "../../../markets/marketV2Ui";
import { DisputeFiles } from "../../purseUi";

const DisputeDetail = ({ dispute: initial }: { dispute: IPurseDispute }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [d, setD] = useState(initial);
  const [outcome, setOutcome] = useState<"refund" | "seller" | null>(null);
  const canManage = can("finance.manage");
  const files = d.files_count.buyer + d.files_count.seller + d.files_count.return_proof;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={d.reason_label} subtitle={`${naira(d.amount)} on hold · opened ${at(d.created_at)}`} back="/dashboards/purse/disputes">
        <div className="flex items-center gap-2 flex-wrap">
          <Status value={d.stage} />
          {d.overdue && <Status value="failed" label="Past due" />}
          {canManage && d.can?.refund && <ActionButton label="Refund the buyer" tone="warning" onClick={() => setOutcome("refund")} />}
          {canManage && d.can?.seller && d.can?.decide && <ActionButton label="Pay the seller" tone="success" onClick={() => setOutcome("seller")} />}
        </div>
      </PageHeader>

      {d.blocked_reason && <div className="rounded-xl border border-ld bg-lightwarning/40 px-4 py-3 text-sm">{d.blocked_reason}</div>}
      {d.stage === "second_look" && (
        <div className="rounded-xl border border-ld bg-lightinfo/40 px-4 py-3 text-sm">
          The buyer asked for a second look on {at(d.second_look_asked_at)}. The seller was already paid, so this can only stay with the seller here;
          a refund now has to be made from staff tools.
        </div>
      )}

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-4">
          <Section title="Buyer says">
            <Person person={d.buyer} />
            <p className="text-sm whitespace-pre-wrap">{d.buyer_text || "No text."}</p>
            <p className="text-xs text-darklink">{d.buyer_has_item ? "The buyer has the item." : "The buyer doesn't have the item."}</p>
          </Section>
          <Section title="Seller says">
            <Person person={d.seller} />
            <p className="text-sm whitespace-pre-wrap">{d.seller_reply || "No reply yet."}</p>
          </Section>
          <Section
            title="Photos"
            extra={
              <span className="text-[11px] text-darklink">
                Buyer {d.files_count.buyer} · Seller {d.files_count.seller} · Return {d.files_count.return_proof}
              </span>
            }
          >
            <DisputeFiles id={d.id} total={files} />
          </Section>
          {d.outcome && (
            <Section title="Decision">
              <Field label="Outcome">{d.outcome === "refund" ? "Refund the buyer" : "Pay the seller"}</Field>
              <Field label="By">{d.decided_by?.name ?? "—"}</Field>
              <Field label="When">{at(d.decided_at)}</Field>
              <p className="text-sm whitespace-pre-wrap">{d.decision_reason}</p>
            </Section>
          )}
        </div>
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          <Section title="Deal">
            <ListingCell listing={d.listing} />
            <Field label="On hold">{naira(d.amount)}</Field>
            <Field label="Fees">{naira((d.buyer_fee ?? 0) + (d.seller_fee ?? 0))}</Field>
            <Field label="Hold">
              <Status value={d.hold_status} />
            </Field>
            {d.deal && (
              <>
                <Field label="Deal">{words(d.deal.status)}</Field>
                <Field label="Agreed price">{naira(d.deal.price)}</Field>
                <Field label="Handed over">{at(d.deal.handed_over_at)}</Field>
              </>
            )}
            {d.buyer && (
              <Link href={`/dashboards/purse/${d.buyer.uuid}`} className="text-xs text-primary hover:underline">
                Buyer's Purse
              </Link>
            )}
            {d.seller && (
              <Link href={`/dashboards/purse/${d.seller.uuid}`} className="text-xs text-primary hover:underline">
                Seller's Purse
              </Link>
            )}
          </Section>
          <Section title="Deadlines">
            <Field label="Seller replies by">{at(d.deadlines.reply_due_at)}</Field>
            <Field label="Staff decide by">{at(d.deadlines.decide_due_at)}</Field>
            <Field label="Return confirmed by">{at(d.deadlines.return_due_at)}</Field>
            <Field label="Second look until">{at(d.deadlines.second_look_until)}</Field>
          </Section>
        </div>
      </div>

      <ReasonModal
        open={!!outcome}
        title={outcome === "refund" ? "Refund the buyer?" : "Pay the seller?"}
        text={
          outcome === "refund"
            ? d.buyer_has_item
              ? "The buyer is asked to return the item first; the money goes back once the return is confirmed."
              : "The money on hold goes back to the buyer now."
            : "The money on hold is released to the seller. The buyer can ask for a second look."
        }
        color={outcome === "refund" ? "warning" : "success"}
        icon="solar:scale-bold-duotone"
        confirmLabel={outcome === "refund" ? "Refund" : "Pay the seller"}
        placeholder="Your reason. Both sides see it."
        maxLength={1000}
        onClose={() => setOutcome(null)}
        onConfirm={async (reason) => {
          if (!outcome) return;
          if (reason.trim().length < 5) {
            toast.error("Write a reason both sides will understand");
            return false;
          }
          const res = await decidePurseDispute(d.id, outcome, reason);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't decide");
            return false;
          }
          toast.success(outcome === "refund" ? "Refund decided" : "Seller paid");
          if (res.data) setD(res.data);
          router.refresh();
        }}
      />
    </div>
  );
};

export default DisputeDetail;
