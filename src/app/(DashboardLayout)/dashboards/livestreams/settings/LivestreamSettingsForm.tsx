"use client";

import { useEffect, useMemo, useState } from "react";
import { Spinner, TextInput, ToggleSwitch } from "flowbite-react";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import CardBox from "@/app/components/shared/CardBox";
import { Button } from "@/app/components/shared/Button";
import { saveLivestreamSettings } from "@/app/api/livestream";
import { getSearchUser } from "@/app/api/user";
import { usePermissions } from "@/utils/permissions";

type Switches = Record<string, boolean>;
type MeterLevel = { min: string; per_min: string; per_viewers: string };
type Meter = {
  buzzing: MeterLevel;
  lively: MeterLevel;
  window_seconds: string;
  smooth_seconds: string;
  hold_seconds: string;
};
type Draft = {
  livestream_time_limit_minutes: string;
  livestream_followers_to_go_live: string;
  livestream_replay_days: string;
  livestream_followers_exempt_user_ids: ILivestreamPerson[];
  livestream_big_gift_coins: string;
  livestream_room_meter: Meter;
  livestream_games: Switches;
  coin_live_prize_modes: Switches;
  coin_live_payers: Switches;
  coin_daily_give_limit: string;
  coin_daily_receive_limit: string;
};
type Name = keyof Draft;

const GAMES: [string, string][] = [
  ["trivia", "Trivia"],
  ["lyric", "Finish the lyric"],
  ["guess_price", "Guess the price"],
  ["hot_seat", "Hot seat"],
  ["alo", "Àlọ́ (riddles)"],
  ["palaver", "Palaver"],
];
const PRIZE_MODES: [string, string, string][] = [
  ["first_right", "First right", "The first right answers win"],
  ["i_pick", "I pick", "The host picks from the right answers"],
  ["no_question", "No question", "The host picks from the people watching"],
  ["games", "Games", "Prizes for right answers in live games"],
];
const PAYERS: [string, string, string][] = [
  ["my_gifts", "Gifts from me", "The host pays out gifts they hold"],
  ["my_coins", "Coins from me", "The host pays out of their Coins"],
  ["sponsor", "Sponsor", "A viewer pays for the prizes"],
];
// Prize-for-right-answer modes: off until the lawyer clears them.
const LAWYER_MODES = ["first_right", "i_pick", "games"];

const NUMBER_RULES: Partial<Record<Name, { min: number; max: number }>> = {
  livestream_time_limit_minutes: { min: 5, max: 240 },
  livestream_followers_to_go_live: { min: 0, max: 10_000_000 },
  livestream_replay_days: { min: 0, max: 3650 },
  livestream_big_gift_coins: { min: 1, max: 100_000_000 },
  coin_daily_give_limit: { min: 1, max: 100_000_000 },
  coin_daily_receive_limit: { min: 1, max: 100_000_000 },
};
const METER_LEVELS: ["buzzing" | "lively", string][] = [
  ["buzzing", "Buzzing"],
  ["lively", "Lively"],
];
const METER_LEVEL_FIELDS: [keyof MeterLevel, string, number][] = [
  ["min", "Least activity", 0],
  ["per_min", "Per minute", 0],
  ["per_viewers", "Per viewers", 1],
];
const METER_SECONDS: ["window_seconds" | "smooth_seconds" | "hold_seconds", string, number][] = [
  ["window_seconds", "Window (s)", 1],
  ["smooth_seconds", "Smoothing (s)", 0],
  ["hold_seconds", "Hold (s)", 0],
];

const CARDS: { title: string; keys: Name[] }[] = [
  {
    title: "Going live",
    keys: [
      "livestream_time_limit_minutes",
      "livestream_followers_to_go_live",
      "livestream_followers_exempt_user_ids",
      "livestream_replay_days",
    ],
  },
  { title: "Gifts and room meter", keys: ["livestream_big_gift_coins", "livestream_room_meter"] },
  { title: "Games", keys: ["livestream_games"] },
  {
    title: "Money",
    keys: ["coin_live_prize_modes", "coin_live_payers", "coin_daily_give_limit", "coin_daily_receive_limit"],
  },
];

