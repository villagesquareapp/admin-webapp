"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ReasonModal from "@/app/components/shared/ReasonModal";
import { usePermissions } from "@/utils/permissions";
import { actOnPurse, closePurseCheck } from "@/app/api/purse";
import { ActionButton, at, Empty, Field, naira, PageHeader, Person, Section, Status, words } from "../../markets/marketV2Ui";
import { CHECK_KIND, FAILURE_LABEL, kindLabel, VerificationFiles } from "../purseUi";

type Act =
  | { kind: "pause" | "unpause" }
  | { kind: "info-requests"; topup?: IPurseTopup }
  | { kind: "close"; check: IPurseCheck };

const ACTS = {
  pause: {
    title: "Pause this Purse?",
    text: "They can't add money, pay or withdraw until it's unpaused. Refunds still come in. They aren't told why.",
    label: "Pause",
    color: "failure" as const,
  },
  unpause: { title: "Unpause this Purse?", text: "Adding, paying and withdrawing work again.", label: "Unpause", color: "success" as const },
  "info-requests": {
    title: "Ask where the money came from?",
    text: "They answer in the app within the working days set in Settings, Purse.",
    label: "Ask",
    color: "primary" as const,
  },
  close: { title: "Close this check?", text: "It leaves the open checks list.", label: "Close check", color: "primary" as const },
};

