"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { Label, Modal, ModalBody, ModalFooter, ModalHeader, Radio, Select, Spinner, Textarea, TextInput, ToggleSwitch } from "flowbite-react";
import { toast } from "sonner";
import CardBox from "@/app/components/shared/CardBox";
import ReasonModal from "@/app/components/shared/ReasonModal";
import { Button } from "@/app/components/shared/Button";
import { usePermissions } from "@/utils/permissions";
import { addPackQuestion, exportPackQuestions, importPackQuestions, updatePackQuestion } from "@/app/api/live-play";
import { Chip, PageHeader } from "../../../live-money/livePlayUi";
import { chars, gameLabel, PackModal, ReasonField } from "../packUi";

const SECONDS = [15, 30, 60];
const LETTERS = ["A", "B", "C", "D"];

// Add (question null) or edit one question: up to 100 characters, 2-4 answers
// of up to 60, the right one, and the time.
const QuestionModal = ({
  open,
  packId,
  question,
  onClose,
  onDone,
}: {
  open: boolean;
  packId: string;
  question: IPackQuestion | null;
  onClose: () => void;
  onDone: () => void;
}) => {
  const [text, setText] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [right, setRight] = useState(0);
  const [seconds, setSeconds] = useState(30);
  const [active, setActive] = useState(true);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setText(question?.text ?? "");
    setOptions(question?.options?.length ? [...question.options] : ["", ""]);
    setRight(question?.right_index ?? 0);
    setSeconds(question?.seconds ?? 30);
    setActive(question?.is_active ?? true);
    setReason("");
  }, [open, question]);

  const save = async () => {
    const t = text.normalize("NFC").trim();
    const opts = options.map((o) => o.normalize("NFC").trim());
    if (!t || chars(t) > 100) return toast.error("Write the question (up to 100 characters)");
    if (opts.some((o) => !o || chars(o) > 60)) return toast.error("Fill in every answer (up to 60 characters)");
    if (new Set(opts.map((o) => o.toLocaleLowerCase())).size !== opts.length) return toast.error("Each answer must be different");
    if (right >= opts.length) return toast.error("Mark the right answer");
    if (reason.trim().length < 3) return toast.error("Add a short reason");
    setBusy(true);
    const body = { text: t, options: opts, right_index: right, seconds, is_active: active, reason: reason.trim() };
    const res = question ? await updatePackQuestion(packId, question.id, body) : await addPackQuestion(packId, body);
    setBusy(false);
    if (!res?.status) return toast.error(res?.message || "Couldn't save the question");
    toast.success(question ? "Question saved" : "Question added");
    onClose();
    onDone();
  };

  return (
    <Modal show={open} size="lg" onClose={() => !busy && onClose()} className="z-[110]">
      <ModalHeader>{question ? "Edit question" : "New question"}</ModalHeader>
      <ModalBody>
        <div className="flex flex-col gap-4 text-sm">
          <div>
            <Label>Question or riddle</Label>
            <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Kí ló ń gun igi láì ní ẹsẹ̀?" />
            <p className={`text-[11px] text-right mt-1 ${chars(text) > 100 ? "text-error" : "text-darklink"}`}>{chars(text)}/100</p>
          </div>
          <div className="flex flex-col gap-2">
            <Label>Answers (mark the right one)</Label>
            {options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <Radio name="right" checked={right === i} onChange={() => setRight(i)} aria-label={`Answer ${LETTERS[i]} is right`} />
                <span className="w-4 text-xs text-darklink">{LETTERS[i]}</span>
                <TextInput
                  className="flex-1"
                  value={o}
                  onChange={(e) => setOptions((list) => list.map((x, j) => (j === i ? e.target.value : x)))}
                  color={chars(o) > 60 ? "failure" : undefined}
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      setOptions((list) => list.filter((_, j) => j !== i));
                      setRight((r) => (r === i ? 0 : r > i ? r - 1 : r));
                    }}
                    className="p-1 text-darklink hover:text-error"
                    aria-label="Remove answer"
                  >
                    <Icon icon="solar:trash-bin-minimalistic-linear" height={16} />
                  </button>
                )}
              </div>
            ))}
            {options.length < 4 && (
              <button type="button" onClick={() => setOptions((l) => [...l, ""])} className="text-xs font-semibold text-primary self-start">
                + Add an answer
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <Label>Time to answer</Label>
              <Select value={seconds} onChange={(e) => setSeconds(Number(e.target.value))}>
                {SECONDS.map((s) => (
                  <option key={s} value={s}>
                    {s === 60 ? "1 minute" : `${s} seconds`}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-center gap-2 pb-2">
              <ToggleSwitch checked={active} onChange={setActive} />
              <span className="text-sm">{active ? "Active" : "Off"}</span>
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
          {question ? "Save question" : "Add question"}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

// A CSV file read as UTF-8 (Excel's UTF-8 CSV keeps Àlọ́); nothing is saved
// if a row has a problem.
const ImportModal = ({ open, packId, onClose, onDone }: { open: boolean; packId: string; onClose: () => void; onDone: () => void }) => {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setFile(null);
      setReason("");
    }
  }, [open]);

  const pick = async (f?: File) => {
    if (!f) return;
    if (f.size > 800_000) return toast.error("Keep the file under 800 KB (about 1,000 questions)");
    const text = new TextDecoder("utf-8").decode(await f.arrayBuffer());
    if (text.includes("�")) {
      toast.error("That file isn't UTF-8. In Excel choose Save As → CSV UTF-8, so Yoruba marks survive.");
      return;
    }
    setFile({ name: f.name, text });
  };

  const save = async () => {
    if (!file) return toast.error("Choose a CSV file");
    if (reason.trim().length < 3) return toast.error("Add a short reason");
    setBusy(true);
    const res = await importPackQuestions(packId, file.text, reason.trim());
    setBusy(false);
    if (!res?.status) return toast.error(res?.message || "Couldn't import the file", { duration: 12000 });
    toast.success(`${res.data?.added ?? 0} added, ${res.data?.updated ?? 0} updated`);
    onClose();
    onDone();
  };

  return (
    <Modal show={open} size="md" onClose={() => !busy && onClose()} className="z-[110]">
      <ModalHeader>Import questions</ModalHeader>
      <ModalBody>
        <div className="flex flex-col gap-4 text-sm">
          <p className="text-darklink">
            Columns: <span className="font-mono text-xs">question, answer_1, answer_2, answer_3, answer_4, right, seconds, active</span>. Right is
            1-4 (or A-D), seconds 15, 30 or 60, active yes or no. A row with the same question as one in the pack updates it. Export first to get
            the layout.
          </p>
          <input ref={input} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          <Button color="light" onClick={() => input.current?.click()}>
            <Icon icon="solar:upload-linear" height={16} className="me-1" />
            {file ? file.name : "Choose a CSV file"}
          </Button>
          <ReasonField value={reason} onChange={setReason} />
        </div>
      </ModalBody>
      <ModalFooter>
        <Button color="light" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button color="primary" onClick={save} disabled={busy || !file}>
          {busy && <Spinner size="sm" light />}
          Import
        </Button>
      </ModalFooter>
    </Modal>
  );
};

const PackQuestionsView = ({ pack, message }: { pack: IQuestionPackDetail | null; message?: string }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const canManage = can("catalog.manage");
  const [show, setShow] = useState<"all" | "active" | "off">("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<IPackQuestion | null | "new">(null);
  const [switching, setSwitching] = useState<IPackQuestion | null>(null);
  const [editingPack, setEditingPack] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const list = useMemo(() => {
    const term = search.normalize("NFC").trim().toLocaleLowerCase();
    return (pack?.questions ?? []).filter(
      (q) =>
        (show === "all" || (show === "active") === q.is_active) &&
        (!term || q.text.toLocaleLowerCase().includes(term) || q.options.some((o) => o.toLocaleLowerCase().includes(term)))
    );
  }, [pack, show, search]);

  const summary = useMemo(() => (pack ? { ...pack, questions: pack.questions.length } : null), [pack]);

  if (!pack) {
    return (
      <CardBox>
        <div className="py-16 text-center text-darklink">
          <p>{message || "Question pack not found."}</p>
        </div>
      </CardBox>
    );
  }

  const download = async () => {
    setExporting(true);
    const res = await exportPackQuestions(pack.id);
    setExporting(false);
    if (!res?.status || !res.data) return toast.error(res?.message || "Couldn't export the questions");
    // The byte-order mark makes Excel read the file as UTF-8 (Àlọ́ stays Àlọ́).
    const blob = new Blob(["﻿", res.data.csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = res.data.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const active = pack.questions.filter((q) => q.is_active).length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={pack.name}
        subtitle={`${pack.games.map(gameLabel).join(", ") || "No games"} · ${pack.language.toUpperCase()} · ${active} of ${pack.questions.length} questions on${
          pack.is_active ? "" : " · pack is off"
        }`}
        back="/dashboards/livestreams/question-packs"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <Button color="light" size="sm" onClick={download} disabled={exporting}>
            {exporting ? <Spinner size="sm" /> : <Icon icon="solar:download-linear" height={16} className="me-1" />} Export CSV
          </Button>
          {canManage && (
            <>
              <Button color="light" size="sm" onClick={() => setImporting(true)}>
                <Icon icon="solar:upload-linear" height={16} className="me-1" /> Import CSV
              </Button>
              <Button color="light" size="sm" onClick={() => setEditingPack(true)}>
                Edit pack
              </Button>
              <Button color="primary" size="sm" onClick={() => setEditing("new")}>
                <Icon icon="solar:add-circle-linear" height={16} className="me-1" /> New question
              </Button>
            </>
          )}
        </div>
      </PageHeader>

      <CardBox>
        <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
          <h5 className="card-title">Questions · {list.length}</h5>
          <div className="flex items-center gap-2">
            <TextInput sizing="sm" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a question" />
            <Select sizing="sm" value={show} onChange={(e) => setShow(e.target.value as typeof show)}>
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="off">Off</option>
            </Select>
          </div>
        </div>
        {list.length ? (
          <div className="flex flex-col divide-y divide-border dark:divide-darkborder">
            {list.map((q) => (
              <div key={q.id} className={`py-3 flex items-start gap-3 ${q.is_active ? "" : "opacity-60"}`}>
                <span className="w-7 text-xs text-darklink tabular-nums pt-0.5">{q.position}.</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{q.text}</p>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {q.options.map((o, i) => (
                      <span
                        key={i}
                        className={`text-xs rounded-md px-2 py-0.5 ${
                          i === q.right_index ? "bg-lightsuccess text-success font-semibold" : "bg-lightgray dark:bg-dark"
                        }`}
                      >
                        {LETTERS[i]}. {o}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] text-darklink">{q.seconds} s</span>
                  {!q.is_active && <Chip label="Off" tone="bg-lightgray text-darklink dark:bg-dark" />}
                  {canManage && (
                    <>
                      <button onClick={() => setEditing(q)} className="text-xs font-semibold text-primary">
                        Edit
                      </button>
                      <button onClick={() => setSwitching(q)} className={`text-xs font-semibold ${q.is_active ? "text-error" : "text-success"}`}>
                        {q.is_active ? "Switch off" : "Switch on"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-darklink py-2">{pack.questions.length ? "No question matches." : "No questions yet. Add one or import a CSV."}</p>
        )}
        <p className="text-[11px] text-darklink mt-3">
          How often each question was asked and how many got it right aren&apos;t recorded: a game keeps its own copy of the question.
        </p>
      </CardBox>

      <QuestionModal
        open={editing !== null}
        packId={pack.id}
        question={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
        onDone={() => router.refresh()}
      />
      <ImportModal open={importing} packId={pack.id} onClose={() => setImporting(false)} onDone={() => router.refresh()} />
      <PackModal open={editingPack} pack={summary} onClose={() => setEditingPack(false)} onDone={() => router.refresh()} />
      <ReasonModal
        open={!!switching}
        title={switching?.is_active ? "Switch this question off?" : "Switch this question on?"}
        subject={switching?.text}
        confirmLabel={switching?.is_active ? "Switch off" : "Switch on"}
        color={switching?.is_active ? "warning" : "success"}
        maxLength={200}
        onClose={() => setSwitching(null)}
        onConfirm={async (reason) => {
          if (!switching) return;
          const res = await updatePackQuestion(pack.id, switching.id, { is_active: !switching.is_active, reason });
          if (!res?.status) {
            toast.error(res?.message || "Couldn't change the question");
            return false;
          }
          toast.success(switching.is_active ? "Question switched off" : "Question switched on");
          router.refresh();
        }}
      />
    </div>
  );
};

export default PackQuestionsView;