const str = (v: unknown) => (v == null ? "" : String(v));
const whole = (v: string) => (/^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN);
const fmt = (n: number) => n.toLocaleString("en");

const meterDraft = (v: any): Meter => ({
  buzzing: { min: str(v?.buzzing?.min), per_min: str(v?.buzzing?.per_min), per_viewers: str(v?.buzzing?.per_viewers) },
  lively: { min: str(v?.lively?.min), per_min: str(v?.lively?.per_min), per_viewers: str(v?.lively?.per_viewers) },
  window_seconds: str(v?.window_seconds),
  smooth_seconds: str(v?.smooth_seconds),
  hold_seconds: str(v?.hold_seconds),
});

const fromSetting = (name: Name, value: unknown, users: ILivestreamPerson[]): Draft[Name] => {
  if (name === "livestream_followers_exempt_user_ids") {
    const byId = new Map(users.map((u) => [u.uuid, u]));
    return ((value as string[]) || []).map(
      (id) => byId.get(id) ?? { uuid: id, name: null, username: null, profile_picture: null }
    );
  }
  if (name === "livestream_room_meter") return meterDraft(value);
  if (NUMBER_RULES[name]) return str(value);
  return { ...(value as Switches) };
};

const toValue = (name: Name, draft: Draft): unknown => {
  const v = draft[name];
  if (name === "livestream_followers_exempt_user_ids") return (v as ILivestreamPerson[]).map((u) => u.uuid);
  if (name === "livestream_room_meter") {
    const m = v as Meter;
    const level = (l: MeterLevel) => ({ min: whole(l.min), per_min: whole(l.per_min), per_viewers: whole(l.per_viewers) });
    return {
      buzzing: level(m.buzzing),
      lively: level(m.lively),
      window_seconds: whole(m.window_seconds),
      smooth_seconds: whole(m.smooth_seconds),
      hold_seconds: whole(m.hold_seconds),
    };
  }
  if (NUMBER_RULES[name]) return whole(v as string);
  return v;
};

// What's wrong with a field, for the message under it; null when it's fine.
const problemOf = (name: Name, draft: Draft): string | null => {
  const rule = NUMBER_RULES[name];
  if (rule) {
    const n = whole(draft[name] as string);
    return Number.isNaN(n) || n < rule.min || n > rule.max ? `A whole number from ${fmt(rule.min)} to ${fmt(rule.max)}` : null;
  }
  if (name === "livestream_room_meter") {
    const m = draft.livestream_room_meter;
    for (const [level, label] of METER_LEVELS) {
      for (const [field, fieldLabel, min] of METER_LEVEL_FIELDS) {
        const n = whole(m[level][field]);
        if (Number.isNaN(n) || n < min || n > 1_000_000) return `${label} · ${fieldLabel}: a whole number from ${min} to 1,000,000`;
      }
    }
    for (const [field, label, min] of METER_SECONDS) {
      const n = whole(m[field]);
      if (Number.isNaN(n) || n < min || n > 1_000_000) return `${label}: a whole number from ${min} to 1,000,000`;
    }
  }
  return null;
};

