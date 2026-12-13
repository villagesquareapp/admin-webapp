"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Modal, ModalBody, Select, Spinner } from "flowbite-react";
import { toast } from "sonner";
import { Button } from "@/app/components/shared/Button";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import { createColumnHelper } from "@/utils/table";
import { usePermissions } from "@/utils/permissions";
import { decidePurseVerification } from "@/app/api/purse";
import { ActionButton, ago, at, Person, QueryLookup, Status, words } from "../../markets/marketV2Ui";
import { FAILURE_LABEL, KIND_LABEL, kindLabel, VerificationFiles } from "../purseUi";

const STATUSES = [
  { value: "", label: "Waiting for staff" },
  { value: "passed", label: "Passed" },
  { value: "failed", label: "Failed" },
  { value: "all", label: "All checks" },
];

const KINDS = [{ value: "", label: "Every check" }, ...Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))];

const DecideModal = ({
  v,
  decision,
  failures,
  onClose,
  onDone,
}: {
  v: IPurseVerification | null;
  decision: "passed" | "failed";
  failures: string[];
  onClose: () => void;
  onDone: () => void;
}) => {
  const [failure, setFailure] = useState("not_verified");
  const [busy, setBusy] = useState(false);
  if (!v) return null;
  const submit = async () => {
    setBusy(true);
    const res = await decidePurseVerification(v.id, decision, decision === "failed" ? failure : undefined);
    setBusy(false);
    if (!res?.status) {
      toast.error(res?.message || "Couldn't decide the check");
      return;
    }
    toast.success(decision === "passed" ? "Check passed" : "Check failed");
    onDone();
  };
  return (
    <Modal show size="md" onClose={() => !busy && onClose()} popup className="z-[110]">
      <ModalBody>
        <div className="pt-6 flex flex-col gap-4">
          <div className="text-center">
            <h3 className="text-lg font-semibold">{decision === "passed" ? "Pass this check?" : "Fail this check?"}</h3>
            <p className="text-sm text-darklink mt-1">
              {kindLabel(v.kind)} for {v.purse?.legal_name || v.user?.name || "this person"}.{" "}
              {decision === "passed" ? "Their Purse moves on to the next step." : "They're told why and can try again."}
            </p>
          </div>
          {decision === "failed" && (
            <Select value={failure} onChange={(e) => setFailure(e.target.value)} disabled={busy}>
              {failures.map((f) => (
                <option key={f} value={f}>
                  {FAILURE_LABEL[f] ?? words(f)}
                </option>
              ))}
            </Select>
          )}
          <div className="flex justify-center gap-3">
            <Button color="light" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button color={decision === "passed" ? "success" : "failure"} onClick={submit} disabled={busy}>
              {busy && <Spinner size="sm" light />}
              {decision === "passed" ? "Pass" : "Fail"}
            </Button>
          </div>
        </div>
      </ModalBody>
    </Modal>
  );
};

const VerificationsTable = ({ data, page, limit }: { data: IPurseVerificationsPage; page: number; limit: number }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [deciding, setDeciding] = useState<{ v: IPurseVerification; decision: "passed" | "failed" } | null>(null);
  const col = createColumnHelper<IPurseVerification>();
  const canDecide = can("verification.manage");
  const canFiles = can("users.private");

  const columns = [
    col.display({
      id: "who",
      header: () => <span>Person</span>,
      cell: (i) => {
        const v = i.row.original;
        return (
          <div className="flex flex-col gap-0.5">
            <Person person={v.user} sub={v.purse?.legal_name ?? undefined} />
            {v.user && (
              <Link href={`/dashboards/purse/${v.user.uuid}`} className="text-[11px] text-primary hover:underline">
                Purse: {words(v.purse?.status)} · level {v.purse?.level ?? 0}
              </Link>
            )}
          </div>
        );
      },
    }),
    col.display({
      id: "check",
      header: () => <span>Check</span>,
      cell: (i) => {
        const v = i.row.original;
        const details = Object.entries(v.details).filter(([, val]) => val != null && typeof val !== "object");
        return (
          <div className="max-w-[240px] whitespace-normal">
            <p className="text-sm">
              {kindLabel(v.kind)} <span className="text-xs text-darklink">· level {v.level}</span>
            </p>
            {details.length > 0 && <p className="text-[11px] text-darklink">{details.map(([k, val]) => `${words(k)}: ${String(val)}`).join(" · ")}</p>}
          </div>
        );
      },
    }),
    col.display({
      id: "files",
      header: () => <span>Files</span>,
      cell: (i) => {
        const v = i.row.original;
        return canFiles ? <VerificationFiles id={v.id} count={v.files_count} /> : <span className="text-xs text-darklink">{v.files_count} (needs private access)</span>;
      },
    }),
    col.display({
      id: "status",
      header: () => <span>Status</span>,
      cell: (i) => {
        const v = i.row.original;
        return (
          <div className="flex flex-col gap-0.5 items-start">
            <Status value={v.status} />
            <span className="text-[11px] text-darklink">
              {v.decided_at ? `${v.decided_by?.name ?? "Staff"} · ${at(v.decided_at)}` : `Sent ${ago(v.created_at)}`}
            </span>
            {v.failure && <span className="text-[11px] text-error">{FAILURE_LABEL[v.failure] ?? words(v.failure)}</span>}
          </div>
        );
      },
    }),
    col.display({
      id: "actions",
      header: () => <span />,
      cell: (i) => {
        const v = i.row.original;
        return canDecide && (v.status === "manual" || v.status === "pending") ? (
          <div className="flex gap-1.5">
            <ActionButton label="Pass" tone="success" onClick={() => setDeciding({ v, decision: "passed" })} />
            <ActionButton label="Fail" tone="error" onClick={() => setDeciding({ v, decision: "failed" })} />
          </div>
        ) : null;
      },
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard icon="solar:user-check-linear" value={data.counts.manual} label="Waiting for staff" tone="bg-lightwarning text-warning" />
        <KpiCard icon="solar:hourglass-linear" value={data.counts.pending} label="Waiting for the provider" tone="bg-lightinfo text-info" />
      </div>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={STATUSES.find((s) => s.value === (data.status === "waiting" ? "" : data.status))?.label ?? "Checks"}
        filterDropdowns={[
          { label: "Status", key: "status", options: STATUSES },
          { label: "Check", key: "kind", options: KINDS },
        ]}
        extraButtons={<QueryLookup param="user" placeholder="Username, email or id" />}
      />
      <DecideModal
        v={deciding?.v ?? null}
        decision={deciding?.decision ?? "passed"}
        failures={data.failures}
        onClose={() => setDeciding(null)}
        onDone={() => {
          setDeciding(null);
          router.refresh();
        }}
      />
    </div>
  );
};

export default VerificationsTable;
