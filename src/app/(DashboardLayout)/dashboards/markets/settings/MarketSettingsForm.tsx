"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Spinner, TextInput, ToggleSwitch } from "flowbite-react";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import { Button } from "@/app/components/shared/Button";
import { saveMarketSettingsGroup } from "@/app/api/market-v2";
import { at, Section, words } from "../marketV2Ui";

type Values = Record<string, unknown>;

const GROUPS: Record<string, { title: string; help: string }> = {
  launch: { title: "Launch switches", help: "Things that change how listing works today." },
  features: {
    title: "Features",
    help: "Turn whole Marketsquare features on or off. While the Purse or auctions are off, bidding and paying for a win wait, and no auction ends.",
  },
  listings: { title: "Listings", help: "Listing rules, review times shown to sellers, and the price check." },
  stores: { title: "Stores", help: "" },
  reviews: { title: "Reviews", help: "" },
  location: { title: "Location", help: "Distances buyers can pick (km)." },
  offers: { title: "Offers", help: "" },
  handover: { title: "Handover code", help: "" },
  appeals: { title: "Appeals", help: "" },
  strikes: { title: "Strikes", help: "" },
  market_hour: { title: "Market Hour", help: "Every evening, Lagos time." },
  market_day: {
    title: "Market Day",
    help: "One day a week, in lanes. Lagos time. Remove every lane for no Market Day: people can ask to be told when the next one is set.",
  },
  flash: { title: "Flash deals", help: "" },
  promote: { title: "Promote", help: "Prices are Coins a day per placement; longer runs cost less a day." },
  purse: { title: "Purse", help: "Naira amounts, fees and limits for each level." },
  auctions: { title: "Auctions", help: "" },
};

// Field names that read better spelt out.
const LABELS: Record<string, string> = {
  expiry_on: "Listings expire",
  listing_review_on: "Every new listing waits for staff",
  one_per_person: "One store per person",
  purse: "Purse: adding money and paying",
  withdrawals: "Purse: withdrawals (close only if the payment company is down or you suspect fraud)",
  price_drop_push: "Push price drops on saved items",
  item_check_on: "Check listings that mention a prohibited item",
  old_app_reviews: "Show reviews from the old app",
  report_reply_working_days: "Reply to a reported review within (working days)",
  title_min: "Title at least (characters)",
  title_max: "Title at most (characters)",
  photos_max: "Photos at most",
  run_days: "A listing runs for (days)",
  review_hint_minutes: "Review usually takes (minutes)",
  price_check_hint_minutes: "Price check usually takes (minutes)",
  price_check_low_pct: "Check prices under (% of usual)",
  price_check_high_pct: "Check prices over (% of usual)",
  price_check_min_samples: "Live listings needed to compare",
  page_size: "Listings per page",
  radius_km: "Distances (km)",
  default_radius_km: "Default distance (km)",
  hours: "An offer lasts (hours)",
  code_tries: "Wrong code tries",
  lock_minutes: "Locked after that for (minutes)",
  received_hours: "Buyer confirms within (hours)",
  window_days: "Appeal within (days)",
  reply_working_days: "We reply within (working days)",
  pause_after: "Strikes that pause",
  pause_days: "Paused for (days)",
  clear_after_days: "A strike clears after (days)",
  start: "Starts",
  end: "Ends",
  auction_close: "Auctions close",
  deal_slots: "Flash deal slots",
  auction_slots: "Auction slots",
  weekday: "Day (0 Sunday to 6 Saturday)",
  lanes: "Lanes",
  min_discount_pct: "Flash price at least (% off)",
  price_days: "Compared with the price of the last (days)",
  claim_minutes: "A claim holds for (minutes)",
  change_until_minutes: "Seller can change until (minutes before)",
  price_search: "Top of search (Coins a day)",
  price_home: "Home row (Coins a day)",
  price_both: "Both (Coins a day)",
  durations: "Run lengths",
  search_top: "Promoted at the top of search",
  home_row: "Promoted in the Home row",
  min_age: "Minimum age",
  pin_tries: "Wrong PIN tries",
  pin_lock_minutes: "PIN locked for (minutes)",
  withdraw_fee: "Withdrawal fee (₦)",
  new_bank_hours: "New bank account usable after (hours)",
  new_money_hours: "New money withdrawable after (hours)",
  pin_reset_hours: "No withdrawals after a PIN reset for (hours)",
  auto_release_hours: "Money released without the code after (hours)",
  final_days: "Final after (days)",
  dispute_reply_days: "Seller replies to a problem within (days)",
  dispute_decide_days: "Staff decide within (days)",
  return_confirm_days: "Seller confirms a return within (days)",
  second_look_days: "Second look can be asked within (days)",
  info_request_working_days: "Answer an information request within (working days)",
  buyer_fee_pct: "Buyer fee (%)",
  seller_fee_pct: "Seller fee (%)",
  levels: "Levels",
  business_sales_month: "Business sales a month before level 3 (₦)",
  deposit_pct: "Bid deposit (%)",
  late_reset_minutes: "A late bid adds (minutes)",
  withdraw_minutes: "A bid can be withdrawn within (minutes)",
  no_cancel_hours: "Seller can't cancel in the last (hours)",
  pay_hours: "Winner pays within (hours)",
  pay_reminder_hours: "Remind the winner to pay at (hours left)",
  second_chance_hours: "Second chance offer lasts (hours)",
  max_start_days: "Starts at most (days ahead)",
  steps: "Bid steps",
  ending_soon_minutes: "Ending soon (minutes)",
  hot_bids: "Hot after (bids)",
  // inside lists
  key: "Key",
  name: "Name",
  category_ids: "Category ids",
  aliases: "Names that match",
  days: "Days",
  off_pct: "% off",
  level: "Level",
  hold_max: "Most on hold (₦)",
  withdraw_day: "Withdraw a day (₦)",
  bid_cap: "Bid cap (₦, 0 none)",
  up_to: "Up to (₦, 0 above)",
  step: "Step (₦)",
};

