"use client";

import { useEffect, useState } from "react";
import { Checkbox, Label, Modal, ModalBody, ModalFooter, ModalHeader, Spinner, Textarea, TextInput, ToggleSwitch } from "flowbite-react";
import { toast } from "sonner";
import { Button } from "@/app/components/shared/Button";
import { createQuestionPack, updateQuestionPack } from "@/app/api/live-play";

export const PACK_GAMES: { key: string; label: string }[] = [
  { key: "trivia", label: "Trivia" },
  { key: "hot_seat", label: "Hot seat" },
  { key: "alo", label: "Àlọ́ night" },
];

export const gameLabel = (key: string) => PACK_GAMES.find((g) => g.key === key)?.label ?? key;

// Code points, as the Admin API counts (Àlọ́ is 4).
export const chars = (s: string) => Array.from(s.normalize("NFC")).length;

export const ReasonField = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <div>
    <Label>Reason</Label>
    <Textarea rows={2} maxLength={200} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Why? This goes in the staff log." />
  </div>
);

// Add a pack (pack null) or change its name, icon, language, games and on/off.
export const PackModal = ({
  open,
  pack,
  onClose,
  onDone,
}: {
  open: boolean;
  pack: IQuestionPack | null;
  onClose: () => void;
  onDone: () => void;
}) => {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  const [language, setLanguage] = useState("en");
  const [games, setGames] = useState<string[]>([]);
  const [active, setActive] = useState(true);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(pack?.name ?? "");
    setIcon(pack?.icon ?? "");
    setLanguage(pack?.language ?? "en");
    setGames(pack?.games ?? ["trivia"]);
    setActive(pack?.is_active ?? true);
    setReason("");
  }, [open, pack]);

  const save = async () => {
    const n = name.normalize("NFC").trim();
    if (!n || chars(n) > 80) return toast.error("Name the pack (up to 80 characters)");
    if (!games.length) return toast.error("Pick at least one game");
    if (!/^[a-z]{2,8}$/i.test(language.trim())) return toast.error("Language is a short code such as en or yo");
    if (reason.trim().length < 3) return toast.error("Add a short reason");
    setBusy(true);
    const body = { name: n, icon: icon.trim() || null, language: language.trim().toLowerCase(), games, is_active: active, reason: reason.trim() };
    const res = pack ? await updateQuestionPack(pack.id, body) : await createQuestionPack(body);
    setBusy(false);
    if (!res?.status) return toast.error(res?.message || "Couldn't save the pack");
    toast.success(pack ? "Pack saved" : "Pack added");
    onClose();
    onDone();
  };

  return (
    <Modal show={open} size="md" onClose={() => !busy && onClose()} className="z-[110]">
      <ModalHeader>{pack ? "Edit pack" : "New question pack"}</ModalHeader>
      <ModalBody>
        <div className="flex flex-col gap-4 text-sm">
          <div>
            <Label>Name</Label>
            <TextInput value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="Àlọ́ riddles" />
            <p className="text-[11px] text-darklink text-right mt-1">{chars(name)}/80</p>
          </div>
          <div>
            <Label>Icon (image link, optional)</Label>
            <TextInput value={icon} maxLength={512} onChange={(e) => setIcon(e.target.value)} placeholder="https://…" />
          </div>
          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <Label>Language</Label>
              <TextInput value={language} maxLength={8} onChange={(e) => setLanguage(e.target.value)} placeholder="en" />
            </div>
            <div className="flex items-center gap-2 pb-2">
              <ToggleSwitch checked={active} onChange={setActive} />
              <span className="text-sm">{active ? "Active" : "Off"}</span>
            </div>
          </div>
          <div>
            <Label>Hosts can use it in</Label>
            <div className="flex gap-4 mt-2">
              {PACK_GAMES.map((g) => (
                <label key={g.key} className="flex items-center gap-2">
                  <Checkbox
                    checked={games.includes(g.key)}
                    onChange={(e) => setGames((list) => (e.target.checked ? [...list, g.key] : list.filter((x) => x !== g.key)))}
                  />
                  {g.label}
                </label>
              ))}
            </div>
          </div>
          <ReasonField value={reason} onChange={setReason} />
        </div>
      </ModalBody>
      <ModalFooter>
        <Button color="light" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button color="primary" onClick={save} disabled={busy}>
          {busy && <Spinner size="sm" light />}
          {pack ? "Save pack" : "Add pack"}
        </Button>
      </ModalFooter>
    </Modal>
  );
};
