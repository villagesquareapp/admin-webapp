"use client";

import { useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { Modal, ModalBody, ModalFooter, ModalHeader, Spinner } from "flowbite-react";
import { toast } from "sonner";
import { Button } from "@/app/components/shared/Button";
import { uploadJoinRequestDocuments } from "@/app/api/trybes";
import { UPLOAD_LIMIT_BYTES, shrinkPhoto } from "@/utils/shrinkPhoto";

const SLOTS: { kind: TrybeDocumentKind; title: string; accept: string; hint: string }[] = [
  { kind: "id_front", title: "ID front", accept: "image/*,application/pdf", hint: "Photo or PDF" },
  { kind: "id_back", title: "ID back", accept: "image/*,application/pdf", hint: "Photo or PDF" },
  { kind: "selfie", title: "Selfie", accept: "image/*", hint: "Photo only" },
];

const isPdf = (file: File) => file.type === "application/pdf" || /\.pdf$/i.test(file.name);

// What gets sent for a picked file, or why it can't be.
const prepare = async (kind: TrybeDocumentKind, file: File): Promise<File | string> => {
  if (isPdf(file)) {
    if (kind === "selfie") return "The selfie must be a photo";
    return file.size <= UPLOAD_LIMIT_BYTES ? file : "PDFs must be under 4 MB here. Ask for a smaller scan.";
  }
  return (await shrinkPhoto(file)) ?? "Couldn't read this photo. Use a JPG, PNG or WebP photo.";
};

const AddDocumentsModal = ({
  request,
  show,
  onClose,
  onSaved,
}: {
  request: ITrybeJoinRequestDetail;
  show: boolean;
  onClose: () => void;
  onSaved: () => void;
}) => {
  const inputs = useRef<Partial<Record<TrybeDocumentKind, HTMLInputElement | null>>>({});
  const [picked, setPicked] = useState<Partial<Record<TrybeDocumentKind, File>>>({});
  const [busy, setBusy] = useState(false);

  const close = () => {
    if (busy) return;
    setPicked({});
    onClose();
  };

  // One file per request keeps each under the upload limit.
  const save = async () => {
    setBusy(true);
    let saved = 0;
    try {
      for (const { kind, title } of SLOTS) {
        const file = picked[kind];
        if (!file) continue;
        const ready = await prepare(kind, file);
        if (typeof ready === "string") {
          toast.error(`${title}: ${ready}`);
          continue;
        }
        const form = new FormData();
        form.append(kind, ready);
        const res = await uploadJoinRequestDocuments(request.uuid, form);
        if (res?.status) {
          saved++;
          setPicked((p) => ({ ...p, [kind]: undefined }));
        } else toast.error(`${title}: ${res?.message || "Upload failed"}`);
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setBusy(false);
    }
    if (saved) {
      toast.success(saved === 1 ? "Document saved" : `${saved} documents saved`);
      onSaved();
    }
  };

  const onFile = request.documents_on_file;
  const count = Object.values(picked).filter(Boolean).length;

  return (
    <Modal show={show} onClose={close} size="lg">
      <ModalHeader>Add or replace documents</ModalHeader>
      <ModalBody>
        <div className="flex flex-col gap-4">
          <p className="text-sm text-darklink">
            For documents the student sent another way, like email. Pick only the ones you&apos;re adding; each
            replaces what&apos;s on file, and is logged with your name.
          </p>
          {SLOTS.map(({ kind, title, accept, hint }) => (
            <div
              key={kind}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border dark:border-darkborder p-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-darklink truncate">
                  {picked[kind]
                    ? picked[kind]!.name
                    : `${onFile?.[kind] ? "On file" : "Not on file"} · ${hint}`}
                </p>
              </div>
              <input
                ref={(el) => {
                  inputs.current[kind] = el;
                }}
                type="file"
                accept={accept}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setPicked((p) => ({ ...p, [kind]: file }));
                  e.target.value = "";
                }}
              />
              <div className="flex gap-2">
                {picked[kind] && (
                  <Button
                    size="xs"
                    color="light"
                    onClick={() => setPicked((p) => ({ ...p, [kind]: undefined }))}
                    disabled={busy}
                  >
                    <Icon icon="solar:close-circle-linear" height={16} />
                  </Button>
                )}
                <Button size="xs" color="light" onClick={() => inputs.current[kind]?.click()} disabled={busy}>
                  {picked[kind] ? "Change" : onFile?.[kind] ? "Replace" : "Add"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </ModalBody>
      <ModalFooter>
        <Button color="gray" onClick={close} disabled={busy}>
          Cancel
        </Button>
        <Button color="primary" onClick={save} disabled={busy || count === 0}>
          {busy && <Spinner size="sm" light />}
          Save {count > 1 ? `${count} documents` : ""}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export default AddDocumentsModal;
