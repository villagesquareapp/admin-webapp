"use client";

import { useState } from "react";
import { Icon } from "@iconify/react";
import { Checkbox } from "flowbite-react";
import { changeKind, JsonKind, JsonNode, newChild, Problems } from "./jsonTree";
import { inputClass } from "./settingsUi";

const KINDS: { value: JsonKind; label: string }[] = [
  { value: "boolean", label: "True / false" },
  { value: "string", label: "Text" },
  { value: "number", label: "Number" },
  { value: "object", label: "Group" },
  { value: "array", label: "List" },
  { value: "null", label: "Empty" },
];

const holdsOthers = (n: JsonNode) => n.kind === "object" || n.kind === "array";

const KindSelect = ({ node, label, onChange }: { node: JsonNode; label: string; onChange: (n: JsonNode) => void }) => {
  const full = node.children.length > 0;
  return (
    <select
      value={node.kind}
      onChange={(e) => onChange(changeKind(node, e.target.value as JsonKind))}
      disabled={full}
      title={full ? "Remove what’s inside it to change its type" : undefined}
      aria-label={`Type of ${label}`}
      className={`${inputClass} cursor-pointer disabled:cursor-not-allowed`}
    >
      {KINDS.map((k) => (
        <option key={k.value} value={k.value}>
          {k.label}
        </option>
      ))}
    </select>
  );
};

const ValueInput = ({
  node,
  label,
  invalid,
  focus,
  onChange,
}: {
  node: JsonNode;
  label: string;
  invalid: boolean;
  focus: boolean;
  onChange: (n: JsonNode) => void;
}) => {
  if (node.kind === "boolean") {
    return (
      <label className="flex items-center gap-2.5 h-[38px] text-sm cursor-pointer select-none w-fit">
        <Checkbox
          checked={node.on}
          onChange={(e) => onChange({ ...node, on: e.target.checked })}
          aria-label={label}
          className="size-5 cursor-pointer"
        />
        <span className={node.on ? "text-success font-medium" : "text-darklink"}>{String(node.on)}</span>
      </label>
    );
  }
  if (node.kind === "number") {
    return (
      <input
        value={node.text}
        onChange={(e) => onChange({ ...node, text: e.target.value })}
        inputMode="decimal"
        autoFocus={focus}
        aria-label={`Value of ${label}`}
        aria-invalid={invalid}
        placeholder="Number"
        className={`${inputClass} font-mono ${invalid ? "!border-error" : ""}`}
      />
    );
  }
  if (node.kind === "string") {
    return (
      <textarea
        value={node.text}
        onChange={(e) => onChange({ ...node, text: e.target.value })}
        rows={Math.min(6, node.text.split("\n").length)}
        autoFocus={focus}
        aria-label={`Value of ${label}`}
        placeholder="Text"
        className={`${inputClass} font-mono block field-sizing-content max-h-40 resize-none`}
      />
    );
  }
  const count = node.children.length;
  return (
    <p className="flex items-center h-[38px] text-xs text-darklink">
      {node.kind === "null" ? "No value" : `${count} ${node.kind === "array" ? (count === 1 ? "item" : "items") : count === 1 ? "field" : "fields"}`}
    </p>
  );
};

// The fields of a group, or the items of a list, with a way to add one.
const Entries = ({
  parent,
  problems,
  onChange,
}: {
  parent: JsonNode;
  problems: Problems;
  onChange: (n: JsonNode) => void;
}) => {
  const [addedId, setAddedId] = useState<number | null>(null);
  const isList = parent.kind === "array";

  const update = (child: JsonNode) =>
    onChange({ ...parent, children: parent.children.map((c) => (c.id === child.id ? child : c)) });
  const remove = (id: number) => onChange({ ...parent, children: parent.children.filter((c) => c.id !== id) });
  const add = () => {
    const child = newChild(parent);
    setAddedId(child.id);
    onChange({ ...parent, children: [...parent.children, child] });
  };

  return (
    <div className="flex flex-col gap-3">
      {parent.children.map((c, i) => {
        const label = isList ? `item ${i + 1}` : c.key || "new field";
        const repeated = problems.names.get(c.id) === "repeated";
        const badNumber = problems.numbers.get(c.id) === "invalid";
        return (
          <div key={c.id}>
            <div className="flex flex-wrap sm:flex-nowrap items-start gap-2">
              <div className={`order-1 min-w-0 grow basis-[calc(100%-3rem)] ${isList ? "sm:grow-0 sm:shrink-0 sm:basis-14" : "sm:grow-[1.1] sm:basis-0"}`}>
                {isList ? (
                  <p className="flex items-center h-[38px] text-sm text-darklink">Item {i + 1}</p>
                ) : (
                  <input
                    value={c.key}
                    onChange={(e) => update({ ...c, key: e.target.value })}
                    onBlur={() => c.key !== c.key.trim() && update({ ...c, key: c.key.trim() })}
                    autoFocus={c.id === addedId}
                    spellCheck={false}
                    autoCapitalize="none"
                    placeholder="name"
                    aria-label={`Name of ${label}`}
                    aria-invalid={repeated}
                    className={`${inputClass} font-mono ${repeated ? "!border-error" : ""}`}
                  />
                )}
              </div>
              <div className="order-3 sm:order-2 w-32 shrink-0">
                <KindSelect node={c} label={label} onChange={update} />
              </div>
              <div className="order-4 sm:order-3 flex-1 sm:flex-[1.4] min-w-0">
                <ValueInput node={c} label={label} invalid={badNumber} focus={isList && c.id === addedId} onChange={update} />
              </div>
              <button
                type="button"
                onClick={() => remove(c.id)}
                aria-label={`Remove ${label}`}
                title="Remove"
                className="order-2 sm:order-4 p-2.5 rounded-md text-darklink hover:text-error hover:bg-lighterror shrink-0"
              >
                <Icon icon="solar:trash-bin-minimalistic-linear" height={16} />
              </button>
            </div>
            {repeated && <p className="text-xs text-error mt-1">This name is already used here.</p>}
            {badNumber && <p className="text-xs text-error mt-1">This isn&apos;t a number.</p>}
            {holdsOthers(c) && (
              <div className="mt-2 ms-1.5 ps-3 sm:ps-4 border-s-2 border-ld">
                <Entries parent={c} problems={problems} onChange={update} />
              </div>
            )}
          </div>
        );
      })}
      <button type="button" onClick={add} className="self-start flex items-center gap-1.5 text-sm text-primary hover:underline">
        <Icon icon="solar:add-circle-linear" height={16} /> {isList ? "Add item" : "Add field"}
      </button>
    </div>
  );
};

export default function JsonFields({
  root,
  problems,
  onChange,
}: {
  root: JsonNode;
  problems: Problems;
  onChange: (n: JsonNode) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {!root.children.length && (
        <div className="flex flex-wrap items-center gap-1.5 text-sm" role="radiogroup" aria-label="What this holds">
          {(["object", "array"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={root.kind === k}
              onClick={() => onChange(changeKind(root, k))}
              className={`text-xs px-3 py-1.5 rounded-full border ${
                root.kind === k ? "border-primary text-primary bg-lightprimary" : "border-ld text-darklink hover:bg-lightgray dark:hover:bg-white/5"
              }`}
            >
              {k === "object" ? "Named fields" : "A list"}
            </button>
          ))}
        </div>
      )}
      <Entries parent={root} problems={problems} onChange={onChange} />
    </div>
  );
}
