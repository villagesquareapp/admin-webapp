"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Spinner } from "flowbite-react";
import { Button } from "@/app/components/shared/Button";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import CardBox from "@/app/components/shared/CardBox";
import ResolveReportModal, { ReportAction } from "@/app/components/shared/ResolveReportModal";
import { getReportScreenshots } from "@/app/api/report";
import { PostOriginals, PrivatePictureGrid, usePrivateLinks } from "@/app/components/shared/PrivateFiles";
import { usePhotoViewer } from "@/app/components/shared/PhotoViewer";
import { Person, TrybeAvatar } from "../../trybes/trybeUi";
import { History, Records, RelatedReports, ReviewButtons, reviewerName } from "./ReportRecords";
import { CommentContextCard } from "../reportLiveUi";

const STATUS_COLOR: Record<string, string> = {
  open: "warning",
  in_review: "info",
  resolved: "success",
  dismissed: "gray",
};

const Screenshots = ({ report }: { report: IReportDetail }) => {
  const links = usePrivateLinks(() => getReportScreenshots(report.id));
  if (!report.attachments_count) return null;
  return (
    <CardBox>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h5 className="font-semibold">Reporter&apos;s screenshots ({report.attachments_count})</h5>
        {links.data ? (
          <span className="text-xs text-darklink">Links expire in {links.secondsLeft}s</span>
        ) : (
          <Button size="xs" color="light" onClick={links.open} disabled={links.loading}>
            {links.loading && <Spinner size="sm" light />}
            <Icon icon="solar:eye-linear" height={16} className="me-1" />
            Show screenshots
          </Button>
        )}
      </div>
      {links.data ? (
        <PrivatePictureGrid
          className="grid grid-cols-2 gap-3"
          title="Reporter's screenshots"
          note={`Links expire in ${links.secondsLeft}s`}
          photos={links.data.links.map((url, i) => ({ key: String(i), label: `Screenshot ${i + 1}`, url }))}
        />
      ) : (
        <p className="text-sm text-darklink">Opening them is logged against your account.</p>
      )}
    </CardBox>
  );
};

// Photos open in the viewer at full size; videos and other files still open
// in a new tab.
const TargetMedia = ({ media }: { media: NonNullable<IReportTarget["media"]> }) => {
  const photos = media.flatMap((m, i) =>
    m.media_type === "image" && m.url ? [{ key: m.uuid, title: `Photo ${i + 1}`, url: m.url }] : []
  );
  const { open, viewer } = usePhotoViewer(photos, { title: "Reported content" });
  return (
    <div className="flex flex-wrap gap-2">
      {media.map((m) => {
        const thumb = (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={m.thumbnail || m.url || ""}
            alt={m.media_type}
            className="size-24 rounded-lg object-cover bg-lightgray dark:bg-dark"
          />
        );
        return photos.some((p) => p.key === m.uuid) ? (
          <button
            key={m.uuid}
            type="button"
            onClick={() => open(m.uuid)}
            title="View photo"
            className="group relative cursor-zoom-in rounded-lg"
          >
            {thumb}
            <span className="absolute inset-0 grid place-items-center rounded-lg bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <Icon icon="solar:magnifer-zoom-in-linear" height={22} />
            </span>
          </button>
        ) : (
          <a key={m.uuid} href={m.url ?? "#"} target="_blank" rel="noreferrer noopener">
            {thumb}
          </a>
        );
      })}
      {viewer}
    </div>
  );
};

// In the viewer's own locale and time zone, which the server doesn't know:
// written once the page runs in the browser, so the server HTML matches.
const noSubscribe = () => () => {};
const When = ({ value }: { value?: string | null }) => {
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  if (!value) return null;
  return <time dateTime={value}>{inBrowser ? new Date(value).toLocaleString() : ""}</time>;
};

