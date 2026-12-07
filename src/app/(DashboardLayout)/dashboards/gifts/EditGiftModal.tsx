"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { AnimatePresence, motion } from "framer-motion";
import { Label, TextInput, Spinner } from "flowbite-react";
import { Button } from "@/app/components/shared/Button";
import React, { useState, useEffect, FormEvent } from "react";
import { toast } from "sonner";
import { editGift, renameGift } from "@/app/api/gift";
import { usePermissions } from "@/utils/permissions";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  gift: IGifting;
  // onGiftUpdated: (updatedGift: IGifting) => void;
  onGiftUpdated: () => void | Promise<void>;
}

const EditGiftModal: React.FC<Props> = ({ isOpen, onClose, gift, onGiftUpdated }) => {
  const [name, setName] = useState(gift.name);
  const [value, setValue] = useState(gift.value.toString());
  const [loading, setLoading] = useState(false);
  const { can } = usePermissions();
  // The name is catalog.manage, the price finance.manage; the picture has its own action.
  const canRename = can("catalog.manage");
  const canPrice = can("finance.manage");

  useEffect(() => {
    setName(gift.name);
    setValue(gift.value.toString());
  }, [gift]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const newName = name.trim();
    const renaming = canRename && newName !== gift.name;
    const repricing = canPrice && Number(value) !== Number(gift.value);
    if (!renaming && !repricing) {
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

                {(!canRename || !canPrice) && (
                  <p className="text-xs text-darklink mb-4">
                    {!canRename ? "Renaming needs catalogue access." : "Changing the price needs finance access."}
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