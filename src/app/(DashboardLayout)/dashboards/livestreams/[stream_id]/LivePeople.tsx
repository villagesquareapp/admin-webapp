"use client";

import { useState } from "react";
import { Spinner, TextInput } from "flowbite-react";
import { Icon } from "@iconify/react";
import CardBox from "@/app/components/shared/CardBox";
import { Button } from "@/app/components/shared/Button";
import { findLivePerson } from "@/app/api/livestream";
import { PersonCell } from "../../meetings/meetingsUi";
import { PersonAction, PersonActionModal } from "../livestreamUi";

export const REMOVAL_LABEL: Record<LiveRemovalReason, { label: string; tone: string }> = {
  removed: { label: "Removed by the host", tone: "bg-lightwarning text-warning" },
  blocked: { label: "Blocked by the host", tone: "bg-lighterror text-error" },
  staff: { label: "Removed by staff", tone: "bg-lightprimary text-primary" },
};

export const chip = "text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap";
const NEUTRAL = "bg-lightgray text-darklink dark:bg-dark";

export const PersonButton = ({
  label,
  tone,
  onClick,
}: {
  label: string;
  tone: "warning" | "error" | "success";
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className={`text-[11px] font-semibold px-2.5 py-1 rounded-md whitespace-nowrap ${
      tone === "warning" ? "bg-lightwarning text-warning" : tone === "error" ? "bg-lighterror text-error" : "bg-lightsuccess text-success"
    }`}
  >
    {label}
  </button>
);

// Look someone up by username, email or id: where they are in this live, with
// the staff actions that fit.
const PersonFinder = ({ streamId, running }: { streamId: string; running: boolean }) => {
  const [term, setTerm] = useState("");
  const [found, setFound] = useState<ILivePersonLookup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [acting, setActing] = useState<{ action: PersonAction; user: ILivestreamPerson } | null>(null);

  const look = async (value = term) => {
    if (!value.trim()) return;
    setBusy(true);
    const res = await findLivePerson(streamId, value.trim());
    if (res?.status && res.data) {
      setFound(res.data);
      setError(null);
    } else {
      setFound(null);
      setError(res?.message || "Nobody matches that");
    }
    setBusy(false);
  };

  const p = found;
  return (
    <CardBox>
      <div>
        <h5 className="card-title">Find a person</h5>
        <p className="text-xs text-darklink">Username, email or user id. Removing someone keeps them out until it&apos;s lifted.</p>
      </div>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          look();
        }}
      >
        <TextInput
          className="flex-1"
          icon={() => <Icon icon="solar:user-id-linear" height={16} className="text-darklink" />}
          value={term}
          placeholder="@username, email or user id"
          onChange={(e) => setTerm(e.target.value)}
        />
        <Button type="submit" color="primary" className="h-10 whitespace-nowrap" disabled={busy || !term.trim()}>
          {busy && <Spinner size="sm" light />}
          Find
        </Button>
      </form>

      {error && <p className="text-sm text-darklink">{error}</p>}
      {p && (
        <div className="rounded-xl border border-ld p-3 flex items-center gap-3 flex-wrap">
          <div className="min-w-0 flex-1">
            <PersonCell person={p.user} />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {p.is_host && <span className={`${chip} bg-lightprimary text-primary`}>Host</span>}
            {p.on_stage && (
              <span className={`${chip} bg-lightsuccess text-success`}>
                On stage · {p.on_stage.role === "cohost" ? "co-host" : p.on_stage.role} · {p.on_stage.status}
              </span>
            )}
            {p.removal && (
              <span className={`${chip} ${REMOVAL_LABEL[p.removal.reason]?.tone ?? NEUTRAL}`}>
                {REMOVAL_LABEL[p.removal.reason]?.label ?? p.removal.reason}
              </span>
            )}
            {running && (
              <span className={`${chip} ${p.watching ? "bg-lightsuccess text-success" : NEUTRAL}`}>
                {p.watching == null ? "Watching: unknown" : p.watching ? "Watching now" : "Not watching"}
              </span>
            )}
          </div>
          {!p.is_host && (
            <div className="flex items-center gap-1.5 w-full justify-end">
              {running && p.on_stage && (
                <PersonButton label="Remove from stage" tone="warning" onClick={() => setActing({ action: "stage", user: p.user })} />
              )}
              {running && !p.removal && (
                <PersonButton label="Remove from the live" tone="error" onClick={() => setActing({ action: "live", user: p.user })} />
              )}
              {p.removal && <PersonButton label="Lift" tone="success" onClick={() => setActing({ action: "lift", user: p.user })} />}
            </div>
          )}
        </div>
      )}

      <PersonActionModal streamId={streamId} target={acting} onClose={() => setActing(null)} onDone={() => look()} />
    </CardBox>
  );
};

// The People tab: find someone and act on them.
const LivePeople = ({ streamId, running }: { streamId: string; running: boolean }) => (
  <div className="grid grid-cols-12 gap-5 items-start">
    <div className="col-span-12 lg:col-span-5 flex flex-col gap-5">
      <PersonFinder streamId={streamId} running={running} />
    </div>
  </div>
);

export default LivePeople;
