"use client";

import { toast } from "sonner";
import ReasonModal from "@/app/components/shared/ReasonModal";
import { forceEndLivestream } from "@/app/api/livestream";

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
export const LiveBadges = ({ s }: { s: { status: string; hls_ready?: boolean; trybe?: ILivestreamTrybe | null } }) => (
  <>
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
