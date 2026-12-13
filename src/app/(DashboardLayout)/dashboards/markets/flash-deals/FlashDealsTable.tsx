"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "flowbite-react";
import { toast } from "sonner";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import ReasonModal from "@/app/components/shared/ReasonModal";
import SidePanel from "@/app/components/shared/SidePanel";
import { QueryLink } from "@/app/context/queryNavigation";
import { createColumnHelper } from "@/utils/table";
import { usePermissions } from "@/utils/permissions";
import { cancelFlashDeal, getFlashDeal } from "@/app/api/market-v2";
import { ActionButton, at, Empty, Field, ListingCell, naira, Person, Status } from "../marketV2Ui";

const STATES = [
  { value: "", label: "Live now" },
  { value: "scheduled", label: "Scheduled" },
  { value: "ended", label: "Ended" },
  { value: "cancelled", label: "Cancelled" },
  { value: "all", label: "All deals" },
];

const Claims = ({ dealId, version }: { dealId: string; version: number }) => {
  const [deal, setDeal] = useState<IMarketFlashDeal | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    getFlashDeal(dealId).then((res) => {
      if (!live) return;
      if (res?.status && res.data) setDeal(res.data);
      else setError(res?.message || "Couldn't load the claims");
    });
    return () => {
      live = false;
    };
  }, [dealId, version]);
  if (error) return <p className="text-sm text-error">{error}</p>;
  if (!deal) return <Spinner size="sm" />;
  return deal.claims?.length ? (
    <ol className="flex flex-col gap-2">
      {deal.claims.map((c) => (
        <li key={c.id} className="flex items-center justify-between gap-3 border-b border-ld pb-2 last:border-0">
          <Person person={c.buyer} sub={`Claimed ${at(c.created_at)}`} />
          <div className="flex flex-col items-end gap-0.5">
            <Status value={c.status} />
            <span className="text-[11px] text-darklink">{c.status === "held" ? `Held until ${at(c.held_until)}` : at(c.ended_at)}</span>
          </div>
        </li>
      ))}
    </ol>
  ) : (
    <Empty text="No claims yet" />
  );
};

const FlashDealsTable = ({ data, page, limit }: { data: IMarketFlashDealsPage; page: number; limit: number }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [open, setOpen] = useState<IMarketFlashDeal | null>(null);
  const [cancelling, setCancelling] = useState<IMarketFlashDeal | null>(null);
  const [version, setVersion] = useState(0);
  const col = createColumnHelper<IMarketFlashDeal>();
  const canManage = can("content.manage");
  const windows = [{ value: "", label: "Every window" }, ...data.windows.map((w) => ({ value: w.key, label: `${w.key} (${w.deals})` }))];

  const columns = [
    col.display({ id: "listing", header: () => <span>Listing</span>, cell: (i) => <ListingCell listing={i.row.original.listing} /> }),
    col.display({ id: "seller", header: () => <span>Seller</span>, cell: (i) => <Person person={i.row.original.seller} /> }),
    col.display({
      id: "price",
      header: () => <span>Deal price</span>,
      cell: (i) => {
        const d = i.row.original;
        return (
          <div className="text-sm tabular-nums">
            <p className="font-semibold">{naira(d.price)}</p>
            <p className="text-xs text-darklink line-through">{naira(d.regular_price)}</p>
          </div>
        );
      },
    }),
    col.display({
      id: "window",
      header: () => <span>Window</span>,
      cell: (i) => {
        const d = i.row.original;
        return (
          <div className="text-xs text-darklink">
            <p className="text-dark dark:text-white">{d.window_key}</p>
            <p>
              {at(d.starts_at, "MMM d, h:mm a")} – {at(d.ends_at, "h:mm a")}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "claims",
      header: () => <span>Claimed</span>,
      cell: (i) => {
        const d = i.row.original;
        return (
          <span className="text-sm tabular-nums">
            {d.claimed} / {d.units}
            <span className="text-xs text-darklink"> · {d.completed} paid{d.waiting ? ` · ${d.waiting} waiting` : ""}</span>
          </span>
        );
      },
    }),
    col.display({ id: "state", header: () => <span>State</span>, cell: (i) => <Status value={i.row.original.state} /> }),
    col.display({
      id: "actions",
      header: () => <span />,
      cell: (i) => (i.row.original.can_cancel && canManage ? <ActionButton label="Cancel" tone="error" onClick={() => setCancelling(i.row.original)} /> : null),
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <QueryLink href="?state=">
          <KpiCard icon="solar:bolt-linear" value={data.counts.live} label="Live now" tone="bg-lightsuccess text-success" />
        </QueryLink>
        <QueryLink href="?state=scheduled">
          <KpiCard icon="solar:calendar-linear" value={data.counts.scheduled} label="Scheduled" tone="bg-lightinfo text-info" />
        </QueryLink>
      </div>
      <ReusableTable
        tableData={data.data}
        columns={columns}
        totalPages={data.last_page || 1}
        currentPage={page}
        pageSize={limit}
        dense
        compactTitle
        tableTitle={STATES.find((s) => s.value === (data.state === "live" ? "" : data.state))?.label ?? "Flash deals"}
        filterDropdowns={[
          { label: "State", key: "state", options: STATES },
          { label: "Window", key: "window", options: windows },
        ]}
        onRowClick={(row: IMarketFlashDeal) => setOpen(row)}
      />

      <SidePanel open={!!open} onClose={() => setOpen(null)} icon="solar:bolt-linear" title="Flash deal" subtitle={open?.window_key}>
        {open && (
          <div className="flex flex-col gap-4">
            <ListingCell listing={open.listing} />
            <div>
              <Field label="State">
                <Status value={open.state} />
              </Field>
              <Field label="Deal price">{naira(open.price)}</Field>
              <Field label="Usual price">{naira(open.regular_price)}</Field>
              <Field label="Units">{open.units}</Field>
              <Field label="Window">
                {at(open.starts_at)} – {at(open.ends_at)}
              </Field>
              {open.cancelled_at && <Field label="Cancelled">{at(open.cancelled_at)}</Field>}
            </div>
            <div>
              <h6 className="text-sm font-semibold mb-2">Claims</h6>
              <Claims dealId={open.id} version={version} />
            </div>
            {open.can_cancel && canManage && <ActionButton label="Cancel this deal" tone="error" onClick={() => setCancelling(open)} />}
          </div>
        )}
      </SidePanel>

      <ReasonModal
        open={!!cancelling}
        title="Cancel this flash deal?"
        subject={cancelling?.listing.title ?? undefined}
        text="It comes out of its window. Claims already held finish as usual."
        confirmLabel="Cancel deal"
        onClose={() => setCancelling(null)}
        onConfirm={async (reason) => {
          if (!cancelling) return;
          const res = await cancelFlashDeal(cancelling.id, reason);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't cancel the deal");
            return false;
          }
          toast.success("Flash deal cancelled");
          if (open?.id === cancelling.id && res.data) setOpen(res.data);
          setVersion((v) => v + 1);
          router.refresh();
        }}
      />
    </div>
  );
};

export default FlashDealsTable;
