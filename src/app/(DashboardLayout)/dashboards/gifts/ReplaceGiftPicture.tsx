"use client";

import { useEffect, useState } from "react";
import { FileInput, Modal, ModalBody, Spinner } from "flowbite-react";
import { toast } from "sonner";
import { Button } from "@/app/components/shared/Button";
import { replaceGiftIcon } from "@/app/api/gift";

// Same limits as Add gift: server actions take up to 5 MB, Vercel 4.5 MB.
const MAX_ICON_BYTES = 4 * 1024 * 1024;
const ICON_TYPES = "image/png,image/jpeg,image/gif,image/webp";

const Thumb = ({ src, label }: { src?: string | null; label: string }) => (
  <div className="flex flex-col items-center gap-1.5">
    <div className="size-20 rounded-2xl overflow-hidden bg-lightgray dark:bg-dark grid place-items-center">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <span className="text-xs text-darklink">—</span>
      )}
    </div>
    <span className="text-[11px] text-darklink">{label}</span>
  </div>
);

// The gift keeps its id, history and price; it gets a new picture URL, so
// apps show the new one, and the old file stays for anything that saved it.
const ReplaceGiftPicture = ({
  gift,
  onClose,
  onDone,
}: {
  gift: IGifting | null;
  onClose: () => void;
  onDone: () => void | Promise<void>;
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFile(null);
  }, [gift]);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const submit = async () => {
    if (!gift || !file) {
      toast.error("Choose a picture");
      return;
    }
    if (file.size > MAX_ICON_BYTES) {
      toast.error("The picture can be up to 4 MB");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append("icon", file);
      const res = await replaceGiftIcon(gift.uuid, form);
      if (!res?.status) {
        toast.error(res?.message || "The picture wasn't replaced");
        return;
      }
      toast.success("Picture replaced");
      await onDone();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal show={!!gift} size="md" onClose={() => !busy && onClose()} popup>
      <ModalBody>
        <div className="pt-6 text-center">
          <h3 className="text-lg font-semibold">Replace picture</h3>
          <p className="text-sm text-darklink mt-1">{gift?.name} keeps its price and history. PNG, JPG, GIF or WebP, up to 4 MB.</p>
        </div>
        <div className="flex items-center justify-center gap-6 mt-5">
          <Thumb src={gift?.icon?.startsWith("http") ? gift.icon : null} label="Now" />
          <span className="text-darklink">→</span>
          <Thumb src={preview} label="New" />
        </div>
        <div className="mt-5">
          <FileInput accept={ICON_TYPES} disabled={busy} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
        <div className="flex justify-center gap-3 mt-5">
          <Button color="light" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button color="primary" onClick={submit} disabled={busy || !file}>
            {busy && <Spinner size="sm" light />}
            Replace
          </Button>
        </div>
      </ModalBody>
    </Modal>
  );
};

export default ReplaceGiftPicture;
