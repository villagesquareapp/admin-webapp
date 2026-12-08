"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Icon } from "@iconify/react";
import { Spinner } from "flowbite-react";
import type HlsType from "hls.js";
import { getLivePlayer } from "@/app/api/livestream";

const NOTHING: Record<string, string> = {
  no_stream: "This live has no video stream.",
  not_started: "It hasn't started yet.",
  no_recording: "No recording was kept for this live.",
};

// HLS in the browser: hls.js where Media Source works, else the native player
// (Safari). Loaded only when staff press play.
function useHls(video: HTMLVideoElement | null, player: ILivePlayer | null, onFatal: (message: string) => void) {
  useEffect(() => {
    const url = player?.url;
    if (!video || !url) return;
    let hls: HlsType | null = null;
    let cancelled = false;
    (async () => {
      const { default: Hls } = await import("hls.js");
      if (cancelled) return;
      if (Hls.isSupported()) {
        hls = new Hls({ lowLatencyMode: player.kind === "live" });
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (data.fatal) onFatal(player.kind === "live" ? "The live video stopped loading." : "The recording stopped loading.");
        });
        hls.loadSource(url);
        hls.attachMedia(video);
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = url;
      } else {
        onFatal("This browser can't play the video.");
        return;
      }
      video.play().catch(() => undefined);
    })();
    return () => {
      cancelled = true;
      hls?.destroy();
      video.removeAttribute("src");
    };
  }, [video, player, onFatal]);
}

// Watch a live as staff, read only: the live while it runs, the recording
// after. Shows the cover until play is pressed.
const StaffPlayer = ({
  streamId,
  status,
  cover,
  landscape,
}: {
  streamId: string;
  status: string;
  cover?: string | null;
  landscape: boolean;
}) => {
  // A callback ref, so the player attaches once the video element exists.
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [player, setPlayer] = useState<ILivePlayer | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const onFatal = useCallback((message: string) => setNote(message), []);
  useHls(video, player, onFatal);

  const live = status === "live";
  const canWatch = live || status === "ended" || status === "saved";
  const playing = !!player?.url;

  const start = async () => {
    setBusy(true);
    setNote(null);
    const res = await getLivePlayer(streamId);
    setBusy(false);
    if (!res?.status || !res.data) {
      setNote(res?.message || "Couldn't load the video");
      return;
    }
    if (res.data.kind === null) setNote(NOTHING[res.data.reason] ?? "Nothing to play.");
    setPlayer(res.data);
  };

  return (
    <div
      className={`relative w-full mx-auto rounded-xl overflow-hidden bg-black/40 ${
        landscape ? "aspect-video max-w-full" : "aspect-[9/16] max-w-[440px]"
      }`}
    >
      {playing ? (
        <video ref={setVideo} controls muted playsInline className="absolute inset-0 size-full object-contain bg-black" />
      ) : (
        <>
          {cover && <Image src={cover} alt="" fill sizes="(min-width:1024px) 45vw, 90vw" className="object-cover" />}
          {canWatch && (
            <div className="absolute inset-0 grid place-items-center">
              <button
                onClick={start}
                disabled={busy}
                className="flex items-center gap-2 rounded-full bg-black/60 hover:bg-black/75 text-white text-sm font-semibold px-4 py-2.5 transition disabled:opacity-60"
              >
                {busy ? <Spinner size="sm" light /> : <Icon icon="solar:play-bold" height={18} />}
                {live ? "Watch live" : "Watch recording"}
              </button>
            </div>
          )}
        </>
      )}
      <span className="absolute top-3 left-3 flex items-center gap-1.5 text-[11px] font-semibold text-white bg-black/50 px-2 py-1 rounded-full pointer-events-none">
        <Icon icon="solar:videocamera-record-bold" height={13} />
        {playing ? (player?.kind === "live" ? "Live · staff view" : "Recording") : "Livestream"}
      </span>
      {note && (
        <p className="absolute bottom-3 inset-x-3 text-center text-xs text-white bg-black/60 rounded-md px-2 py-1.5">{note}</p>
      )}
    </div>
  );
};

export default StaffPlayer;
