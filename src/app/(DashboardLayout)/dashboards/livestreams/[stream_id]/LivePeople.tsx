"use client";

import { useCallback, useState } from "react";
import { Spinner, TextInput } from "flowbite-react";
import { Icon } from "@iconify/react";
import CardBox from "@/app/components/shared/CardBox";
import { Button } from "@/app/components/shared/Button";
import { CardPager, usePagedList } from "@/app/components/shared/CardPager";
import { findLivePerson, getLiveRemovals, getStageHistory } from "@/app/api/livestream";
import { PersonCell } from "../../meetings/meetingsUi";
import { at } from "../../live-money/livePlayUi";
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
const PersonFinder = ({ streamId, running, onChange }: { streamId: string; running: boolean; onChange: () => void }) => {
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

      <PersonActionModal
        streamId={streamId}
        target={acting}
        onClose={() => setActing(null)}
        onDone={() => {
          look();
          onChange();
        }}
      />
    </CardBox>
  );
};

const PAGE = 20;

export const actorName = (a: ILiveActor | null) => {
  if (!a) return "—";
  if (a.kind === "staff") return `${a.name || "Staff"} (staff)`;
  return a.username ? `@${a.username}` : a.name || `${a.uuid.slice(0, 8)}…`;
};

const STAGE_KIND: Record<LiveStageKind, { label: string; tone: string }> = {
  joined: { label: "Came on", tone: "bg-lightsuccess text-success" },
  left: { label: "Left", tone: NEUTRAL },
  not_joining: { label: "Not joining", tone: NEUTRAL },
  removed: { label: "Moved off", tone: "bg-lighterror text-error" },
  seat_expired: { label: "Seat expired", tone: "bg-lightwarning text-warning" },
  reconnecting: { label: "Reconnecting", tone: "bg-lightinfo text-info" },
  back: { label: "Back", tone: "bg-lightsuccess text-success" },
};

// Who came on and off the stage, newest first.
// version: bumped after a staff action elsewhere on the tab, to load again.
const StageHistory = ({ streamId, version }: { streamId: string; version: number }) => {
  const fetcher = useCallback((page: number) => getStageHistory(streamId, page, PAGE), [streamId, version]);
  const { page, setPage, data, busy } = usePagedList<ILiveStageEvent>(fetcher);
  return (
    <CardBox>
      <div className="flex items-center justify-between gap-2">
        <h5 className="card-title">Stage history{data?.total ? ` · ${data.total}` : ""}</h5>
        {busy && <Spinner size="sm" />}
      </div>
      {data?.data.length ? (
        <div className={`flex flex-col divide-y divide-border dark:divide-darkborder ${busy ? "opacity-60" : ""}`}>
          {data.data.map((e) => {
            const kind = STAGE_KIND[e.kind] ?? { label: e.kind.replace(/_/g, " "), tone: NEUTRAL };
            const self = !!e.by && e.by.uuid === e.user?.uuid;
            return (
              <div key={e.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <PersonCell person={e.user} />
                </div>
                <div className="min-w-0 flex-1 text-xs">
                  <span className={`${chip} ${kind.tone}`}>{kind.label}</span>
                  {e.by && !self && <p className="text-darklink mt-1 truncate">By {actorName(e.by)}</p>}
                  {e.reason && <p className="text-darklink truncate" title={e.reason}>“{e.reason}”</p>}
                </div>
                <span className="text-xs text-darklink shrink-0 tabular-nums">{at(e.created_at, "MMM d, h:mm:ss a")}</span>
              </div>
            );
          })}
        </div>
      ) : (
        !busy && <p className="text-sm text-darklink py-2">Nobody came on or off the stage.</p>
      )}
      <CardPager page={page} last={data?.last_page || 1} busy={busy} onPage={setPage} />
    </CardBox>
  );
};

// Removed or blocked by the host, or removed by staff; Lift lets them back in.
const Removals = ({ streamId, version }: { streamId: string; version: number }) => {
  const fetcher = useCallback((page: number) => getLiveRemovals(streamId, page, PAGE), [streamId, version]);
  const { page, setPage, data, busy, reload } = usePagedList<ILiveRemoval, ILiveRemovalsPage>(fetcher);
  const [lifting, setLifting] = useState<ILivestreamPerson | null>(null);
  return (
    <CardBox>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h5 className="card-title">Removed and blocked</h5>
          {data && (
            <p className="text-xs text-darklink">
              {data.active} kept out · {data.total ?? 0} in all
            </p>
          )}
        </div>
        {busy && <Spinner size="sm" />}
      </div>
      {data?.data.length ? (
        <div className={`flex flex-col divide-y divide-border dark:divide-darkborder ${busy ? "opacity-60" : ""}`}>
          {data.data.map((r) => {
            const why = REMOVAL_LABEL[r.reason] ?? { label: r.reason, tone: NEUTRAL };
            return (
              <div key={r.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <PersonCell person={r.user} />
                </div>
                <div className="min-w-0 flex-1 text-xs">
                  <span className={`${chip} ${why.tone}`}>{why.label}</span>
                  <p className="text-darklink mt-1 truncate">
                    By {actorName(r.removed_by)} · {at(r.created_at)}
                  </p>
                  {r.lifted_at && (
                    <p className="text-success truncate">
                      Lifted {at(r.lifted_at)}
                      {r.lifted_by ? ` by ${actorName(r.lifted_by)}` : ""}
                    </p>
                  )}
                </div>
                {!r.lifted_at && r.user && (
                  <PersonButton label="Lift" tone="success" onClick={() => setLifting(r.user as ILivestreamPerson)} />
                )}
              </div>
            );
          })}
        </div>
      ) : (
        !busy && <p className="text-sm text-darklink py-2">Nobody was removed or blocked.</p>
      )}
      <CardPager page={page} last={data?.last_page || 1} busy={busy} onPage={setPage} />
      <PersonActionModal
        streamId={streamId}
        target={lifting ? { action: "lift", user: lifting } : null}
        onClose={() => setLifting(null)}
        onDone={reload}
      />
    </CardBox>
  );
};

// The People tab: find someone and act on them, who was removed, and what
// happened on the stage.
const LivePeople = ({ streamId, running }: { streamId: string; running: boolean }) => {
  const [version, setVersion] = useState(0);
  return (
    <div className="grid grid-cols-12 gap-5 items-start">
      <div className="col-span-12 lg:col-span-5 flex flex-col gap-5">
        <PersonFinder streamId={streamId} running={running} onChange={() => setVersion((v) => v + 1)} />
        <Removals streamId={streamId} version={version} />
      </div>
      <div className="col-span-12 lg:col-span-7 flex flex-col gap-5">
        <StageHistory streamId={streamId} version={version} />
      </div>
    </div>
  );
};

export default LivePeople;
