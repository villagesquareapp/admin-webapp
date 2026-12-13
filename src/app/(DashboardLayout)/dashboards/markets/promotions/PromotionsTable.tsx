"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "flowbite-react";
import { toast } from "sonner";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import ReasonModal from "@/app/components/shared/ReasonModal";
import SidePanel from "@/app/components/shared/SidePanel";
import { createColumnHelper } from "@/utils/table";
import { usePermissions } from "@/utils/permissions";
import { getPromotion, stopPromotion } from "@/app/api/market-v2";
import { ActionButton, at, Field, ListingCell, Person, QueryLookup, Status, words } from "../marketV2Ui";

const STATES = [
  { value: "", label: "Running" },
  { value: "ended", label: "Ended" },
  { value: "stopped", label: "Stopped early" },
  { value: "all", label: "All promotions" },
];

const PLACEMENT: Record<string, string> = { search: "Top of search", home: "Home row", both: "Search and Home" };

const Results = ({ id, version }: { id: string; version: number }) => {
  const [p, setP] = useState<IMarketPromotion | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    getPromotion(id).then((res) => {
      if (!live) return;
      if (res?.status && res.data) setP(res.data);
      else setError(res?.message || "Couldn't load the results");
    });
    return () => {
      live = false;
    };
  }, [id, version]);
  if (error) return <p className="text-sm text-error">{error}</p>;
  if (!p) return <Spinner size="sm" />;
  const r = p.results;
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Field label="Shown">{r.impressions.toLocaleString()}</Field>
        <Field label="Views from the promotion">{r.views.toLocaleString()}</Field>
        <Field label="People reached">{r.reach.toLocaleString()}</Field>
        <Field label="Chats from them">{r.chats ?? 0}</Field>
        <Field label="Views a day">
          {r.views_per_day ?? 0} (usually {r.usual_views_per_day ?? 0}
          {r.times_usual ? `, ${r.times_usual}×` : ""})
        </Field>
      </div>
      {!!r.daily?.length && (
        <table className="w-full text-xs">
          <thead>
            <tr className="text-darklink text-left">
              <th className="py-1 font-medium">Day</th>
              <th className="py-1 font-medium text-right">Shown</th>
              <th className="py-1 font-medium text-right">From promotion</th>
              <th className="py-1 font-medium text-right">All views</th>
            </tr>
          </thead>
          <tbody>
            {r.daily.map((d) => (
              <tr key={d.day} className="border-t border-ld tabular-nums">
                <td className="py-1">{d.day}</td>
                <td className="py-1 text-right">{d.impressions}</td>
                <td className="py-1 text-right">{d.promoted_views}</td>
                <td className="py-1 text-right">{d.views}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

const PromotionsTable = ({ data, page, limit }: { data: IMarketPromotionsPage; page: number; limit: number }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [open, setOpen] = useState<IMarketPromotion | null>(null);
  const [stopping, setStopping] = useState<IMarketPromotion | null>(null);
  const [version, setVersion] = useState(0);
  const col = createColumnHelper<IMarketPromotion>();
  const canManage = can("content.manage");

  const columns = [
    col.display({ id: "listing", header: () => <span>Listing</span>, cell: (i) => <ListingCell listing={i.row.original.listing} /> }),
    col.display({ id: "seller", header: () => <span>Seller</span>, cell: (i) => <Person person={i.row.original.seller} /> }),
    col.display({
      id: "placement",
      header: () => <span>Where</span>,
      cell: (i) => {
        const p = i.row.original;
        return (
          <div className="text-xs">
            <p className="text-sm">{PLACEMENT[p.placement] ?? words(p.placement)}</p>
            <p className="text-darklink">
              {p.days} day{p.days === 1 ? "" : "s"} · {p.coins.toLocaleString()} Coins
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "results",
      header: () => <span>Shown / views</span>,
      cell: (i) => {
        const r = i.row.original.results;
        return (
          <span className="text-sm tabular-nums">
            {r.impressions.toLocaleString()} / {r.views.toLocaleString()}
          </span>
        );
      },
    }),
    col.display({
      id: "state",
      header: () => <span>State</span>,
      cell: (i) => {
        const p = i.row.original;
        return (
          <div className="flex flex-col items-start gap-1">
            <Status value={p.state} label={p.state === "stopped" ? `Stopped by ${p.stopped_by === "staff" ? "staff" : "seller"}` : undefined} />
            <span className="text-[11px] text-darklink">
              {at(p.starts_at)} – {at(p.ends_at)}
            </span>
          </div>
        );
      },
    }),
    col.display({
      id: "actions",
      header: () => <span />,
      cell: (i) => (i.row.original.state === "running" && canManage ? <ActionButton label="Stop" tone="error" onClick={() => setStopping(i.row.original)} /> : null),
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard icon="solar:rocket-linear" value={data.counts.running} label="Running now" tone="bg-lightsuccess text-success" />
        <KpiCard icon="solar:dollar-minimalistic-linear" value={data.counts.coins_running} label="Coins on running promotions" tone="bg-lightprimary text-primary" />
      </div>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={STATES.find((s) => s.value === (data.state === "running" ? "" : data.state))?.label ?? "Promotions"}
        filterDropdowns={[{ label: "State", key: "state", options: STATES }]}
        extraButtons={<QueryLookup param="user" placeholder="Seller: username, email or id" />}
        onRowClick={(row: IMarketPromotion) => setOpen(row)}
      />

      <SidePanel open={!!open} onClose={() => setOpen(null)} icon="solar:rocket-linear" title="Promotion results" subtitle={open?.listing.title ?? undefined}>
        {open && (
          <div className="flex flex-col gap-4">
            <ListingCell listing={open.listing} />
            <div>
              <Field label="State">
                <Status value={open.state} />
              </Field>
              <Field label="Where">{PLACEMENT[open.placement] ?? words(open.placement)}</Field>
              <Field label="Paid">{open.coins.toLocaleString()} Coins</Field>
              <Field label="Runs">
                {at(open.starts_at)} – {at(open.ends_at)}
              </Field>
              {open.stop_reason && <Field label="Why stopped">{open.stop_reason}</Field>}
            </div>
            <Results id={open.id} version={version} />
            {open.state === "running" && canManage && <ActionButton label="Stop this promotion" tone="error" onClick={() => setStopping(open)} />}
          </div>
        )}
      </SidePanel>

      <ReasonModal
        open={!!stopping}
        title="Stop this promotion?"
        subject={stopping?.listing.title ?? undefined}
        text="It ends now with no refund. The seller is told."
        confirmLabel="Stop promotion"
        placeholder="Why? The seller may see this."
        onClose={() => setStopping(null)}
        onConfirm={async (reason) => {
          if (!stopping) return;
          const res = await stopPromotion(stopping.id, reason);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't stop the promotion");
            return false;
          }
          toast.success("Promotion stopped");
          if (open?.id === stopping.id && res.data) setOpen(res.data);
          setVersion((v) => v + 1);
          router.refresh();
        }}
      />
    </div>
  );
};

export default PromotionsTable;
