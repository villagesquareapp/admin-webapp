"use client";

import { toast } from "sonner";
import ReasonModal from "@/app/components/shared/ReasonModal";
import {
  clearLiveText,
  forceEndLivestream,
  liftLiveRemoval,
  removeFromLive,
  removeFromStage,
  setLiveListOverride,
} from "@/app/api/livestream";

// The main API's clear route takes title and goal_title (since PR #271).
export const CLEAR_LIVE_TEXT_ENABLED = true;

export const PLACEMENT: Record<LiveListOverride, { label: string; action: string; text: string; tone: string; icon: string }> = {
  pin: {
    label: "Pinned",
    action: "Pin to top",
    text: "It shows first in the live list.",
    tone: "bg-lightprimary text-primary",
    icon: "solar:pin-bold-duotone",
  },
  down: {
    label: "Pushed down",
    action: "Push down",
    text: "It shows after the other lives in the list.",
    tone: "bg-lightwarning text-warning",
    icon: "solar:arrow-down-bold-duotone",
  },
  hide: {
    label: "Hidden",
    action: "Hide from list and search",
    text: "It no longer shows in the live list or in search.",
    tone: "bg-lighterror text-error",
    icon: "solar:eye-closed-bold-duotone",
  },
};

const END_REASON: Record<string, string> = {
  host_ended: "Host ended it",
  time_limit: "Time limit",
  host_dropped: "Host dropped",
  paused_too_long: "Paused too long",
  staff: "VillageSquare ended it",
  server: "Media server",
  cancelled: "Cancelled",
};
export const endReasonLabel = (reason?: string | null) =>
  reason ? END_REASON[reason] ?? reason.replace(/_/g, " ") : "Not recorded";

const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact" }).format(n || 0);

