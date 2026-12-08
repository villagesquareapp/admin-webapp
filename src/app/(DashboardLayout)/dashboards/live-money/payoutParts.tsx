"use client";

import { toast } from "sonner";
import ReasonModal from "@/app/components/shared/ReasonModal";
import { reverseGamePayout } from "@/app/api/live-play";
import { PersonCell } from "../meetings/meetingsUi";
import { at, AWARD_STATUS, CANCEL_REASON, Chip, coins, handle, HOW_LABEL } from "./livePlayUi";

export const AwardRow = ({ a, onReverse, showSource }: { a: ILivePlayAward; onReverse?: () => void; showSource?: boolean }) => (
  <div className="flex items-start gap-3 py-2.5 text-sm">
    <span className="w-6 text-xs text-darklink tabular-nums pt-2">{a.rank ?? ""}</span>
    <div className="min-w-0 flex-1">
      <PersonCell person={a.winner} sub={`${handle(a.winner)}${a.round != null ? ` · round ${a.round}` : ""} · ${HOW_LABEL[a.how] ?? a.how}`} />
      {a.reversal && (
        <p className="text-[11px] mt-1.5 rounded-lg bg-lightwarning/50 dark:bg-lightwarning/10 px-2 py-1">
          Reversed {at(a.reversal.created_at)} by {a.reversal.by?.name ?? "staff"}: took back {coins(a.reversal.taken)} of{" "}
          {coins(a.reversal.wanted)} {a.reversal.currency === "vs_coin" ? "Coins" : "Cowries"} · {a.reversal.reason}
        </p>
      )}
    </div>
    <div className="text-right shrink-0">
      <p className="font-semibold tabular-nums">
        {a.prize_kind === "gift"
          ? `${a.quantity ?? 1} × ${a.gift?.name ?? "gift"} · ${coins(a.cowries)} Cowries`
          : `${coins(a.coins)} Coins`}
      </p>
      <div className="flex items-center justify-end gap-1.5 mt-1">
        <Chip {...(AWARD_STATUS[a.status] ?? { label: a.status, tone: "" })} />
        {a.cancel_reason && <span className="text-[11px] text-darklink">{CANCEL_REASON[a.cancel_reason] ?? a.cancel_reason}</span>}
      </div>
      {showSource && <p className="text-[11px] text-darklink mt-1">{at(a.paid_at ?? a.created_at)}</p>}
      {onReverse && (
        <button onClick={onReverse} className="text-[11px] font-semibold text-error hover:underline mt-1">
          Reverse payout
        </button>
      )}
    </div>
  </div>
);

export const ReverseModal = ({ award, onClose, onDone }: { award: ILivePlayAward | null; onClose: () => void; onDone: () => void }) => (
  <ReasonModal
    open={!!award}
    title="Reverse this payout?"
    subject={
      award
        ? `${handle(award.winner)} · ${award.prize_kind === "gift" ? `${coins(award.cowries)} Cowries` : `${coins(award.coins)} Coins`}`
        : undefined
    }
    text="Takes back only what is still in their wallet; the rest is gone. A payout can be reversed once."
    confirmLabel="Reverse payout"
    maxLength={200}
    onClose={onClose}
    onConfirm={async (reason) => {
      if (!award) return;
      const res = await reverseGamePayout(award.id, reason);
      if (!res?.status) {
        toast.error(res?.message || "Couldn't reverse the payout");
        return false;
      }
      const unit = res.data?.currency === "vs_coin" ? "Coins" : "Cowries";
      toast.success(`Took back ${coins(res.data?.taken)} of ${coins(res.data?.wanted)} ${unit}`);
      onDone();
    }}
  />
);
