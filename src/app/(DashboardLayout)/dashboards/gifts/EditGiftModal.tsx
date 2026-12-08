"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { AnimatePresence, motion } from "framer-motion";
import { Checkbox, Label, Select, TextInput, Spinner } from "flowbite-react";
import { Button } from "@/app/components/shared/Button";
import React, { useState, useEffect, FormEvent } from "react";
import { toast } from "sonner";
import { editGift, renameGift, setGiftLiveOptions } from "@/app/api/gift";
import { usePermissions } from "@/utils/permissions";

export const GIFT_SECTIONS: { value: GiftSection; label: string }[] = [
  { value: "popular", label: "Popular" },
  { value: "big", label: "Big" },
];
// The blasts and sounds the apps know.
export const GIFT_EFFECT_KEYS = ["diamond", "protea", "baobab", "shekere", "calabash", "drum", "opal", "tusk", "default"];
const effectLabel = (k: string) => k.charAt(0).toUpperCase() + k.slice(1);

export type GiftLive = { sections: GiftSection[]; blast_key: string | null; sound_key: string | null };

interface Props {
  isOpen: boolean;
  onClose: () => void;
  gift: IGifting;
  live?: GiftLive;
  // onGiftUpdated: (updatedGift: IGifting) => void;
  onGiftUpdated: () => void | Promise<void>;
}

const NO_LIVE: GiftLive = { sections: [], blast_key: null, sound_key: null };

const EditGiftModal: React.FC<Props> = ({ isOpen, onClose, gift, live = NO_LIVE, onGiftUpdated }) => {
  const [name, setName] = useState(gift.name);
  const [value, setValue] = useState(gift.value.toString());
  const [sections, setSections] = useState<GiftSection[]>(live.sections);
  const [blast, setBlast] = useState(live.blast_key ?? "");
  const [sound, setSound] = useState(live.sound_key ?? "");
  const [loading, setLoading] = useState(false);
  const { can } = usePermissions();
  // The name is catalog.manage, the price finance.manage; the picture has its own action.
  const canRename = can("catalog.manage");
  const canPrice = can("finance.manage");

  useEffect(() => {
    setName(gift.name);
    setValue(gift.value.toString());
  }, [gift]);

  useEffect(() => {
    setSections(live.sections);
    setBlast(live.blast_key ?? "");
    setSound(live.sound_key ?? "");
  }, [live]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const newName = name.trim();
    const renaming = canRename && newName !== gift.name;
    const repricing = canPrice && Number(value) !== Number(gift.value);
    const liveChanged =
      canRename &&
      ([...sections].sort().join() !== [...live.sections].sort().join() ||
        (blast || null) !== live.blast_key ||
        (sound || null) !== live.sound_key);
    if (!renaming && !repricing && !liveChanged) {
      onClose();
      return;
    }

    try {
      setLoading(true);
      if (renaming) {
        const res = await renameGift(gift.uuid, newName);
        if (!res.status) {
          toast.error(res.message || "Failed to rename the gift");
          return;
        }
      }
      if (repricing) {
        const res = await editGift(gift.uuid, { value: Number(value) });
        if (!res.status) {
          toast.error(res.message || "Failed to change the price");
          if (renaming) await onGiftUpdated();
          return;
        }
      }
      if (liveChanged) {
        const res = await setGiftLiveOptions(gift.uuid, {
          sections,
          blast_key: blast || null,
          sound_key: sound || null,
        });
        if (!res.status) {
          toast.error(res.message || "Failed to save the live settings");
          if (renaming || repricing) await onGiftUpdated();
          return;
        }
      }
      toast.success("Gift updated successfully");
      await onGiftUpdated();
      onClose();
    } catch {
      toast.error("Failed to update gift");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog onClose={onClose} open={isOpen} className="relative z-50">
          <motion.div
            className="fixed inset-0 bg-black/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <div className="fixed inset-0 flex items-center justify-center p-4">
            <DialogPanel
              as={motion.div}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg p-6 bg-white dark:bg-darkgray rounded-lg shadow-lg"
            >
              <div className="flex justify-between items-center mb-4">
                <DialogTitle className="text-xl font-semibold">
                  Update Gift
                </DialogTitle>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <Label htmlFor="name">Name</Label>
                  <TextInput
                    id="name"
                    value={name}
                    maxLength={60}
                    disabled={!canRename}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="mb-4">
                  <Label htmlFor="value">Value</Label>
                  <TextInput
                    id="value"
                    type="number"
                    value={value}
                    disabled={!canPrice}
                    onChange={(e) => setValue(e.target.value)}
                    required
                  />
                </div>

                {canRename && (
                  <div className="mb-4 rounded-lg border border-ld p-3 flex flex-col gap-3">
                    <p className="text-sm font-semibold">In lives</p>
                    <div>
                      <p className="text-xs text-darklink mb-1.5">Sections in the gift panel</p>
                      <div className="flex gap-4">
                        {GIFT_SECTIONS.map((s) => (
                          <label key={s.value} className="flex items-center gap-2 text-sm">
                            <Checkbox
                              checked={sections.includes(s.value)}
                              onChange={(e) =>
                                setSections((cur) => (e.target.checked ? [...cur, s.value] : cur.filter((x) => x !== s.value)))
                              }
                            />
                            {s.label}
                          </label>
                        ))}
                      </div>
                      <p className="text-[11px] text-darklink mt-1">&ldquo;New&rdquo; fills itself with gifts added in the last 30 days.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="blast_key">Blast</Label>
                        <Select id="blast_key" value={blast} onChange={(e) => setBlast(e.target.value)}>
                          <option value="">None</option>
                          {GIFT_EFFECT_KEYS.map((k) => (
                            <option key={k} value={k}>{effectLabel(k)}</option>
                          ))}
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="sound_key">Sound</Label>
                        <Select id="sound_key" value={sound} onChange={(e) => setSound(e.target.value)}>
                          <option value="">None</option>
                          {GIFT_EFFECT_KEYS.map((k) => (
                            <option key={k} value={k}>{effectLabel(k)}</option>
                          ))}
                        </Select>
                      </div>
                    </div>
                  </div>
                )}

                {(!canRename || !canPrice) && (
                  <p className="text-xs text-darklink mb-4">
                    {!canRename ? "Renaming and live settings need catalogue access." : "Changing the price needs finance access."}
                  </p>
                )}

                <div className="flex justify-end gap-4">
                  <Button color="gray" type="button" onClick={onClose} disabled={loading}>
                    Cancel
                  </Button>
                  <Button color="success" type="submit">
                    {loading && <Spinner size="sm" light />}
                    {loading ? "Saving..." : "Save"}
                  </Button>
                </div>
              </form>
            </DialogPanel>
          </div>
        </Dialog>
      )}
    </AnimatePresence>
  );
};

export default EditGiftModal;