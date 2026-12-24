"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Label, Modal, ModalBody, ModalFooter, ModalHeader, Spinner, Textarea, TextInput } from "flowbite-react";
import { toast } from "sonner";
import ReusableTable from "@/app/components/shared/ReusableTable";
import ReasonModal from "@/app/components/shared/ReasonModal";
import { Button } from "@/app/components/shared/Button";
import { QueryLink, useQueryNavigation } from "@/app/context/queryNavigation";
import { createColumnHelper } from "@/utils/table";
import { usePermissions } from "@/utils/permissions";
import { getDailyLimits, removeLimitOverride, saveLimitOverride } from "@/app/api/live-play";
import { PersonCell } from "../../meetings/meetingsUi";
import { at, Chip, coins, handle, QueryLookup } from "../livePlayUi";

const TABS = [
  { key: "today", label: "Per person" },
  { key: "overrides", label: "Account limits" },
] as const;

export const LimitTabs = ({ tab }: { tab: "today" | "overrides" }) => (
  <div className="flex items-center gap-1 border-b border-ld">
    {TABS.map((t) => (
      <QueryLink
        key={t.key}
        href={t.key === "today" ? "?tab=" : "?tab=overrides"}
        className={`px-3 py-2 text-sm font-semibold border-b-2 -mb-px ${
          tab === t.key ? "border-primary text-primary" : "border-transparent text-darklink hover:text-primary"
        }`}
      >
        {t.label}
      </QueryLink>
    ))}
  </div>
);

