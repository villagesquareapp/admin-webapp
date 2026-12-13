"use client";

import { useRouter } from "next/navigation";
import KpiCard from "@/app/components/shared/KpiCard";
import ReusableTable from "@/app/components/shared/ReusableTable";
import { QueryLink } from "@/app/context/queryNavigation";
import { createColumnHelper } from "@/utils/table";
import { ago, at, ListingCell, Person, QueryLookup, Status, words } from "../marketV2Ui";

const QUEUES = [
  { value: "", label: "Waiting for review" },
  { value: "in_review", label: "New listings" },
  { value: "price_check", label: "Price checks" },
  { value: "removed", label: "Removed" },
  { value: "rejected", label: "Rejected" },
  { value: "active", label: "Live" },
];

const ReviewQueueTable = ({ data, page, limit }: { data: IMarketListingQueue; page: number; limit: number }) => {
  const router = useRouter();
  const col = createColumnHelper<IMarketListingRow>();
  const showRemoval = data.queue === "removed" || data.queue === "rejected";

  const columns = [
    col.display({
      id: "listing",
      header: () => <span>Listing</span>,
      cell: (i) => {
        const r = i.row.original;
        return <ListingCell listing={{ id: r.id, title: r.title, price: r.price, currency_symbol: r.currency_symbol, photo: r.photo }} />;
      },
    }),
    col.display({
      id: "seller",
      header: () => <span>Seller</span>,
      cell: (i) => <Person person={i.row.original.seller} sub={i.row.original.store?.name} />,
    }),
    col.display({
      id: "details",
      header: () => <span>Details</span>,
      cell: (i) => {
        const r = i.row.original;
        return (
          <div className="text-xs text-darklink">
            <p>{r.category_name || "No category"}</p>
            <p>
              {words(r.condition)} · {r.photos_count} photo{r.photos_count === 1 ? "" : "s"}
              {r.sale_format !== "fixed" ? ` · ${words(r.sale_format)}` : ""}
            </p>
          </div>
        );
      },
    }),
    col.display({
      id: "status",
      header: () => <span>{showRemoval ? "Reason sent" : "Waiting"}</span>,
      cell: (i) => {
        const r = i.row.original;
        return (
          <div className="flex flex-col gap-1 items-start max-w-[260px]">
            <div className="flex items-center gap-1">
              <Status value={r.status} />
              {r.overdue && <Status value="failed" label="Past the promised time" />}
            </div>
            <p className="text-[11px] text-darklink whitespace-normal">
              {showRemoval ? r.removed_reason || r.status_reason || "—" : `Since ${at(r.waiting_since)} (${ago(r.waiting_since)})`}
            </p>
          </div>
        );
      },
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <QueryLink href="?queue=in_review">
          <KpiCard icon="solar:checklist-minimalistic-linear" value={data.counts.in_review} label="New listings waiting" tone="bg-lightwarning text-warning" />
        </QueryLink>
        <QueryLink href="?queue=price_check">
          <KpiCard icon="solar:tag-price-linear" value={data.counts.price_check} label="Price checks waiting" tone="bg-lightprimary text-primary" />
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
        tableTitle={QUEUES.find((q) => q.value === (data.queue === "review" ? "" : data.queue))?.label ?? "Listings"}
        filterDropdowns={[{ label: "Queue", key: "queue", options: QUEUES }]}
        extraButtons={
          <>
            <QueryLookup param="search" placeholder="Title" icon="solar:magnifer-linear" />
            <QueryLookup param="user" placeholder="Seller: username, email or id" />
          </>
        }
        onRowClick={(row: IMarketListingRow) => router.push(`/dashboards/markets/review/${row.id}`)}
      />
    </div>
  );
};

export default ReviewQueueTable;