const label = (k: string) => LABELS[k] ?? words(k);
const TIME_KEYS = ["start", "end", "auction_close"];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const show = (v: unknown) =>
  typeof v === "boolean" ? (v ? "On" : "Off") : Array.isArray(v) ? (v.length && typeof v[0] === "object" ? `${v.length} entries` : v.join(", ")) : String(v);

// Comma lists keep what's typed until the box loses focus.
const ListInput = ({
  value,
  numbers,
  disabled,
  onChange,
}: {
  value: unknown[];
  numbers: boolean;
  disabled: boolean;
  onChange: (v: unknown[]) => void;
}) => {
  const [text, setText] = useState(value.join(", "));
  return (
    <TextInput
      sizing="sm"
      value={text}
      disabled={disabled}
      placeholder={numbers ? "e.g. 5, 10, 25" : "e.g. phones, gadgets"}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        const parts = text.split(",").map((s) => s.trim()).filter(Boolean);
        onChange(numbers ? parts.map(Number).filter((n) => Number.isFinite(n)) : parts);
      }}
    />
  );
};

const Input = ({
  name,
  value,
  shape,
  disabled,
  onChange,
}: {
  name: string;
  value: unknown;
  shape: unknown;
  disabled: boolean;
  onChange: (v: unknown) => void;
}) => {
  if (typeof shape === "boolean")
    return <ToggleSwitch checked={!!value} disabled={disabled} onChange={(v) => onChange(v)} label="" />;
  if (typeof shape === "number")
    return (
      <TextInput
        sizing="sm"
        type="number"
        step="any"
        min={0}
        className="w-32"
        value={value === "" || value == null ? "" : String(value)}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
      />
    );
  if (typeof shape === "string")
    return (
      <TextInput
        sizing="sm"
        type={TIME_KEYS.includes(name) ? "time" : "text"}
        className={TIME_KEYS.includes(name) ? "w-32" : "w-48"}
        value={String(value ?? "")}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  if (Array.isArray(shape)) {
    const first = shape[0];
    if (first && typeof first === "object") return null;
    const numbers = name === "category_ids" || typeof first === "number";
    return <ListInput value={(value as unknown[]) ?? []} numbers={numbers} disabled={disabled} onChange={onChange} />;
  }
  return null;
};

// A list of entries (Market Day lanes, run lengths, levels, bid steps), each
// shaped like the default's first entry.
const EntryList = ({
  name,
  value,
  shape,
  disabled,
  onChange,
}: {
  name: string;
  value: Values[];
  shape: Values;
  disabled: boolean;
  onChange: (v: Values[]) => void;
}) => {
  const keys = Object.keys(shape);
  const blank = () =>
    Object.fromEntries(
      keys.map((k) => [k, Array.isArray(shape[k]) ? [] : typeof shape[k] === "number" ? 0 : typeof shape[k] === "boolean" ? false : ""])
    );
  return (
    <div className="flex flex-col gap-2 w-full">
      {value.map((entry, i) => (
        <div key={i} className="rounded-lg border border-ld p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">
              {name === "lanes" ? String(entry.name || `Lane ${i + 1}`) : `${words(name).replace(/s$/, "")} ${i + 1}`}
            </span>
            {!disabled && (
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="text-xs text-error inline-flex items-center gap-1"
              >
                <Icon icon="solar:trash-bin-minimalistic-linear" height={14} /> Remove
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
            {keys.map((k) => (
              <label key={k} className="flex flex-col gap-1 text-xs text-darklink">
                {label(k)}
                <Input
                  name={k}
                  value={entry[k]}
                  shape={shape[k]}
                  disabled={disabled}
                  onChange={(v) => onChange(value.map((e, j) => (j === i ? { ...e, [k]: v } : e)))}
                />
              </label>
            ))}
          </div>
        </div>
      ))}
      {!disabled && (
        <button
          type="button"
          onClick={() => onChange([...value, blank()])}
          className="self-start text-xs font-semibold text-primary inline-flex items-center gap-1"
        >
          <Icon icon="solar:add-circle-linear" height={15} /> Add {name === "lanes" ? "a lane" : "an entry"}
        </button>
      )}
    </div>
  );
};

const GroupForm = ({ group }: { group: IMarketSettingsGroup }) => {
  const router = useRouter();
  const [values, setValues] = useState<Values>(group.values);
  const [busy, setBusy] = useState(false);
  const dirty = useMemo(() => !same(values, group.values), [values, group.values]);
  const meta = GROUPS[group.key] ?? { title: words(group.key), help: "" };
  const disabled = !group.can_edit || busy;

  const save = async () => {
    setBusy(true);
    const res = await saveMarketSettingsGroup(group.key, values);
    setBusy(false);
    if (!res?.status) {
      toast.error(res?.message || "Couldn't save");
      return;
    }
    toast.success(`${meta.title} saved`);
    if (res.data?.values) setValues(res.data.values);
    router.refresh();
  };

  return (
    <Section
      title={meta.title}
      extra={
        <div className="flex items-center gap-2 text-[11px] text-darklink">
          {group.super_admin_only && (
            <span className="inline-flex items-center gap-1">
              <Icon icon="solar:shield-keyhole-linear" height={13} /> Super admins
            </span>
          )}
          <span>
            {group.saved ? `Saved ${at(group.updated_at)}${group.updated_by?.name ? ` by ${group.updated_by.name}` : ""}` : "Using defaults"}
          </span>
        </div>
      }
    >
      {meta.help && <p className="text-xs text-darklink -mt-1">{meta.help}</p>}
      <div className="flex flex-col">
        {Object.entries(group.defaults).map(([k, shape]) => {
          const isEntries = Array.isArray(shape) && shape.length > 0 && typeof shape[0] === "object";
          const changed = !same(values[k], shape);
          return (
            <div key={k} className={`py-2 border-b border-ld last:border-0 ${isEntries ? "flex flex-col gap-2" : "flex items-center justify-between gap-4"}`}>
              <div className="min-w-0">
                <p className="text-sm">{label(k)}</p>
                {changed && !isEntries && <p className="text-[11px] text-darklink">Default {show(shape)}</p>}
                {changed && isEntries && <p className="text-[11px] text-darklink">Changed from the default ({show(shape)})</p>}
              </div>
              {isEntries ? (
                <EntryList
                  name={k}
                  value={(values[k] as Values[]) ?? []}
                  shape={(shape as Values[])[0]}
                  disabled={disabled}
                  onChange={(v) => setValues({ ...values, [k]: v })}
                />
              ) : (
                <Input name={k} value={values[k]} shape={shape} disabled={disabled} onChange={(v) => setValues({ ...values, [k]: v })} />
              )}
            </div>
          );
        })}
      </div>
      {group.can_edit && (
        <div className="flex justify-end gap-2 pt-1">
          <Button size="sm" color="light" disabled={!dirty || busy} onClick={() => setValues(group.values)}>
            Undo changes
          </Button>
          <Button size="sm" color="primary" disabled={!dirty || busy} onClick={save}>
            {busy && <Spinner size="sm" light />}
            Save {meta.title}
          </Button>
        </div>
      )}
    </Section>
  );
};

const MarketSettingsForm = ({ settings }: { settings: IMarketSettings }) => (
  <div className="grid grid-cols-12 gap-4">
    {settings.groups.map((g) => (
      <div key={g.key} className={["market_day", "purse", "auctions", "listings", "promote"].includes(g.key) ? "col-span-12" : "col-span-12 xl:col-span-6"}>
        <GroupForm group={g} />
      </div>
    ))}
  </div>
);

export default MarketSettingsForm;
