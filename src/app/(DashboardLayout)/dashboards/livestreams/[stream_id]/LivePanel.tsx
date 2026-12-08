"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import CardBox from "@/app/components/shared/CardBox";
import { CLEAR_LIVE_TEXT_ENABLED, endReasonLabel } from "../livestreamUi";

const full = (n: number) => new Intl.NumberFormat("en").format(n || 0);

const STATE: Record<LiveState, { label: string; tone: string; icon: string; hint: string }> = {
  running: { label: "Running", tone: "bg-lightsuccess text-success", icon: "solar:play-circle-bold", hint: "On air" },
  held: {
    label: "Held",
    tone: "bg-lightwarning text-warning",
    icon: "solar:pause-circle-bold",
    hint: "The host dropped; the live waits for them",
  },
  paused: { label: "Paused", tone: "bg-lightinfo text-info", icon: "solar:pause-circle-bold", hint: "The host paused it" },
};

const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
};

const Figure = ({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) => (
  <div className="rounded-lg bg-lightgray dark:bg-dark p-3 min-w-0">
    <p className="text-[10.5px] uppercase tracking-wide text-darklink font-semibold">{label}</p>
    <p className="text-lg font-bold tabular-nums mt-0.5 truncate">{value}</p>
    {hint && <p className="text-[10.5px] text-darklink truncate">{hint}</p>}
  </div>
);

// Counts down from the seconds the API worked out when the page loaded.
const useSecondsGone = () => {
  const [gone, setGone] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setGone((g) => g + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return gone;
};

// While a live runs: who is watching, held or paused, time left and the goal.
export const LivePanel = ({
  live,
  onStage,
  title,
  onClear,
}: {
  live: ILivePanel;
  onStage: number;
  title?: string | null;
  onClear: (field: LiveClearField) => void;
}) => {
  const gone = useSecondsGone();
  const state = STATE[live.state] ?? STATE.running;
  const left = live.seconds_left == null ? null : live.seconds_left - gone;
  const heldLeft = live.held_seconds_left == null ? null : live.held_seconds_left - gone;
  const goal = live.goal;
  const percent = goal && goal.target > 0 ? Math.min(100, Math.floor((goal.progress / goal.target) * 100)) : 0;
  const pin = live.pinned_comment;

  return (
    <CardBox>
      <div className="flex items-center justify-between gap-2 mb-1">
        <h5 className="card-title">Live now</h5>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${state.tone}`} title={state.hint}>
          <Icon icon={state.icon} height={14} />
          {state.label}
          {live.state === "held" && heldLeft != null && heldLeft > 0 ? ` · ${clock(heldLeft)}` : ""}
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Figure label="Watching now" value={live.watching_now == null ? "—" : full(live.watching_now)} />
        <Figure label="Peak so far" value={live.peak_viewers == null ? "—" : full(live.peak_viewers)} />
        <Figure
          label="Time left"
          value={left == null ? "No limit" : left > 0 ? clock(left) : "Ending"}
          hint={live.ends_at ? "Time limit" : undefined}
        />
        <Figure label="On stage" value={onStage} hint="Host and co-hosts" />
      </div>
      {live.state === "paused" && <p className="text-xs text-darklink">Paused lives end after 5 minutes.</p>}

      <div className="rounded-lg border border-ld p-3 mt-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold flex items-center gap-1.5">
            <Icon icon="solar:target-linear" height={16} /> Goal
          </p>
          {goal && (
            <span className="text-xs text-darklink tabular-nums">
              {full(goal.progress)} / {full(goal.target)} Coins{goal.progress_live ? "" : " (last saved)"}
            </span>
          )}
        </div>
        {goal ? (
          <>
            <p className="text-sm mt-1 truncate">{goal.title || <span className="text-darklink">No goal text</span>}</p>
            {goal.gift && <p className="text-[11px] text-darklink">Counts {goal.gift.name}</p>}
            <div className="h-2 rounded-full bg-lightgray dark:bg-dark overflow-hidden mt-2">
              <div className="h-full bg-primary rounded-full" style={{ width: `${percent}%` }} />
            </div>
          </>
        ) : (
          <p className="text-sm text-darklink mt-1">No goal on this live.</p>
        )}
      </div>

      <div className="rounded-lg border border-ld p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold flex items-center gap-1.5">
            <Icon icon="solar:pin-linear" height={16} /> Pinned comment
          </p>
          {pin && (
            <button onClick={() => onClear("pin")} className="text-xs font-semibold bg-lightwarning text-warning px-2.5 py-1 rounded-md">
              Clear pin
            </button>
          )}
        </div>
        {pin ? (
          <div className="mt-1 min-w-0">
            <p className="text-sm break-words">{pin.message || <span className="text-darklink">No text</span>}</p>
            <p className="text-[11px] text-darklink truncate">
              {pin.author?.username ? `@${pin.author.username}` : pin.author?.name || "Unknown author"}
            </p>
          </div>
        ) : (
          <p className="text-sm text-darklink mt-1">
            {live.pinned_comment_unknown ? "Couldn't read the pinned comment just now." : "Nothing pinned."}
          </p>
        )}
      </div>

      {CLEAR_LIVE_TEXT_ENABLED && (title || goal?.title) && (
        <div className="flex flex-wrap gap-2">
          {title && (
            <button onClick={() => onClear("title")} className="text-xs font-semibold bg-lightwarning text-warning px-3 py-1.5 rounded-md">
              Clear title
            </button>
          )}
          {goal?.title && (
            <button onClick={() => onClear("goal_title")} className="text-xs font-semibold bg-lightwarning text-warning px-3 py-1.5 rounded-md">
              Clear goal text
            </button>
          )}
        </div>
      )}
    </CardBox>
  );
};

// After the end: why it ended and the audience; rows from before v2 have no numbers.
export const EndedFacts = ({ endReason, audience }: { endReason?: string | null; audience?: { unique_viewers: number; peak_viewers: number } }) => {
  const counted = (n?: number) => (n ? full(n) : "Not recorded");
  return (
    <CardBox>
      <h5 className="card-title mb-1">How it ended</h5>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Figure label="Ended because" value={<span className="text-base">{endReasonLabel(endReason)}</span>} />
        <Figure label="Unique viewers" value={<span className={audience?.unique_viewers ? "" : "text-base text-darklink"}>{counted(audience?.unique_viewers)}</span>} />
        <Figure label="Peak viewers" value={<span className={audience?.peak_viewers ? "" : "text-base text-darklink"}>{counted(audience?.peak_viewers)}</span>} />
      </div>
    </CardBox>
  );
};