const Target = ({ target }: { target: IReportTarget | null }) => {
  if (!target) {
    return <p className="text-sm text-darklink">The reported item can&apos;t be loaded (it may have been deleted).</p>;
  }
  const removed = !!target.deleted_at;
  const heading = target.caption ?? target.title ?? target.name ?? target.username ?? target.uuid;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge color="gray" className="capitalize">{target.kind}</Badge>
        {target.status && <Badge color="light" className="capitalize">{target.status}</Badge>}
        {removed && <Badge color="failure">Deleted</Badge>}
        {target.is_duplicate && <Badge color="warning">Limited</Badge>}
        {target.is_anonymous && <Badge color="purple">Anonymous in the app</Badge>}
        {target.category && <Badge color="info">{target.category}</Badge>}
        {target.parent_post_id && <Badge color="gray">Reply</Badge>}
      </div>

      {target.kind === "trybe" ? (
        <div className="flex items-center gap-3">
          <TrybeAvatar src={target.avatar} name={target.name ?? "Trybe"} size={48} />
          <div>
            <Link href={`/dashboards/trybes/${target.uuid}`} className="font-semibold text-primary">
              {target.name}
            </Link>
            <p className="text-sm text-darklink">
              {target.subtitle ? `${target.subtitle} · ` : ""}
              {Number(target.member_count ?? 0).toLocaleString()} members
            </p>
          </div>
        </div>
      ) : (
        <p className="text-sm whitespace-pre-line break-words">{heading}</p>
      )}

      {target.media && target.media.length > 0 && <TargetMedia media={target.media} />}

      {target.author && (
        <div>
          <p className="text-xs text-darklink mb-1">
            {target.is_anonymous ? "Real author (hidden in the app)" : "Author"}
          </p>
          <Person user={target.author} />
        </div>
      )}
      {target.kind === "trybe" && !!target.admins?.length && (
        <div>
          <p className="text-xs text-darklink mb-1">Admins</p>
          <div className="flex flex-wrap gap-4">
            {target.admins.map((a) => (
              <Person key={a.uuid} user={a} />
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-darklink">
        {target.created_at && (
          <>
            Created <When value={target.created_at} />
          </>
        )}
        {removed && (
          <>
            {" "}· deleted <When value={target.deleted_at} />
          </>
        )}
      </p>

      {target.kind === "post" && (
        <Link href={`/dashboards/posts/${target.uuid}`} className="text-sm text-primary font-semibold">
          Open the post page →
        </Link>
      )}
      {target.kind === "post" && target.media?.some((m) => m.has_private_original) && <PostOriginals postId={target.uuid} />}
      {target.kind === "marketsquare" && (
        <Link href={`/dashboards/markets/products/${target.uuid}`} className="text-sm text-primary font-semibold">
          Open the product page →
        </Link>
      )}
      {target.kind === "marketsquare_store" && (
        <Link href={`/dashboards/markets/shops/${target.uuid}`} className="text-sm text-primary font-semibold">
          Open the store page →
        </Link>
      )}
      {target.kind === "africa-talent-challenge" && (
        <>
          {(target.occupation || target.votes_count != null) && (
            <p className="text-sm text-darklink">
              {target.occupation}
              {target.occupation && target.votes_count != null ? " · " : ""}
              {target.votes_count != null && `${Number(target.votes_count).toLocaleString()} votes`}
            </p>
          )}
          <Link href={`/dashboards/africa-talent-challenge/applications/${target.uuid}`} className="text-sm text-primary font-semibold">
            Open the ATC application →
          </Link>
        </>
      )}
    </div>
  );
};

const ReportDetail = ({ report }: { report: IReportDetail | null }) => {
  const router = useRouter();
  const [action, setAction] = useState<ReportAction | null>(null);

  if (!report) {
    return (
      <CardBox>
        <div className="py-16 text-center text-darklink">
          <Icon icon="solar:flag-linear" height={40} className="mx-auto mb-3" />
          <p>Report not found.</p>
          <Link href="/dashboards/reports" className="text-primary text-sm font-semibold mt-3 inline-block">
            ← Back to reports
          </Link>
        </div>
      </CardBox>
    );
  }

  const open = report.status === "open" || report.status === "in_review";
  const details = report.action_details as Record<string, any> | null | undefined;

  return (
    <div className="flex flex-col gap-30">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/dashboards/reports" className="text-sm text-darklink">
            ← Reports
          </Link>
          <h4 className="text-lg font-bold">{report.reason_ref?.title || "Report"}</h4>
          <p className="text-sm text-darklink flex flex-wrap items-center gap-2">
            <span className="capitalize">{report.report_service_type}</span> ·
            <When value={report.created_at} />
            <Badge color={STATUS_COLOR[report.status ?? "open"] ?? "gray"} className="capitalize">
              {(report.status ?? "open").replace(/_/g, " ")}
            </Badge>
            {report.status === "in_review" && reviewerName(report) && (
              <span className="text-xs">with {reviewerName(report)}</span>
            )}
          </p>
        </div>
        {(open || report.status === "dismissed") && (
          <div className="flex flex-wrap gap-2">
            <ReviewButtons report={report} />
            {open && (
              <>
                <Button color="success" onClick={() => setAction("resolve")}>
                  Resolve
                </Button>
                <Button color="light" onClick={() => setAction("dismiss")}>
                  Dismiss
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-12 gap-30">
        <div className="col-span-12 lg:col-span-7">
          <CardBox>
            <h5 className="font-semibold mb-3">Reported {report.report_service_type}</h5>
            <Target target={report.target} />
          </CardBox>
          <div className="mt-30">
            <History report={report} />
          </div>
        </div>
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-30">
          <CardBox>
            <h5 className="font-semibold mb-3">The report</h5>
            <div className="flex flex-col gap-3 text-sm">
              {report.reporter && (
                <div>
                  <p className="text-xs text-darklink mb-1">Reported by</p>
                  <Person user={report.reporter} />
                </div>
              )}
              {report.reason_ref?.description && <p className="text-darklink">{report.reason_ref.description}</p>}
              {report.reason && (
                <div>
                  <p className="text-xs text-darklink mb-1">Their words</p>
                  <p className="whitespace-pre-line">{report.reason}</p>
                </div>
              )}
              {report.trybe && (
                <div>
                  <p className="text-xs text-darklink mb-1">In the Trybe</p>
                  <Link href={`/dashboards/trybes/${report.trybe.uuid}`} className="flex items-center gap-2 text-primary font-semibold">
                    <TrybeAvatar src={report.trybe.avatar} name={report.trybe.name} size={28} />
                    {report.trybe.name}
                    <Badge color="light" className="capitalize">
                      {report.trybe.status}
                    </Badge>
                  </Link>
                </div>
              )}
              {details && !open && (
                <div>
                  <p className="text-xs text-darklink mb-1">Outcome</p>
                  <p>{details.resolved_reason || details.dismissed_reason || "--"}</p>
                  {Array.isArray(details.resolution_methods) && details.resolution_methods.length > 0 && (
                    <p className="text-xs text-darklink">{details.resolution_methods.join(", ")}</p>
                  )}
                </div>
              )}
            </div>
          </CardBox>
          <CommentContextCard context={report.context} />
          <Screenshots report={report} />
          <Records report={report} />
          <RelatedReports report={report} />
        </div>
      </div>

      <ResolveReportModal
        reportId={action ? report.id : null}
        action={action ?? "resolve"}
        serviceType={report.report_service_type}
        onClose={() => setAction(null)}
        onDone={() => router.refresh()}
      />
    </div>
  );
};

export default ReportDetail;
