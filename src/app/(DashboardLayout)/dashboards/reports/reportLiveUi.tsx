"use client";

import Link from "next/link";
import { Icon } from "@iconify/react";
import CardBox from "@/app/components/shared/CardBox";

const liveHref = (id: string, tab?: string) => `/dashboards/livestreams/${id}${tab ? `?tab=${tab}` : ""}`;

// How old a report is, from the seconds the API worked out.
export const reportAge = (seconds?: number) => {
  if (seconds == null) return null;
  const m = Math.floor(seconds / 60);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.floor(h / 24)} d ago`;
};

// On a reports list: the report is on a live that is still running.
export const LiveNowBadge = ({ report }: { report: IReport }) =>
  report.on_live && report.live_id ? (
    <Link
      href={liveHref(report.live_id)}
      onClick={(e) => e.stopPropagation()}
      title="The live is still running"
      className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-error text-white"
    >
      <span className="size-1.5 rounded-full bg-white animate-pulse" />
      LIVE
    </Link>
  ) : null;

// Under a report row: the comment the person was reported for, and its live.
export const CommentInLive = ({ context }: { context?: IReportContext | null }) => {
  if (!context?.livestream_id) return null;
  return (
    <div className="flex items-center gap-1.5 text-xs text-darklink mt-0.5 max-w-[280px]">
      <Icon icon="solar:chat-round-line-linear" height={13} className="shrink-0" />
      {context.comment_text && (
        <span className="truncate" title={context.comment_text}>
          “{context.comment_text}”
        </span>
      )}
      <Link
        href={liveHref(context.livestream_id)}
        onClick={(e) => e.stopPropagation()}
        className="text-primary font-semibold shrink-0 hover:underline"
      >
        in a live
      </Link>
    </div>
  );
};

// On the report page: the comment, and the live it was written in.
export const CommentContextCard = ({ context }: { context?: IReportContext | null }) => {
  if (!context?.livestream_id) return null;
  const live = context.livestream;
  return (
    <CardBox>
      <h5 className="font-semibold mb-3">The comment in a live</h5>
      <div className="flex flex-col gap-3 text-sm">
        <p className="whitespace-pre-line break-words">
          {context.comment_text ? `“${context.comment_text}”` : <span className="text-darklink">The comment&apos;s text wasn&apos;t sent.</span>}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          <Link href={liveHref(context.livestream_id)} className="text-primary font-semibold truncate max-w-[260px]">
            {live?.title || "Untitled live"}
          </Link>
          {live?.status === "live" ? (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-error text-white">LIVE</span>
          ) : live ? (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-lightgray text-darklink dark:bg-dark capitalize">
              {live.status}
            </span>
          ) : (
            <span className="text-[11px] text-darklink">The live can&apos;t be found</span>
          )}
        </div>
        {live?.status === "live" && (
          <Link href={liveHref(context.livestream_id, "people")} className="text-xs font-semibold text-primary">
            Find them in the live →
          </Link>
        )}
      </div>
    </CardBox>
  );
};
