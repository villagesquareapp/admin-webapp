"use client";

import { useEffect, useState } from "react";
import { Spinner } from "flowbite-react";
import { Button } from "@/app/components/shared/Button";
import { toast } from "sonner";
import { Icon } from "@iconify/react";
import { getPostOriginals } from "@/app/api/report";
import { usePhotoViewer } from "@/app/components/shared/PhotoViewer";

// Short-lived private links: fetched on demand (each opening is logged),
// hidden again when they expire.
export function usePrivateLinks<T>(fetcher: () => Promise<{ status: boolean; message?: string; data?: T & { expires_in: number } }>) {
  const [data, setData] = useState<T | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!expiresAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  useEffect(() => {
    if (expiresAt && now >= expiresAt) {
      setData(null);
      setExpiresAt(null);
    }
  }, [now, expiresAt]);

  const open = async () => {
    setLoading(true);
    try {
      const res = await fetcher();
      if (res?.status && res.data) {
        setData(res.data);
        setExpiresAt(Date.now() + (res.data.expires_in - 10) * 1000);
        setNow(Date.now());
      } else toast.error(res?.message || "Couldn't open the files");
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const secondsLeft = expiresAt ? Math.max(0, Math.round((expiresAt - now) / 1000)) : 0;
  return { data, open, loading, secondsLeft };
}

export const PrivatePicture = ({ url, label, onOpen }: { url: string | null; label: string; onOpen?: () => void }) => {
  if (!url) {
    return (
      <div className="h-48 rounded-xl border border-dashed border-border dark:border-darkborder grid place-items-center text-sm text-darklink">
        Not available
      </div>
    );
  }
  const picture = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={label}
      referrerPolicy="no-referrer"
      className="h-48 w-full rounded-xl object-contain bg-lightgray dark:bg-dark border border-border dark:border-darkborder"
    />
  );
  return onOpen ? (
    <button type="button" onClick={onOpen} className="group relative block w-full cursor-zoom-in" title={`View ${label}`}>
      {picture}
      <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        <Icon icon="solar:magnifer-zoom-in-linear" height={14} />
        View
      </span>
    </button>
  ) : (
    <a href={url} target="_blank" rel="noreferrer noopener" className="block">
      {picture}
    </a>
  );
};

// Private photos in a grid that open in the photo viewer. Render it only while
// the links work, so the viewer goes away with them.
export const PrivatePictureGrid = ({
  photos,
  title,
  note,
  className,
}: {
  photos: { key: string; label: string; url: string | null }[];
  title: string;
  note?: React.ReactNode;
  className: string;
}) => {
  const { open, viewer } = usePhotoViewer(
    photos.flatMap((p) => (p.url ? [{ key: p.key, title: p.label, url: p.url }] : [])),
    { title, note }
  );
  return (
    <div className={className}>
      {photos.map((p) => (
        <PrivatePicture key={p.key} url={p.url} label={p.label} onOpen={() => open(p.key)} />
      ))}
      {viewer}
    </div>
  );
};

const OriginalsGrid = ({
  originals,
  note,
}: {
  originals: { media_id: string; media_type: string; url: string | null }[];
  note: string;
}) => {
  const images = originals.filter((o) => o.media_type === "image");
  const { open, viewer } = usePhotoViewer(
    images.flatMap((o, i) => (o.url ? [{ key: o.media_id, title: `Original ${i + 1}`, url: o.url }] : [])),
    { title: "Original uploads", note }
  );
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
      {originals.map((o) =>
        o.media_type === "image" ? (
          <PrivatePicture key={o.media_id} url={o.url} label="Original" onOpen={() => open(o.media_id)} />
        ) : (
          <a
            key={o.media_id}
            href={o.url ?? "#"}
            target="_blank"
            rel="noreferrer noopener"
            className="h-48 rounded-xl border border-border dark:border-darkborder grid place-items-center text-sm text-primary font-semibold"
          >
            Open original {o.media_type}
          </a>
        )
      )}
      {viewer}
    </div>
  );
};

// An anonymous post's original uploads, for staff only.
export const PostOriginals = ({ postId }: { postId: string }) => {
  const links = usePrivateLinks(() => getPostOriginals(postId));
  return (
    <div className="mt-4 rounded-md border border-border dark:border-darkborder p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Original uploads</p>
        {links.data ? (
          <span className="text-xs text-darklink">Links expire in {links.secondsLeft}s</span>
        ) : (
          <Button size="xs" color="light" onClick={links.open} disabled={links.loading}>
            {links.loading && <Spinner size="sm" light />}
            Open originals
          </Button>
        )}
      </div>
      <p className="text-xs text-darklink mt-1">
        The files as uploaded, before location and device details were removed. Opening them is logged.
      </p>
      {links.data && <OriginalsGrid originals={links.data.originals} note={`Links expire in ${links.secondsLeft}s`} />}
    </div>
  );
};

