"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Label,
  Spinner,
  Textarea,
  TextInput,
  ToggleSwitch,
} from "flowbite-react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import { Button } from "@/app/components/shared/Button";
import { addRuleItem, orderRuleItems, saveRuleItem } from "@/app/api/market-v2";
import { at, Chip, Empty, Section } from "../marketV2Ui";

type Kind = "prohibited" | "restricted";

const KIND: Record<Kind, { title: string; help: string }> = {
  prohibited: {
    title: "Prohibited items",
    help: "Can't be sold. A listing that mentions a keyword waits for staff in the review queue when “Checked before live” is on.",
  },
  restricted: {
    title: "Restricted items",
    help: "Can be sold on the condition shown. Sellers see the condition on a listing that mentions a keyword.",
  },
};

const lines = (s: string) =>
  s
    .split(/\n/)
    .map((x) => x.trim())
    .filter(Boolean);
const keywordList = (s: string) =>
  s
    .split(/[\n,]/)
    .map((x) => x.trim())
    .filter(Boolean);

const ItemModal = ({
  open,
  kind,
  item,
  onClose,
  onSaved,
}: {
  open: boolean;
  kind: Kind;
  item: IMarketRuleItem | null;
  onClose: () => void;
  onSaved: () => void;
}) => {
  const [form, setForm] = useState({
    kind,
    title: "",
    description: "",
    examples: "",
    keywords: "",
    condition: "",
    law: "",
    review: kind === "prohibited",
    active: true,
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      kind: item?.kind ?? kind,
      title: item?.title ?? "",
      description: item?.description ?? "",
      examples: (item?.examples ?? []).join("\n"),
      keywords: (item?.keywords ?? []).join(", "),
      condition: item?.condition ?? "",
      law: item?.law ?? "",
      review: item?.review ?? kind === "prohibited",
      active: item?.active ?? true,
    });
  }, [open, item, kind]);

  const set = (k: keyof typeof form, v: unknown) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const body = {
      kind: form.kind,
      title: form.title.trim(),
      description: form.description.trim(),
      examples: lines(form.examples),
      keywords: keywordList(form.keywords),
      condition: form.condition.trim() || null,
      law: form.law.trim() || null,
      review: form.review,
      active: form.active,
    };
    const res = item
      ? await saveRuleItem(item.id, body)
      : await addRuleItem(body);
    setBusy(false);
    if (!res?.status) {
      toast.error(res?.message || "Couldn't save");
      return;
    }
    toast.success(item ? "Item saved" : "Item added");
    onSaved();
  };

  return (
    <Dialog open={open} onClose={onClose} className="relative z-[60]">
      <div className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-lg bg-white dark:bg-darkgray p-6 shadow-xl">
          <div className="flex justify-between items-center mb-4">
            <DialogTitle className="text-lg font-semibold">
              {item ? "Edit item" : "Add an item"}
            </DialogTitle>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
          <form onSubmit={submit} className="flex flex-col gap-3">
            <div className="flex gap-2">
              {(["prohibited", "restricted"] as Kind[]).map((k) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => set("kind", k)}
                  className={`flex-1 rounded-lg border px-3 py-2 text-sm ${form.kind === k ? "border-primary bg-primary/10 text-primary" : "border-ld"}`}
                >
                  {k === "prohibited" ? "Can't be sold" : "Sold on conditions"}
                </button>
              ))}
            </div>
            <div>
              <Label htmlFor="rule-title">Title</Label>
              <TextInput
                id="rule-title"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                maxLength={120}
                required
              />
            </div>
            <div>
              <Label htmlFor="rule-description">What it covers</Label>
              <Textarea
                id="rule-description"
                rows={2}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                maxLength={1000}
              />
            </div>
            <div>
              <Label htmlFor="rule-examples">Examples (one a line)</Label>
              <Textarea
                id="rule-examples"
                rows={4}
                value={form.examples}
                onChange={(e) => set("examples", e.target.value)}
              />
            </div>
            {form.kind === "restricted" && (
              <div>
                <Label htmlFor="rule-condition">
                  Condition sellers must meet
                </Label>
                <Textarea
                  id="rule-condition"
                  rows={2}
                  value={form.condition}
                  onChange={(e) => set("condition", e.target.value)}
                  maxLength={500}
                />
              </div>
            )}
            <div>
              <Label htmlFor="rule-keywords">
                Keywords that match a listing (comma or a line each)
              </Label>
              <Textarea
                id="rule-keywords"
                rows={3}
                value={form.keywords}
                onChange={(e) => set("keywords", e.target.value)}
              />
              <p className="text-[11px] text-darklink mt-1">
                Whole words, case ignored, in the title or description. Avoid
                words that ordinary listings use (“gun” would catch “glue gun”).
              </p>
            </div>
            <div>
              <Label htmlFor="rule-law">Law or regulator (staff only)</Label>
              <TextInput
                id="rule-law"
                value={form.law}
                onChange={(e) => set("law", e.target.value)}
                maxLength={300}
              />
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <ToggleSwitch
                checked={form.review}
                onChange={(v) => set("review", v)}
                label="Checked before live (listings that match wait for staff)"
              />
              <ToggleSwitch
                checked={form.active}
                onChange={(v) => set("active", v)}
                label="Shown in the apps"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                color="gray"
                type="button"
                onClick={onClose}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button
                color="primary"
                type="submit"
                disabled={busy || form.title.trim().length < 2}
              >
                {busy && <Spinner size="sm" light />}
                {item ? "Save" : "Add"}
              </Button>
            </div>
          </form>
        </DialogPanel>
      </div>
    </Dialog>
  );
};

