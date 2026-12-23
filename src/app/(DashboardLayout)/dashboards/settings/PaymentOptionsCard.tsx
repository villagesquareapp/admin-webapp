"use client";

import { useState } from "react";
import { ToggleSwitch } from "flowbite-react";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import CardBox from "@/app/components/shared/CardBox";
import { Button } from "@/app/components/shared/Button";
import { updatePaymentChannels } from "@/app/api/wallet";
import { usePermissions } from "@/utils/permissions";
import { inputClass } from "./settingsUi";

const KINDS: Record<string, string> = {
  card: "Card",
  bank_transfer: "Bank transfer",
  ussd: "USSD",
  google_play: "Google Play purchase",
  apple_pay: "App Store purchase",
};
const PLATFORMS = { all: "Android and iPhone", android: "Android only", ios: "iPhone only" };
// The iPhone app puts "Pay with" in front of each name; Android shows it as is.
const PHONES = [
  { platform: "ios", name: "iPhone", store: "apple_pay", review: "App Store", show: (label: string) => `Pay with ${label}` },
  { platform: "android", name: "Android", store: "google_play", review: "Google Play", show: (label: string) => label },
] as const;

const describe = (c: IPaymentChannel) =>
  [KINDS[c.key] ?? c.key, c.provider === "flutterwave" ? "Flutterwave" : null, PLATFORMS[c.platform]].filter(Boolean).join(" · ");

const same = (a: IPaymentChannel[], b: IPaymentChannel[]) =>
  a.length === b.length && a.every((c, i) => c.uuid === b[i].uuid && c.label.trim() === b[i].label && c.enabled === b[i].enabled);

const arrow = "p-1 rounded text-darklink hover:bg-lightgray dark:hover:bg-white/5 disabled:opacity-30";

export default function PaymentOptionsCard({ channels }: { channels: IPaymentChannel[] | null }) {
  const { can } = usePermissions();
  const allowed = can("settings.payments");
  const [saved, setSaved] = useState(channels ?? []);
  const [list, setList] = useState(saved);
  const [saving, setSaving] = useState(false);

  const change = (uuid: string, patch: Partial<IPaymentChannel>) =>
    setList((l) => l.map((c) => (c.uuid === uuid ? { ...c, ...patch } : c)));
  const move = (i: number, by: number) =>
    setList((l) => {
      const next = [...l];
      const [item] = next.splice(i, 1);
      next.splice(i + by, 0, item);
      return next;
    });

  const phones = PHONES.map((p) => ({
    ...p,
    offered: list.filter((c) => c.enabled && (c.platform === "all" || c.platform === p.platform)),
    storeOff: list.some((c) => c.key === p.store) && !list.some((c) => c.key === p.store && c.enabled),
  }));
  const empty = phones.find((p) => !p.offered.length);
  const problem = list.some((c) => !c.label.trim())
    ? "Every option needs a name."
    : empty
      ? `Keep at least one option on for ${empty.name}.`
      : null;
  const changed = !same(list, saved);

  const save = async () => {
    setSaving(true);
    try {
      const response = await updatePaymentChannels(
        list.map(({ uuid, label, enabled }) => ({ uuid, label: label.trim(), enabled }))
      );
      if (!response?.status || !response.data) throw new Error(response?.message || "Couldn't save the payment options");
      setSaved(response.data);
      setList(response.data);
      toast.success("Payment options saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <CardBox>
      <div className="p-2 flex flex-col gap-5">
        <div>
          <h5 className="text-base font-semibold">Payment options</h5>
          <p className="text-sm text-darklink mt-1 max-w-2xl">
            The ways to pay people see when they buy coins, in this order. Options that are off aren&apos;t shown.
          </p>
        </div>

        {!list.length ? (
          <p className="text-sm text-darklink">Couldn&apos;t load the payment options. Reload the page to try again.</p>
        ) : (
          <>
            <ul className="rounded-lg border border-ld divide-y divide-border dark:divide-darkborder">
              {list.map((c, i) => (
                <li key={c.uuid} className="flex items-center gap-3 p-3">
                  {allowed && (
                    <div className="flex flex-col shrink-0">
                      <button type="button" aria-label={`Move ${c.label} up`} disabled={i === 0 || saving} onClick={() => move(i, -1)} className={arrow}>
                        <Icon icon="solar:alt-arrow-up-linear" height={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${c.label} down`}
                        disabled={i === list.length - 1 || saving}
                        onClick={() => move(i, 1)}
                        className={arrow}
                      >
                        <Icon icon="solar:alt-arrow-down-linear" height={16} />
                      </button>
                    </div>
                  )}
                  <div className={`min-w-0 flex-1 ${c.enabled ? "" : "opacity-60"}`}>
                    <input
                      className={`${inputClass} max-w-sm ${c.label.trim() ? "" : "border-error"}`}
                      value={c.label}
                      maxLength={100}
                      disabled={!allowed || saving}
                      aria-label={`Name of ${KINDS[c.key] ?? c.key}`}
                      onChange={(e) => change(c.uuid, { label: e.target.value })}
                    />
                    <p className="text-xs text-darklink mt-1">{describe(c)}</p>
                  </div>
                  <div className="shrink-0">
                    <ToggleSwitch
                      checked={c.enabled}
                      disabled={!allowed || saving}
                      onChange={(enabled) => change(c.uuid, { enabled })}
                      aria-label={`Show ${c.label}`}
                    />
                  </div>
                </li>
              ))}
            </ul>

            <div className="grid gap-4 md:grid-cols-2">
              {phones.map((p) => (
                <div key={p.platform} className="rounded-lg bg-lightgray dark:bg-white/5 p-4">
                  <p className="text-xs font-semibold text-darklink mb-2">On {p.name}</p>
                  <ol className="flex flex-col gap-1 text-sm">
                    {p.offered.map((c) => (
                      <li key={c.uuid} className="break-words">
                        {p.show(c.label.trim() || "…")}
                      </li>
                    ))}
                  </ol>
                  {p.storeOff && (
                    <p className="text-xs text-warning mt-2">
                      A build in {p.review} review is only shown the {p.review} option, so reviewers would see no way to pay.
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className={`text-xs ${allowed && problem ? "text-error" : "text-darklink"}`}>
                {!allowed
                  ? "Only super admins can change these."
                  : (problem ?? "Applies the next time someone opens the coin top-up screen.")}
              </p>
              <Button color="primary" onClick={save} disabled={!allowed || saving || !changed || !!problem}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </>
        )}
      </div>
    </CardBox>
  );
}