const Field = ({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <label className="text-sm font-semibold">{label}</label>
    {children}
    {error ? <p className="text-[11px] text-error">{error}</p> : hint ? <p className="text-[11px] text-darklink">{hint}</p> : null}
  </div>
);

const SwitchRow = ({
  label,
  desc,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  desc?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) => (
  <div className="flex items-start justify-between gap-4 py-2.5 border-b border-ld last:border-0">
    <div>
      <div className="text-sm font-semibold">{label}</div>
      {desc && <div className="text-xs text-darklink mt-0.5">{desc}</div>}
    </div>
    <ToggleSwitch checked={checked} onChange={onChange} disabled={disabled} />
  </div>
);

const ExemptPicker = ({
  people,
  disabled,
  onChange,
}: {
  people: ILivestreamPerson[];
  disabled?: boolean;
  onChange: (people: ILivestreamPerson[]) => void;
}) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<IRandomUsers[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await getSearchUser(query);
        setResults(res?.data || []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const add = (u: IRandomUsers) => {
    if (!people.some((p) => p.uuid === u.uuid)) {
      onChange([...people, { uuid: u.uuid, name: u.name, username: u.username, profile_picture: u.profile_picture }]);
    }
    setQuery("");
  };

  return (
    <div className="rounded-xl border border-ld p-3 flex flex-col gap-3">
      {people.length ? (
        <div className="flex flex-wrap gap-2">
          {people.map((p) => (
            <span key={p.uuid} className="flex items-center gap-1.5 bg-lightprimary text-primary rounded-full ps-1 pe-2 py-0.5 text-xs font-medium">
              {p.profile_picture ? (
                <img src={p.profile_picture} alt="" className="size-5 rounded-full object-cover" />
              ) : (
                <Icon icon="solar:user-circle-bold" height={20} />
              )}
              {p.name || p.username || p.uuid.slice(0, 8)}
              {!disabled && (
                <button type="button" onClick={() => onChange(people.filter((x) => x.uuid !== p.uuid))} aria-label="Remove" className="hover:text-error">
                  <Icon icon="solar:close-circle-bold" height={14} />
                </button>
              )}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-xs text-darklink">Nobody is exempt.</p>
      )}
      {!disabled && (
        <>
          <TextInput
            icon={() => <Icon icon="solar:magnifer-linear" height={16} className="text-darklink" />}
            value={query}
            placeholder="Add someone: name, username or email"
            onChange={(e) => setQuery(e.target.value)}
          />
          {(searching || results.length > 0 || query.trim()) && (
            <div className="max-h-56 overflow-y-auto -mx-1">
              {searching ? (
                <div className="flex justify-center py-4">
                  <Spinner size="sm" />
                </div>
              ) : results.length ? (
                results.map((u) => {
                  const on = people.some((p) => p.uuid === u.uuid);
                  return (
                    <button
                      key={u.uuid}
                      type="button"
                      disabled={on}
                      onClick={() => add(u)}
                      className="w-full flex items-center gap-3 px-2 py-1.5 rounded-lg text-left hover:bg-lightgray dark:hover:bg-white/5 disabled:opacity-50"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium truncate">{u.name}</span>
                        <span className="block text-xs text-darklink truncate">@{u.username}</span>
                      </span>
                      <Icon icon={on ? "solar:check-circle-bold" : "solar:add-circle-linear"} height={18} className={on ? "text-primary" : "text-darklink"} />
                    </button>
                  );
                })
              ) : (
                <p className="text-center text-xs text-darklink py-3">No users found</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

const minutes = (s: number) => (s % 60 === 0 ? `${s / 60} min` : `${s} s`);

const LivestreamSettingsForm = ({ data }: { data: ILivestreamSettings }) => {
  const { can } = usePermissions();
  const meta = useMemo(() => new Map(data.settings.map((s) => [s.name, s])), [data.settings]);
  const initial = useMemo(
    () =>
      Object.fromEntries(
        data.settings.map((s) => [s.name, fromSetting(s.name as Name, s.value, data.exempt_users)])
      ) as Draft,
    [data]
  );
  const [draft, setDraft] = useState<Draft>(initial);
  const [saved, setSaved] = useState<Draft>(initial);
  const [saving, setSaving] = useState<string | null>(null);

  const canManage = can("settings.manage");
  const editable = (name: Name) => canManage && meta.get(name)?.can_edit !== false;
  const set = <K extends Name>(name: K, value: Draft[K]) => setDraft((d) => ({ ...d, [name]: value }));
  const dirty = (name: Name) => JSON.stringify(toValue(name, draft)) !== JSON.stringify(toValue(name, saved));

  const save = async (title: string, keys: Name[]) => {
    const changed = keys.filter((k) => editable(k) && dirty(k));
    const bad = changed.map((k) => problemOf(k, draft)).find(Boolean);
    if (bad) {
      toast.error(bad);
      return;
    }
    setSaving(title);
    try {
      const res = await saveLivestreamSettings(Object.fromEntries(changed.map((name) => [name, toValue(name, draft)])));
      if (!res?.status || !res.data) {
        toast.error(res?.message || "Not saved");
        return;
      }
      const values = Object.fromEntries(
        res.data.settings.map((s) => [s.name, fromSetting(s.name as Name, s.value, draft.livestream_followers_exempt_user_ids)])
      ) as Partial<Draft>;
      setSaved((s) => ({ ...s, ...values }));
      setDraft((d) => ({ ...d, ...values }));
      toast.success(`${title} saved`);
    } finally {
      setSaving(null);
    }
  };

  const number = (name: Name, label: string, hint: string, suffix?: string) => (
    <Field label={label} hint={hint} error={dirty(name) ? problemOf(name, draft) : null}>
      <TextInput
        type="number"
        inputMode="numeric"
        value={draft[name] as string}
        disabled={!editable(name)}
        addon={suffix}
        onChange={(e) => set(name, e.target.value as Draft[Name])}
      />
    </Field>
  );

  const switches = (name: "livestream_games" | "coin_live_prize_modes" | "coin_live_payers", rows: [string, string, string?][]) => (
    <div>
      {rows.map(([key, label, desc]) => (
        <SwitchRow
          key={key}
          label={label}
          desc={desc}
          checked={!!draft[name][key]}
          disabled={!editable(name)}
          onChange={(v) => set(name, { ...draft[name], [key]: v })}
        />
      ))}
    </div>
  );

  const footer = (card: (typeof CARDS)[number]) => {
    const changed = card.keys.some((k) => editable(k) && dirty(k));
    const locked = card.keys.every((k) => !editable(k));
    return locked ? null : (
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-ld">
        {changed && (
          <Button color="light" size="sm" disabled={!!saving} onClick={() => setDraft((d) => ({ ...d, ...Object.fromEntries(card.keys.map((k) => [k, saved[k]])) }))}>
            Undo
          </Button>
        )}
        <Button color="primary" size="sm" disabled={!changed || !!saving} onClick={() => save(card.title, card.keys)}>
          {saving === card.title && <Spinner size="sm" light />}
          Save
        </Button>
      </div>
    );
  };

  const meter = draft.livestream_room_meter;
  const setMeter = (next: Meter) => set("livestream_room_meter", next);
  const moneyLocked = CARDS[3].keys.every((k) => !editable(k));
  const timers = data.fixed_timers;

  return (
    <div className="grid grid-cols-12 gap-5 items-start">
      <div className="col-span-12 xl:col-span-6 flex flex-col gap-5">
        <CardBox>
          <h5 className="card-title">Going live</h5>
          {number("livestream_time_limit_minutes", "Time limit", "5 to 240 minutes; lives end when it runs out.", "min")}
          {number("livestream_followers_to_go_live", "Followers needed to go live", "0 means anyone can go live.")}
          <Field label="Exempt from the followers rule" hint="These people can go live whatever their follower count.">
            <ExemptPicker
              people={draft.livestream_followers_exempt_user_ids}
              disabled={!editable("livestream_followers_exempt_user_ids")}
              onChange={(people) => set("livestream_followers_exempt_user_ids", people)}
            />
          </Field>
          {number(
            "livestream_replay_days",
            "Replays offered for",
            "Days a finished live's replay stays offered. 0 keeps replays; set it before the media server starts deleting live files.",
            "days"
          )}
          {footer(CARDS[0])}
        </CardBox>

        <CardBox>
          <h5 className="card-title">Gifts and room meter</h5>
          {number("livestream_big_gift_coins", "Big gift line", "A gift worth this many Coins or more per person shows as big.", "Coins")}
          <Field
            label="Room meter"
            hint="Thresholds for when a live reads Buzzing or Lively in the list; below Lively it reads Calm."
            error={dirty("livestream_room_meter") ? problemOf("livestream_room_meter", draft) : null}
          >
            <div className="rounded-xl border border-ld p-3 flex flex-col gap-3">
              {METER_LEVELS.map(([level, label]) => (
                <div key={level}>
                  <p className="text-xs font-semibold text-darklink uppercase tracking-wide mb-1.5">{label}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {METER_LEVEL_FIELDS.map(([field, fieldLabel]) => (
                      <div key={field}>
                        <p className="text-[11px] text-darklink mb-1">{fieldLabel}</p>
                        <TextInput
                          sizing="sm"
                          type="number"
                          value={meter[level][field]}
                          disabled={!editable("livestream_room_meter")}
                          onChange={(e) => setMeter({ ...meter, [level]: { ...meter[level], [field]: e.target.value } })}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <div className="grid grid-cols-3 gap-2">
                {METER_SECONDS.map(([field, label]) => (
                  <div key={field}>
                    <p className="text-[11px] text-darklink mb-1">{label}</p>
                    <TextInput
                      sizing="sm"
                      type="number"
                      value={meter[field]}
                      disabled={!editable("livestream_room_meter")}
                      onChange={(e) => setMeter({ ...meter, [field]: e.target.value })}
                    />
                  </div>
                ))}
              </div>
            </div>
          </Field>
          {footer(CARDS[1])}
        </CardBox>

        <CardBox>
          <h5 className="card-title">Games</h5>
          <p className="text-xs text-darklink">A game that's off isn't offered to hosts.</p>
          {switches("livestream_games", GAMES)}
          {footer(CARDS[2])}
        </CardBox>
      </div>

      <div className="col-span-12 xl:col-span-6 flex flex-col gap-5">
        <CardBox>
          <div className="flex items-center justify-between gap-2">
            <h5 className="card-title">Money</h5>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-lightwarning text-warning flex items-center gap-1">
              <Icon icon="solar:lock-keyhole-minimalistic-bold" height={12} /> Super admins only
            </span>
          </div>
          {moneyLocked && <p className="text-xs text-darklink">Only super admins can change these.</p>}

          <div className="rounded-lg bg-lightwarning/60 dark:bg-lightwarning/10 p-3 flex gap-2.5">
            <Icon icon="solar:danger-triangle-bold-duotone" height={20} className="text-warning shrink-0" />
            <p className="text-xs">
              Prize-for-right-answer modes (First right, I pick and Games) stay off until the lawyer clears them.
              {LAWYER_MODES.some((m) => draft.coin_live_prize_modes[m]) && (
                <span className="block font-semibold text-error mt-1">One of them is on.</span>
              )}
            </p>
          </div>
          <p className="text-sm font-semibold mt-1">Fair share modes</p>
          {switches("coin_live_prize_modes", PRIZE_MODES)}
          <p className="text-sm font-semibold mt-1">Who can pay for prizes</p>
          {switches("coin_live_payers", PAYERS)}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
            {number("coin_daily_give_limit", "Daily Coins given", "Per person, per Lagos day.", "Coins")}
            {number("coin_daily_receive_limit", "Daily Coins received", "Per person, per Lagos day.", "Coins")}
          </div>
          {footer(CARDS[3])}
        </CardBox>

        <CardBox>
          <div className="flex items-center justify-between gap-2">
            <h5 className="card-title">Hold and pause timers</h5>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-lightgray dark:bg-dark text-darklink">Fixed</span>
          </div>
          <p className="text-xs text-darklink">Set in the app's code, so they can't be changed here.</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              ["Host hold", timers.host_hold_seconds, "The live waits this long for a host who dropped"],
              ["Seat hold", timers.seat_hold_seconds, "A co-host's seat waits this long after they drop"],
              ["Pause", timers.pause_seconds, "A paused live ends after this"],
              ["Joining", timers.joining_seconds, "Someone coming on stage has this long to connect"],
            ].map(([label, seconds, hint]) => (
              <div key={label as string} className="rounded-lg bg-lightgray dark:bg-dark p-3">
                <p className="text-[10.5px] uppercase tracking-wide text-darklink font-semibold">{label}</p>
                <p className="text-lg font-bold tabular-nums">{minutes(seconds as number)}</p>
                <p className="text-[10.5px] text-darklink">{hint}</p>
              </div>
            ))}
          </div>
        </CardBox>
      </div>
    </div>
  );
};

export default LivestreamSettingsForm;
