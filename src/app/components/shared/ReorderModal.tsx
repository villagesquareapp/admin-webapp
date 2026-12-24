"use client";

import { useEffect, useState } from "react";
import { Modal, ModalBody, ModalFooter, ModalHeader, Spinner } from "flowbite-react";
import { Icon } from "@iconify/react";
import { Button } from "@/app/components/shared/Button";

export interface ReorderItem {
  id: string;
  label: string;
  sub?: string;
  image?: string | null;
  muted?: boolean;
}

// Put a catalogue in order with up and down; nothing is saved until Save.
// onSave returns false to keep the dialog open.
const ReorderModal = ({
  open,
  title,
  hint,
  items,
  onClose,
  onSave,
}: {
  open: boolean;
  title: string;
  hint?: string;
  items: ReorderItem[];
  onClose: () => void;
  onSave: (ids: string[]) => Promise<boolean>;
}) => {
  const [list, setList] = useState(items);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setList(items);
  }, [open, items]);

  const move = (i: number, to: number) =>
    setList((l) => {
      const next = [...l];
      const [item] = next.splice(i, 1);
      next.splice(Math.max(0, Math.min(next.length, to)), 0, item);
      return next;
    });
  const changed = list.some((x, i) => x.id !== items[i]?.id);

  const save = async () => {
    setBusy(true);
    try {
      if (await onSave(list.map((x) => x.id))) onClose();
    } finally {
      setBusy(false);
    }
  };

  const arrow = "p-1 rounded hover:bg-lightprimary hover:text-primary text-darklink disabled:opacity-30 disabled:pointer-events-none";

  return (
    <Modal show={open} size="lg" onClose={() => !busy && onClose()} className="z-[110]">
      <ModalHeader>{title}</ModalHeader>
      <ModalBody>
        {hint && <p className="text-xs text-darklink mb-3">{hint}</p>}
        <ol className="flex flex-col gap-1 max-h-[60vh] overflow-y-auto">
          {list.map((x, i) => (
            <li key={x.id} className={`flex items-center gap-3 rounded-lg px-2 py-1.5 bg-lightgray/60 dark:bg-dark ${x.muted ? "opacity-60" : ""}`}>
              <span className="text-xs text-darklink tabular-nums w-6 text-right">{i + 1}</span>
              {x.image !== undefined && (
                <span className="size-8 rounded-md overflow-hidden bg-white dark:bg-darkgray shrink-0 grid place-items-center">
                  {x.image ? <img src={x.image} alt="" className="size-full object-cover" /> : <Icon icon="solar:gift-bold" height={16} className="text-darklink" />}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium truncate">{x.label}</span>
                {x.sub && <span className="block text-[11px] text-darklink truncate">{x.sub}</span>}
              </span>
              <button type="button" className={arrow} disabled={busy || i === 0} onClick={() => move(i, 0)} title="Move to the top">
                <Icon icon="solar:double-alt-arrow-up-linear" height={16} />
              </button>
              <button type="button" className={arrow} disabled={busy || i === 0} onClick={() => move(i, i - 1)} title="Move up">
                <Icon icon="solar:alt-arrow-up-linear" height={16} />
              </button>
              <button type="button" className={arrow} disabled={busy || i === list.length - 1} onClick={() => move(i, i + 1)} title="Move down">
                <Icon icon="solar:alt-arrow-down-linear" height={16} />
              </button>
            </li>
          ))}
        </ol>
      </ModalBody>
      <ModalFooter className="justify-end">
        <Button color="light" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button color="primary" onClick={save} disabled={busy || !changed}>
          {busy && <Spinner size="sm" light />}
          Save order
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export default ReorderModal;
