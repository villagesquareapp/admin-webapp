"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Spinner, Textarea, TextInput } from "flowbite-react";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import { Button } from "@/app/components/shared/Button";
import {
  getRulesPageVersion,
  restoreRulesPage,
  saveRulesPage,
} from "@/app/api/market-v2";
import { at, Section } from "../../marketV2Ui";

type Numbers = Record<string, Record<string, unknown>>;

// {{group.key}}, or {{group.key|time}} for minutes in words ("1 hour").
const PLACEHOLDER = /\{\{\s*([a-z_]+)\.([a-z_]+)\s*(\|\s*time\s*)?\}\}/g;

const timeInWords = (minutes: number) => {
  if (minutes >= 60 && minutes % 60 === 0) {
    const h = minutes / 60;
    return `${h} hour${h === 1 ? "" : "s"}`;
  }
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
};

const fill = (body: string, numbers: Numbers) =>
  body.replace(PLACEHOLDER, (all, g, k, time) => {
    const v = numbers?.[g]?.[k];
    if (typeof v === "number" && time) return timeInWords(v);
    if (typeof v === "number") return v.toLocaleString("en-NG");
    if (typeof v === "string") return v;
    return all;
  });

const unknown = (body: string, numbers: Numbers) => [
  ...new Set(
    [...body.matchAll(PLACEHOLDER)]
      .filter((m) => {
        const t = typeof numbers?.[m[1]]?.[m[2]];
        return m[3] ? t !== "number" : !["number", "string"].includes(t);
      })
      .map((m) => `${m[1]}.${m[2]}`),
  ),
];

// The same plain format the apps show: "## " headings, "- " bullets, paragraphs.
const Rendered = ({ text }: { text: string }) => {
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];
  let para: string[] = [];
  const flush = () => {
    if (bullets.length) {
      const b = bullets;
      blocks.push(
        <ul key={blocks.length} className="list-disc pl-5 flex flex-col gap-1">
          {b.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>,
      );
      bullets = [];
    }
    if (para.length) {
      blocks.push(<p key={blocks.length}>{para.join(" ")}</p>);
      para = [];
    }
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) flush();
    else if (line.startsWith("## ")) {
      flush();
      blocks.push(
        <h4 key={blocks.length} className="text-sm font-semibold mt-2">
          {line.slice(3)}
        </h4>,
      );
    } else if (line.startsWith("- ")) {
      if (para.length) flush();
      bullets.push(line.slice(2));
    } else {
      if (bullets.length) flush();
      para.push(line);
    }
  }
  flush();
  return (
    <div className="flex flex-col gap-2 text-sm leading-relaxed">{blocks}</div>
  );
};