const ItemRow = ({
  item,
  first,
  last,
  busy,
  onEdit,
  onToggle,
  onMove,
}: {
  item: IMarketRuleItem;
  first: boolean;
  last: boolean;
  busy: boolean;
  onEdit: () => void;
  onToggle: (v: boolean) => void;
  onMove: (dir: -1 | 1) => void;
}) => (
  <div
    className={`py-3 border-b border-ld last:border-0 flex gap-3 ${item.active ? "" : "opacity-60"}`}
  >
    <div className="flex flex-col gap-0.5 pt-0.5">
      <button
        type="button"
        disabled={first || busy}
        onClick={() => onMove(-1)}
        className="text-darklink disabled:opacity-30"
        aria-label="Move up"
      >
        <Icon icon="solar:alt-arrow-up-linear" height={16} />
      </button>
      <button
        type="button"
        disabled={last || busy}
        onClick={() => onMove(1)}
        className="text-darklink disabled:opacity-30"
        aria-label="Move down"
      >
        <Icon icon="solar:alt-arrow-down-linear" height={16} />
      </button>
    </div>
    <div className="min-w-0 flex-1 flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">{item.title}</span>
        {item.review && (
          <Chip
            label="Checked before live"
            tone="bg-lightwarning text-warning"
          />
        )}
        {!item.active && (
          <Chip label="Off" tone="bg-lightgray text-darklink dark:bg-dark" />
        )}
      </div>
      {item.description && (
        <p className="text-xs text-darklink">{item.description}</p>
      )}
      {item.condition && (
        <p className="text-xs">
          <span className="font-medium">Condition: </span>
          {item.condition}
        </p>
      )}
      {item.examples.length > 0 && (
        <p className="text-xs text-darklink">
          e.g. {item.examples.join(" · ")}
        </p>
      )}
      <p className="text-[11px] text-darklink">
        {item.keywords.length
          ? `Keywords: ${item.keywords.join(", ")}`
          : "No keywords (not matched to listings)"}
        {item.law ? ` · ${item.law}` : ""}
        {item.updated_by?.name
          ? ` · Changed ${at(item.updated_at)} by ${item.updated_by.name}`
          : ""}
      </p>
    </div>
    <div className="flex items-start gap-3 shrink-0">
      <ToggleSwitch
        checked={item.active}
        disabled={busy}
        onChange={onToggle}
        sizing="sm"
      />
      <Button size="xs" color="light" onClick={onEdit}>
        Edit
      </Button>
    </div>
  </div>
);

const RuleItemsManager = ({ items }: { items: IMarketRuleItems }) => {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("prohibited");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<IMarketRuleItem | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const list = items[kind];
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((i) =>
      [
        i.title,
        i.description,
        i.condition ?? "",
        ...i.keywords,
        ...i.examples,
      ].some((s) => s.toLowerCase().includes(q)),
    );
  }, [list, search]);

  const toggle = async (item: IMarketRuleItem, active: boolean) => {
    setBusy(true);
    const res = await saveRuleItem(item.id, { active });
    setBusy(false);
    if (!res?.status) return toast.error(res?.message || "Couldn't save");
    toast.success(
      active ? `${item.title} is shown in the apps` : `${item.title} is off`,
    );
    router.refresh();
  };

  const move = async (item: IMarketRuleItem, dir: -1 | 1) => {
    const ids = list.map((i) => i.id);
    const at = ids.indexOf(item.id);
    const to = at + dir;
    if (to < 0 || to >= ids.length) return;
    [ids[at], ids[to]] = [ids[to], ids[at]];
    setBusy(true);
    const res = await orderRuleItems(kind, ids);
    setBusy(false);
    if (!res?.status)
      return toast.error(res?.message || "Couldn't save the order");
    router.refresh();
  };

  return (
    <Section
      title={KIND[kind].title}
      extra={
        <Button
          size="sm"
          color="primary"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Icon icon="solar:add-circle-linear" height={16} /> Add an item
        </Button>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["prohibited", "restricted"] as Kind[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`rounded-full px-3 py-1 text-xs border ${kind === k ? "border-primary bg-primary/10 text-primary" : "border-ld text-darklink"}`}
            >
              {k === "prohibited" ? "Can't be sold" : "Sold on conditions"} (
              {items[k].length})
            </button>
          ))}
        </div>
        <TextInput
          sizing="sm"
          placeholder="Search titles, keywords, examples"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-72"
        />
      </div>
      <p className="text-xs text-darklink">{KIND[kind].help}</p>
      {shown.length ? (
        <div className="flex flex-col">
          {shown.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              first={list[0]?.id === item.id}
              last={list[list.length - 1]?.id === item.id}
              busy={busy || !!search.trim()}
              onEdit={() => {
                setEditing(item);
                setOpen(true);
              }}
              onToggle={(v) => toggle(item, v)}
              onMove={(dir) => move(item, dir)}
            />
          ))}
        </div>
      ) : (
        <Empty text={search.trim() ? "Nothing matches" : "No items yet"} />
      )}
      <ItemModal
        open={open}
        kind={kind}
        item={editing}
        onClose={() => setOpen(false)}
        onSaved={() => {
          setOpen(false);
          router.refresh();
        }}
      />
    </Section>
  );
};

export default RuleItemsManager;