const Meter = ({ used, limit }: { used: number; limit: number }) => {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 100;
  return (
    <div className="w-[120px]">
      <div className="h-1.5 rounded-full bg-lightgray dark:bg-dark overflow-hidden">
        <div className={`h-full ${pct >= 100 ? "bg-error" : pct >= 80 ? "bg-warning" : "bg-primary"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const DayPicker = ({ day, today }: { day: string; today: string }) => {
  const searchParams = useSearchParams();
  const { replaceQuery } = useQueryNavigation();
  return (
    <TextInput
      type="date"
      value={day}
      max={today}
      onChange={(e) => {
        const params = new URLSearchParams(searchParams.toString());
        if (e.target.value && e.target.value !== today) params.set("day", e.target.value);
        else params.delete("day");
        params.set("page", "1");
        replaceQuery(params);
      }}
    />
  );
};

export const DailyLimitsTable = ({
  data,
  message,
  page,
  limit,
}: {
  data: ILivePlayDayPage | null;
  message?: string;
  page: number;
  limit: number;
}) => {
  const { can } = usePermissions();
  const [editing, setEditing] = useState<{ user: ILivestreamPerson; give: number | null; receive: number | null } | null>(null);
  const col = createColumnHelper<ILivePlayDayRow>();
  const superAdmin = can("settings.payments");

  const columns = [
    col.display({
      id: "user",
      header: () => <span>Person</span>,
      cell: (i) => {
        const r = i.row.original;
        return (
          <div className="flex items-center gap-2">
            <PersonCell person={r.user} />
            {r.has_override && <Chip label="Own limit" tone="bg-lightinfo text-info" />}
          </div>
        );
      },
    }),
    col.display({
      id: "given",
      header: () => <span>Given</span>,
      cell: (i) => {
        const r = i.row.original;
        return (
          <div className="text-xs tabular-nums flex flex-col gap-1">
            <p>
              <b className="text-sm">{coins(r.given)}</b> of {coins(r.give_limit)} · {coins(r.left)} left
            </p>
            <Meter used={r.given} limit={r.give_limit} />
            {r.held_now > 0 && <p className="text-darklink">{coins(r.held_now)} still held</p>}
          </div>
        );
      },
    }),
    col.display({
      id: "received",
      header: () => <span>Received</span>,
      cell: (i) => {
        const r = i.row.original;
        return (
          <div className="text-xs tabular-nums flex flex-col gap-1">
            <p>
              <b className="text-sm">{coins(r.received)}</b> of {coins(r.receive_limit)} · {coins(r.receive_left)} left
            </p>
            <Meter used={r.received} limit={r.receive_limit} />
          </div>
        );
      },
    }),
    col.display({
      id: "limit",
      header: () => <span>At limit</span>,
      cell: (i) => {
        const r = i.row.original;
        return (
          <div className="flex gap-1">
            {r.at_give_limit && <Chip label="Giving" tone="bg-lighterror text-error" />}
            {r.at_receive_limit && <Chip label="Receiving" tone="bg-lighterror text-error" />}
            {!r.at_give_limit && !r.at_receive_limit && <span className="text-xs text-darklink">No</span>}
          </div>
        );
      },
    }),
    col.display({
      id: "action",
      header: () => <span />,
      cell: (i) => {
        const r = i.row.original;
        return superAdmin ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditing({
                user: r.user,
                give: r.has_override && r.give_limit !== data?.limits.give ? r.give_limit : null,
                receive: r.has_override && r.receive_limit !== data?.limits.receive ? r.receive_limit : null,
              });
            }}
            className="text-xs font-semibold text-primary whitespace-nowrap"
          >
            {r.has_override ? "Change limit" : "Set own limit"}
          </button>
        ) : null;
      },
    }),
  ];

  if (!data) return <p className="text-sm text-error">{message || "Couldn't load the daily limits"}</p>;

  return (
    <>
      <p className="text-xs text-darklink">
        {data.day === data.today ? "Today" : data.day} · app limits: give {coins(data.limits.give)}, receive {coins(data.limits.receive)} Coins a
        day · resets {at(data.resets_at)}. Given includes Coins still held for a running giveaway.
      </p>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={data.day === data.today ? "Today, closest to the limit first" : `${data.day}, closest to the limit first`}
        filterDropdowns={[
          {
            label: "At limit",
            key: "at_limit",
            options: [
              { value: "", label: "Everyone with Coins today" },
              { value: "yes", label: "At a limit" },
            ],
          },
        ]}
        extraButtons={
          <>
            <DayPicker day={data.day} today={data.today} />
            <QueryLookup param="user" placeholder="Username, email or id" />
          </>
        }
      />
      <OverrideModal
        target={editing}
        defaults={data.limits}
        onClose={() => setEditing(null)}
      />
    </>
  );
};

const toLimit = (raw: string): number | null | undefined => {
  if (!raw.trim()) return null;
  const n = Number(raw.replace(/[,\s]/g, ""));
  return Number.isInteger(n) && n >= 0 && n <= 100_000_000 ? n : undefined;
};

// Add or change one account's limits; a blank side keeps the app setting.
const OverrideModal = ({
  target,
  defaults,
  onClose,
}: {
  target: { user: ILivestreamPerson | null; give: number | null; receive: number | null } | null;
  defaults: { give: number; receive: number };
  onClose: () => void;
}) => {
  const router = useRouter();
  const [lookup, setLookup] = useState("");
  const [user, setUser] = useState<ILivestreamPerson | null>(null);
  const [give, setGive] = useState("");
  const [receive, setReceive] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!target) return;
    setUser(target.user);
    setLookup("");
    setGive(target.give != null ? String(target.give) : "");
    setReceive(target.receive != null ? String(target.receive) : "");
    setReason("");
  }, [target]);

  const find = async () => {
    if (!lookup.trim()) return;
    setBusy(true);
    const res = await getDailyLimits({ user: lookup.trim() }, 1, 1);
    setBusy(false);
    const found = res?.status ? res.data?.data?.[0]?.user : null;
    if (found) setUser(found);
    else toast.error(res?.message || "Nobody found");
  };

  const save = async () => {
    if (!user) return toast.error("Pick the account first");
    const g = toLimit(give);
    const r = toLimit(receive);
    if (g === undefined || r === undefined) return toast.error("Limits are whole Coins from 0 to 100,000,000");
    if (g === null && r === null) return toast.error("Set a give or a receive limit");
    if (reason.trim().length < 3) return toast.error("Add a short reason");
    setBusy(true);
    const res = await saveLimitOverride(user.uuid, { give_per_day: g, receive_per_day: r, reason: reason.trim() });
    setBusy(false);
    if (!res?.status) return toast.error(res?.message || "Couldn't save the limit");
    toast.success(`Limit saved for ${handle(user)}`);
    onClose();
    router.refresh();
  };

  return (
    <Modal show={!!target} size="md" onClose={() => !busy && onClose()} className="z-[110]">
      <ModalHeader>{target?.give != null || target?.receive != null ? "Change account limit" : "Set an account limit"}</ModalHeader>
      <ModalBody>
        <div className="flex flex-col gap-4 text-sm">
          {user ? (
            <div className="flex items-center justify-between gap-2">
              <PersonCell person={user} />
              {!target?.user && (
                <button className="text-xs text-primary font-semibold" onClick={() => setUser(null)}>
                  Change
                </button>
              )}
            </div>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                find();
              }}
            >
              <TextInput className="flex-1" value={lookup} onChange={(e) => setLookup(e.target.value)} placeholder="Username, email or id" />
              <Button type="submit" color="light" disabled={busy}>
                Find
              </Button>
            </form>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Give per day</Label>
              <TextInput value={give} inputMode="numeric" onChange={(e) => setGive(e.target.value)} placeholder={`App: ${coins(defaults.give)}`} />
            </div>
            <div>
              <Label>Receive per day</Label>
              <TextInput value={receive} inputMode="numeric" onChange={(e) => setReceive(e.target.value)} placeholder={`App: ${coins(defaults.receive)}`} />
            </div>
          </div>
          <p className="text-[11px] text-darklink">Leave a side blank to keep the app limit. 0 stops them giving or winning.</p>
          <div>
            <Label>Reason</Label>
            <Textarea rows={2} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why? This goes in the staff log." />
          </div>
        </div>
      </ModalBody>
      <ModalFooter>
        <Button color="light" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button color="primary" onClick={save} disabled={busy}>
          {busy && <Spinner size="sm" light />}
          Save limit
        </Button>
      </ModalFooter>
    </Modal>
  );
};

export const OverridesTable = ({
  data,
  message,
  page,
  limit,
}: {
  data: ILivePlayOverridesPage | null;
  message?: string;
  page: number;
  limit: number;
}) => {
  const { can } = usePermissions();
  const superAdmin = can("settings.payments");
  const [editing, setEditing] = useState<{ user: ILivestreamPerson | null; give: number | null; receive: number | null } | null>(null);
  const [removing, setRemoving] = useState<ILivePlayOverride | null>(null);
  const col = createColumnHelper<ILivePlayOverride>();

  const columns = [
    col.display({ id: "user", header: () => <span>Account</span>, cell: (i) => <PersonCell person={i.row.original.user} /> }),
    col.display({
      id: "limits",
      header: () => <span>Give / receive per day</span>,
      cell: (i) => {
        const o = i.row.original;
        const show = (n: number | null, app: number) => (n == null ? <span className="text-darklink">App ({coins(app)})</span> : <b>{coins(n)}</b>);
        return (
          <p className="text-sm tabular-nums">
            {show(o.give_per_day, data?.limits.give ?? 0)} / {show(o.receive_per_day, data?.limits.receive ?? 0)}
          </p>
        );
      },
    }),
    col.display({
      id: "why",
      header: () => <span>Why</span>,
      cell: (i) => {
        const o = i.row.original;
        return (
          <div className="text-xs max-w-[280px] whitespace-normal">
            <p>{o.reason || "—"}</p>
            <p className="text-darklink">
              {o.set_by?.name ?? "Staff"} · {at(o.updated_at)}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "action",
      header: () => <span />,
      cell: (i) => {
        const o = i.row.original;
        return superAdmin ? (
          <div className="flex gap-3 text-xs font-semibold">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setEditing({ user: o.user, give: o.give_per_day, receive: o.receive_per_day });
              }}
              className="text-primary"
            >
              Edit
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setRemoving(o);
              }}
              className="text-error"
            >
              Remove
            </button>
          </div>
        ) : null;
      },
    }),
  ];

  if (!data) return <p className="text-sm text-error">{message || "Couldn't load the account limits"}</p>;

  return (
    <>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle="Accounts with their own limit"
        extraButtons={
          <>
            <QueryLookup param="user" placeholder="Username, email or id" />
            {superAdmin && (
              <Button color="primary" className="h-10" onClick={() => setEditing({ user: null, give: null, receive: null })}>
                Add account limit
              </Button>
            )}
          </>
        }
      />
      {!superAdmin && <p className="text-[11px] text-darklink">Only super admins can set, change or remove an account limit.</p>}
      <OverrideModal target={editing} defaults={data.limits} onClose={() => setEditing(null)} />
      <ReasonModal
        open={!!removing}
        title="Remove this account limit?"
        subject={removing ? handle(removing.user) : undefined}
        text="They go back to the app limits."
        confirmLabel="Remove limit"
        maxLength={200}
        onClose={() => setRemoving(null)}
        onConfirm={async (reason) => {
          if (!removing) return;
          const res = await removeLimitOverride(removing.user.uuid, reason);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't remove the limit");
            return false;
          }
          toast.success("Account limit removed");
        }}
      />
    </>
  );
};