const Table = ({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) =>
  rows.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-darklink text-left">
            {head.map((h) => (
              <th key={h} className="py-1.5 pr-3 font-medium whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-ld align-top">
              {r.map((c, j) => (
                <td key={j} className="py-2 pr-3">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty text="Nothing yet" />
  );

const PurseDetail = ({ purse: initial }: { purse: IPurseDetail }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [p, setP] = useState(initial);
  const [act, setAct] = useState<Act | null>(null);
  const canManage = can("finance.manage");
  const canFiles = can("users.private");
  const t = act ? ACTS[act.kind] : null;
  // Asking about one payment: the person sees that payment with the question.
  const aboutTopup = act?.kind === "info-requests" ? act.topup : undefined;
  const topupWords = (x: IPurseTopup) => `${naira(x.amount)} by ${words(x.method).toLowerCase()} on ${at(x.created_at)}`;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={p.legal_name || p.user?.name || "Purse"}
        subtitle={`Level ${p.level} · opened ${at(p.opened_at)} · ${p.id_type ? `${p.id_type.toUpperCase()} •••• ${p.id_last4 ?? ""}` : "no ID yet"}`}
        back="/dashboards/purse"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <Status value={p.status} />
          {canManage && p.status === "active" && <ActionButton label="Pause" tone="error" onClick={() => setAct({ kind: "pause" })} />}
          {canManage && p.status === "paused" && <ActionButton label="Unpause" tone="success" onClick={() => setAct({ kind: "unpause" })} />}
          {canManage && <ActionButton label="Ask for information" tone="light" onClick={() => setAct({ kind: "info-requests" })} />}
        </div>
      </PageHeader>

      {p.paused && (
        <div className="rounded-xl border border-ld bg-lighterror/40 px-4 py-3 text-sm">
          <span className="font-semibold">Paused {at(p.paused.at)}</span>
          {p.paused.by?.name ? ` by ${p.paused.by.name}` : ""}: {p.paused.reason || "no reason given"}
        </div>
      )}

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          <Section title="Person">
            <Person person={p.user} />
            <div>
              <Field label="Available">{naira(p.balances.available)}</Field>
              <Field label="On hold (paid in)">{naira(p.balances.held)}</Field>
              <Field label="Legal name">{p.legal_name ?? "—"}</Field>
              <Field label="Date of birth">{p.dob ?? (canFiles ? "—" : "Hidden")}</Field>
              <Field label="Selfie passed">{at(p.selfie_passed_at)}</Field>
              <Field label="PIN">{p.pin_set ? `Set${p.pin_tries ? `, ${p.pin_tries} wrong tries` : ""}` : "Not set"}</Field>
              {p.pin_locked_until && <Field label="PIN locked until">{at(p.pin_locked_until)}</Field>}
              {p.withdraw_paused_until && <Field label="Withdrawals off until">{at(p.withdraw_paused_until)}</Field>}
              {p.account && (
                <Field label="Account for transfers in">
                  {p.account.bank} {p.account.number}
                </Field>
              )}
            </div>
          </Section>
          <Section title="Bank accounts">
            {p.bank_accounts.length ? (
              p.bank_accounts.map((b) => (
                <Field key={b.id} label={b.bank_name}>
                  {b.account_number} · {b.account_name}
                  {b.removed_at ? " (removed)" : ""}
                </Field>
              ))
            ) : (
              <Empty text="No bank accounts" />
            )}
          </Section>
          <Section title="Checks">
            {p.checks.length ? (
              p.checks.map((c) => (
                <div key={c.id} className="border-b border-ld pb-2 last:border-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{CHECK_KIND[c.kind] ?? words(c.kind)}</span>
                    <Status value={c.status} />
                  </div>
                  {c.reason && <p className="text-xs whitespace-pre-wrap">{c.reason}</p>}
                  {c.topup_id && (() => {
                    const x = p.topups.find((y) => y.id === c.topup_id);
                    return <p className="text-[11px] text-darklink">About {x ? topupWords(x) : "a payment"}</p>;
                  })()}
                  {c.answer && (
                    <p className="text-xs text-darklink">
                      Answer ({at(c.answered_at)}): {words(c.answer.source)}
                      {c.answer.text ? `, ${c.answer.text}` : ""}
                    </p>
                  )}
                  <p className="text-[11px] text-darklink">
                    {c.opened_by?.name ?? "System"} · {at(c.created_at)}
                    {c.due_at && c.status === "open" ? ` · due ${at(c.due_at)}` : ""}
                    {c.closed_at ? ` · closed ${at(c.closed_at)}` : ""}
                  </p>
                  {canManage && c.status === "open" && c.kind !== "pause" && (
                    <ActionButton label="Close check" tone="light" onClick={() => setAct({ kind: "close", check: c })} />
                  )}
                </div>
              ))
            ) : (
              <Empty text="No checks" />
            )}
          </Section>
        </div>

        <div className="col-span-12 lg:col-span-8 flex flex-col gap-4">
          <Section title="Identity checks">
            <Table
              head={["Check", "Level", "Status", "When", "Files"]}
              rows={p.verifications.map((v) => [
                <div key="k">
                  <p>{kindLabel(v.kind)}</p>
                  {Object.entries(v.details).length > 0 && (
                    <p className="text-[11px] text-darklink">
                      {Object.entries(v.details)
                        .filter(([, val]) => val != null && typeof val !== "object")
                        .map(([k, val]) => `${words(k)}: ${String(val)}`)
                        .join(" · ")}
                    </p>
                  )}
                </div>,
                v.level,
                <div key="s" className="flex flex-col gap-0.5 items-start">
                  <Status value={v.status} />
                  {v.failure && <span className="text-[11px] text-darklink">{FAILURE_LABEL[v.failure] ?? words(v.failure)}</span>}
                </div>,
                <span key="w" className="text-xs text-darklink">
                  {at(v.created_at)}
                  {v.decided_by ? ` · ${v.decided_by.name}` : ""}
                </span>,
                canFiles ? <VerificationFiles key="f" id={v.id} count={v.files_count} /> : <span key="f" className="text-xs text-darklink">{v.files_count}</span>,
              ])}
            />
          </Section>
          <Section title="Holds">
            <Table
              head={["", "Other side", "Amount", "Status", "Since"]}
              rows={p.holds.map((h) => [
                <span key="r" className="text-xs">
                  {h.role === "buyer" ? "Paid" : "Selling"} · {words(h.kind)}
                </span>,
                <Person key="o" person={h.role === "buyer" ? h.seller : h.buyer} />,
                <span key="a" className="tabular-nums">{naira(h.amount)}</span>,
                <div key="s" className="flex gap-1">
                  <Status value={h.status} />
                  {h.checking && <Status value="checking" />}
                </div>,
                <span key="t" className="text-xs text-darklink">{at(h.created_at)}</span>,
              ])}
            />
            <Link href={`/dashboards/purse/holds?user=${p.user?.uuid ?? ""}&state=all`} className="text-xs text-primary hover:underline">
              Holds page
            </Link>
          </Section>
          <Section title="Problems">
            <Table
              head={["", "Other side", "What", "Status", "Opened"]}
              rows={p.disputes.map((d) => [
                <span key="r" className="text-xs">{d.role === "buyer" ? "Reported" : "Reported against"}</span>,
                <Person key="o" person={d.other} />,
                <Link key="w" href={`/dashboards/purse/disputes/${d.id}`} className="text-primary hover:underline">
                  {d.reason_label}
                </Link>,
                <Status key="s" value={d.status} />,
                <span key="t" className="text-xs text-darklink">{at(d.created_at)}</span>,
              ])}
            />
          </Section>
          <Section title="Money added">
            <Table
              head={["How", "Amount", "Status", "Payer", "When", ...(canManage ? [""] : [])]}
              rows={p.topups.map((t) => [
                words(t.method),
                <span key="a" className="tabular-nums">{naira(t.amount)}</span>,
                <Status key="s" value={t.status} />,
                <span key="p" className="text-xs">
                  {t.payer_name ?? (t.card_last4 ? `Card •••• ${t.card_last4}` : "—")}
                  {t.name_matches === false ? " (name doesn't match)" : ""}
                </span>,
                <span key="w" className="text-xs text-darklink">{at(t.created_at)}</span>,
                ...(canManage
                  ? [
                      <button
                        key="ask"
                        type="button"
                        className="text-xs text-primary hover:underline whitespace-nowrap"
                        onClick={() => setAct({ kind: "info-requests", topup: t })}
                      >
                        Ask about this
                      </button>,
                    ]
                  : []),
              ])}
            />
          </Section>
          <Section title="Withdrawals">
            <Table
              head={["To", "Amount", "Fee", "Status", "When"]}
              rows={p.withdrawals.map((w) => [
                <span key="b" className="text-xs">{w.bank ?? words(w.method)}</span>,
                <span key="a" className="tabular-nums">{naira(w.amount)}</span>,
                <span key="f" className="tabular-nums text-darklink">{naira(w.fee)}</span>,
                <div key="s" className="flex flex-col gap-0.5 items-start">
                  <Status value={w.status} />
                  {w.failure && <span className="text-[11px] text-error">{w.failure}</span>}
                </div>,
                <span key="w" className="text-xs text-darklink">{at(w.created_at)}</span>,
              ])}
            />
          </Section>
        </div>
      </div>

      <ReasonModal
        open={!!act}
        title={t?.title ?? ""}
        text={aboutTopup ? `About ${topupWords(aboutTopup)}. ${t?.text ?? ""}` : t?.text}
        color={t?.color}
        confirmLabel={t?.label ?? ""}
        needsReason={act?.kind !== "close"}
        optionalReason={act?.kind === "unpause"}
        placeholder={act?.kind === "info-requests" ? "What to ask, in plain words (they see this)" : "Why? This goes in the staff log."}
        maxLength={1000}
        onClose={() => setAct(null)}
        onConfirm={async (reason) => {
          if (!act || !p.user) return;
          if (act.kind === "close") {
            const res = await closePurseCheck(act.check.id);
            if (!res?.status) {
              toast.error(res?.message || "Couldn't close the check");
              return false;
            }
            toast.success("Check closed");
            router.refresh();
            return;
          }
          const res = await actOnPurse(
            p.user.uuid,
            act.kind,
            reason || undefined,
            act.kind === "info-requests" && act.topup ? { topup_id: act.topup.id } : undefined,
          );
          if (!res?.status) {
            toast.error(res?.message || "Couldn't update the Purse");
            return false;
          }
          toast.success(act.kind === "pause" ? "Purse paused" : act.kind === "unpause" ? "Purse unpaused" : "Information asked for");
          if (res.data) setP(res.data);
          router.refresh();
        }}
      />
    </div>
  );
};

export default PurseDetail;