// Lives store their duration in seconds: "40 min", or h:mm:ss when it isn't whole minutes.
export const formatLiveDuration = (seconds?: number | null) => {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  if (!s) return "—";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (!h && !sec) return `${m} min`;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${h}:${pad(m)}:${pad(sec)}`;
};

// A running live shows who is watching now; an ended one the count when it ended.
export const viewerFigure = (s: Pick<ILivestreams, "status" | "users" | "live_viewers">) =>
  s.status === "live"
    ? { value: s.live_viewers == null ? "—" : compact(s.live_viewers), label: "watching" }
    : { value: compact(s.users), label: "at end" };

const chip = "text-[10px] font-semibold px-1.5 py-0.5 rounded-full whitespace-nowrap";

// The app lists a live only once its video is up; Trybe lives are seen only inside their Trybe.
export const LiveBadges = ({
  s,
}: {
  s: {
    status: string;
    hls_ready?: boolean;
    trybe?: ILivestreamTrybe | null;
    list_override?: LiveListOverride | null;
    list_override_reason?: string | null;
  };
}) => (
  <>
    {s.list_override && PLACEMENT[s.list_override] && (
      <span className={`${chip} ${PLACEMENT[s.list_override].tone}`} title={s.list_override_reason || PLACEMENT[s.list_override].text}>
        {PLACEMENT[s.list_override].label}
      </span>
    )}
    {s.status === "live" && s.hls_ready === false && (
      <span className={`${chip} bg-lightwarning text-warning`} title="Its video isn't up yet, so the app doesn't list it">
        Not listed yet
      </span>
    )}
    {s.trybe && (
      <span className={`${chip} bg-lightsecondary text-secondary max-w-[160px] truncate`} title={s.trybe.name ?? "Trybe"}>
        Trybe{s.trybe.name ? ` · ${s.trybe.name}` : ""}
      </span>
    )}
  </>
);

export const EndLiveModal = ({
  streamId,
  title,
  open,
  onClose,
  onDone,
}: {
  streamId: string;
  title?: string | null;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) => (
  <ReasonModal
    open={open}
    title="End this live now?"
    text="The live ends for the host and everyone watching. Your reason goes in the staff log."
    subject={title || "Untitled stream"}
    confirmLabel="End live"
    icon="solar:stop-circle-bold-duotone"
    placeholder="Why are you ending it?"
    maxLength={200}
    onClose={onClose}
    onConfirm={async (reason) => {
      const res = await forceEndLivestream(streamId, reason);
      if (!res?.status) {
        toast.error(res?.message || "Failed to end stream");
        return false;
      }
      toast.success("Livestream ended");
      onDone();
    }}
  />
);

// Pin, push down, hide, or (clear) put it back in its normal place, with a reason.
export const PlacementModal = ({
  streamId,
  title,
  action,
  onClose,
  onDone,
}: {
  streamId: string;
  title?: string | null;
  action: LiveListOverride | "clear" | null;
  onClose: () => void;
  onDone: () => void;
}) => {
  const p = action && action !== "clear" ? PLACEMENT[action] : null;
  return (
    <ReasonModal
      open={!!action}
      title={p ? `${p.action}?` : "Clear the list placement?"}
      text={`${p ? p.text : "It goes back to its normal place in the list and in search."} Your reason goes in the staff log.`}
      subject={title || "Untitled stream"}
      confirmLabel={p ? p.action : "Clear"}
      color={action === "hide" ? "failure" : action === "clear" ? "success" : "primary"}
      icon={p ? p.icon : "solar:restart-bold-duotone"}
      placeholder="Why? (3 to 200 characters)"
      maxLength={200}
      onClose={onClose}
      onConfirm={async (reason) => {
        const res = await setLiveListOverride(streamId, action === "clear" ? null : action!, reason);
        if (!res?.status) {
          toast.error(res?.message || "The placement wasn't changed");
          return false;
        }
        toast.success(p ? `${p.label}` : "Placement cleared");
        onDone();
      }}
    />
  );
};

const CLEAR: Record<LiveClearField, { title: string; text: string; done: string }> = {
  title: { title: "Clear the title?", text: "Everyone in the live sees it go.", done: "Title cleared" },
  goal_title: { title: "Clear the goal text?", text: "Everyone in the live sees it go.", done: "Goal text cleared" },
  pin: { title: "Clear the pinned comment?", text: "It's unpinned for everyone in the live.", done: "Pin cleared" },
};

export const ClearTextModal = ({
  streamId,
  field,
  current,
  onClose,
  onDone,
}: {
  streamId: string;
  field: LiveClearField | null;
  current?: string | null;
  onClose: () => void;
  onDone: () => void;
}) => (
  <ReasonModal
    open={!!field}
    title={field ? CLEAR[field].title : ""}
    text={`${field ? CLEAR[field].text : ""} Your reason goes in the staff log.`}
    subject={current || undefined}
    confirmLabel="Clear"
    icon="solar:eraser-bold-duotone"
    placeholder="Why? (3 to 200 characters)"
    maxLength={200}
    onClose={onClose}
    onConfirm={async (reason) => {
      const res = await clearLiveText(streamId, field!, reason);
      if (!res?.status) {
        toast.error(res?.message || "It wasn't cleared");
        return false;
      }
      toast.success(CLEAR[field!].done);
      onDone();
    }}
  />
);

export type PersonAction = "stage" | "live" | "lift";

const PERSON_ACTION: Record<
  PersonAction,
  {
    title: string;
    text: string;
    confirm: string;
    color: "failure" | "warning" | "success";
    icon: string;
    done: string;
    noChange: string;
    call: (streamId: string, userId: string, reason: string) => Promise<{ status: boolean; message?: string; data?: unknown }>;
  }
> = {
  stage: {
    title: "Take them off the stage?",
    text: "They go back to watching. Your reason goes in the staff log.",
    confirm: "Remove from stage",
    color: "warning",
    icon: "solar:user-minus-rounded-bold-duotone",
    done: "Removed from the stage",
    noChange: "They weren't on the stage",
    call: removeFromStage,
  },
  live: {
    title: "Remove them from the live?",
    text: "They leave the live and can't come back in until staff lift it. Your reason goes in the staff log.",
    confirm: "Remove from the live",
    color: "failure",
    icon: "solar:user-block-rounded-bold-duotone",
    done: "Removed from the live",
    noChange: "They were already removed",
    call: removeFromLive,
  },
  lift: {
    title: "Lift this removal?",
    text: "They can come back into the live. Your reason goes in the staff log.",
    confirm: "Lift",
    color: "success",
    icon: "solar:user-check-rounded-bold-duotone",
    done: "Removal lifted",
    noChange: "Nothing was lifted",
    call: liftLiveRemoval,
  },
};

// Off the stage, out of the live, or let back in: each with a reason.
export const PersonActionModal = ({
  streamId,
  target,
  onClose,
  onDone,
}: {
  streamId: string;
  target: { action: PersonAction; user: ILivestreamPerson } | null;
  onClose: () => void;
  onDone: () => void;
}) => {
  const a = target ? PERSON_ACTION[target.action] : null;
  const who = target ? (target.user.username ? `@${target.user.username}` : target.user.name || "this person") : undefined;
  return (
    <ReasonModal
      open={!!target}
      title={a?.title ?? ""}
      text={a?.text}
      subject={who}
      confirmLabel={a?.confirm ?? ""}
      color={a?.color}
      icon={a?.icon}
      placeholder="Why? (3 to 200 characters)"
      maxLength={200}
      onClose={onClose}
      onConfirm={async (reason) => {
        if (!target || !a) return;
        const res = await a.call(streamId, target.user.uuid, reason);
        if (!res?.status) {
          toast.error(res?.message || "It wasn't done");
          return false;
        }
        const d = res.data as { removed?: boolean; lifted?: boolean } | undefined;
        if (d?.removed ?? d?.lifted) toast.success(a.done);
        else toast.info(a.noChange);
        onDone();
      }}
    />
  );
};