const RulesPageEditor = ({
  page,
  numbers,
}: {
  page: IMarketRulesPage;
  numbers: Numbers;
}) => {
  const router = useRouter();
  const [title, setTitle] = useState(page.title);
  const [body, setBody] = useState(page.body);
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState<IMarketRulesPageVersion | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setTitle(page.title);
    setBody(page.body);
  }, [page.version, page.title, page.body]);

  const dirty = title !== page.title || body !== page.body;
  const missing = useMemo(() => unknown(body, numbers), [body, numbers]);
  const available = useMemo(
    () =>
      Object.entries(numbers).flatMap(([g, values]) =>
        Object.entries(values ?? {})
          .filter(([, v]) => typeof v === "number" || typeof v === "string")
          .map(([k, v]) => ({ token: `{{${g}.${k}}}`, value: String(v) })),
      ),
    [numbers],
  );

  const insert = (token: string) => {
    const el = area.current;
    const start = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? body.length;
    setBody(body.slice(0, start) + token + body.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const save = async () => {
    setBusy(true);
    const res = await saveRulesPage(page.key, {
      title: title.trim(),
      body,
      base_version: page.version,
    });
    setBusy(false);
    if (!res?.status) return toast.error(res?.message || "Couldn't save");
    toast.success(`Saved as version ${res.data?.version ?? page.version + 1}`);
    router.refresh();
  };

  const view = async (version: number) => {
    const res = await getRulesPageVersion(page.key, version);
    if (!res?.status || !res.data)
      return toast.error(res?.message || "Couldn't load that version");
    setViewing(res.data);
  };

  const restore = async (version: number) => {
    if (
      dirty &&
      !window.confirm(
        "You have unsaved changes. Restore the old version instead?",
      )
    )
      return;
    setBusy(true);
    const res = await restoreRulesPage(page.key, version);
    setBusy(false);
    if (!res?.status) return toast.error(res?.message || "Couldn't restore");
    toast.success(
      `Version ${version} restored as version ${res.data?.version}`,
    );
    setViewing(null);
    router.refresh();
  };

  return (
    <div className="grid grid-cols-12 gap-4">
      <div className="col-span-12 xl:col-span-7 flex flex-col gap-4">
        <Section
          title="Edit"
          extra={
            <span className="text-[11px] text-darklink">
              Version {page.version} · {at(page.updated_at)}
              {page.updated_by?.name ? ` by ${page.updated_by.name}` : ""}
            </span>
          }
        >
          <TextInput
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
          />
          <Textarea
            ref={area}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={28}
            className="font-mono text-xs leading-relaxed"
          />
          {missing.length > 0 && (
            <p className="text-xs text-error">
              Not a Marketsquare setting, so it shows as typed:{" "}
              {missing.map((m) => `{{${m}}}`).join(", ")}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              color="light"
              disabled={!dirty || busy}
              onClick={() => {
                setTitle(page.title);
                setBody(page.body);
              }}
            >
              Undo changes
            </Button>
            <Button
              size="sm"
              color="primary"
              disabled={!dirty || busy || body.trim().length < 20}
              onClick={save}
            >
              {busy && <Spinner size="sm" light />}
              Save as version {page.version + 1}
            </Button>
          </div>
        </Section>
        <Section title="Numbers you can use">
          <p className="text-xs text-darklink -mt-1">
            Click one to put it where the cursor is. The value is today&apos;s
            setting.
          </p>
          <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto">
            {available.map((n) => (
              <button
                key={n.token}
                type="button"
                onClick={() => insert(n.token)}
                className="text-[11px] font-mono rounded border border-ld px-1.5 py-0.5 hover:border-primary hover:text-primary"
                title={`Now ${n.value}`}
              >
                {n.token} <span className="text-darklink">= {n.value}</span>
              </button>
            ))}
          </div>
        </Section>
      </div>
      <div className="col-span-12 xl:col-span-5 flex flex-col gap-4">
        <Section title={dirty ? "Preview (not saved)" : "What the apps show"}>
          <h3 className="text-base font-semibold">{title}</h3>
          <Rendered text={fill(body, numbers)} />
        </Section>
        <Section title="Versions">
          <div className="flex flex-col">
            {page.versions.map((v) => (
              <div
                key={v.version}
                className="flex items-center justify-between gap-3 py-2 border-b border-ld last:border-0 text-sm"
              >
                <span>
                  Version {v.version}
                  {v.version === page.version ? " (live)" : ""}
                  <span className="block text-[11px] text-darklink">
                    {at(v.created_at)}
                    {v.created_by?.name
                      ? ` by ${v.created_by.name}`
                      : v.version === 1
                        ? " (first version)"
                        : ""}
                  </span>
                </span>
                <span className="flex gap-2">
                  <Button
                    size="xs"
                    color="light"
                    onClick={() => view(v.version)}
                  >
                    View
                  </Button>
                  {v.version !== page.version && (
                    <Button
                      size="xs"
                      color="light"
                      disabled={busy}
                      onClick={() => restore(v.version)}
                    >
                      <Icon icon="solar:undo-left-round-linear" height={14} />{" "}
                      Restore
                    </Button>
                  )}
                </span>
              </div>
            ))}
          </div>
        </Section>
        {viewing && (
          <Section
            title={`Version ${viewing.version}`}
            extra={
              <button
                type="button"
                className="text-xs text-darklink"
                onClick={() => setViewing(null)}
              >
                Close
              </button>
            }
          >
            <h3 className="text-base font-semibold">{viewing.title}</h3>
            <Rendered text={fill(viewing.body, numbers)} />
          </Section>
        )}
      </div>
    </div>
  );
};

export default RulesPageEditor;
