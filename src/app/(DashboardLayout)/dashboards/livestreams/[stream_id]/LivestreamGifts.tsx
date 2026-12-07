"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { Spinner } from "flowbite-react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import CardBox from "@/app/components/shared/CardBox";
import { Button } from "@/app/components/shared/Button";
import { getLivestreamGifts } from "@/app/api/livestream";
import { PersonCell } from "../../meetings/meetingsUi";

const LIMIT = 20;
const num = (n: number) => new Intl.NumberFormat("en").format(n || 0);
const at = (iso: string) => {
  try {
    return format(parseISO(iso), "MMM d, h:mm:ss a");
  } catch {
    return iso;
  }
};
const handle = (p: ILivestreamPerson) => (p.username ? `@${p.username}` : p.name || "Unknown");

const Total = ({ label, t, note }: { label: string; t: ILivestreamGiftTotals; note?: string }) => (
  <div className="rounded-xl border border-ld p-3">
    <p className="text-[11px] text-darklink">{label}</p>
    <p className="text-lg font-bold tabular-nums leading-tight mt-1">{num(t.coins)} <span className="text-xs font-normal text-darklink">Coins</span></p>
    <p className="text-[11px] text-darklink">{num(t.gifts)} gift{t.gifts === 1 ? "" : "s"}{note ? ` · ${note}` : ""}</p>
  </div>
);

const HostChip = () => (
  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-lightprimary text-primary shrink-0">Host</span>
);

// Read-only: gifts sent in this live, from gifting.user_gifts.
const LivestreamGifts = ({ streamId }: { streamId: string }) => {
  const [data, setData] = useState<ILivestreamGifts | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getLivestreamGifts(streamId, page, LIMIT);
    if (res?.status && res.data) setData(res.data);
    else toast.error(res?.message || "Couldn't load the gifts");
    setLoading(false);
  }, [streamId, page]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <CardBox>
        <div className="flex justify-center py-10">{loading ? <Spinner /> : <p className="text-sm text-darklink">No gift data.</p>}</div>
      </CardBox>
    );
  }

  const { totals, top_gifters, receivers, gifts } = data;
  const lastPage = gifts.last_page || 1;

  return (
    <div className="flex flex-col gap-5">
      <CardBox>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Total label="All gifts" t={totals} note={`${num(totals.senders)} sender${totals.senders === 1 ? "" : "s"}`} />
          <Total label="From viewers" t={totals.from_viewers} />
          <Total label="From the host" t={totals.from_host} note="to co-hosts" />
          <div className="rounded-xl border border-ld p-3 text-[11px] text-darklink flex items-center">
            Coins are at today&apos;s gift prices; the stream&apos;s Diamonds and Cowries count host gifts too.
          </div>
        </div>
      </CardBox>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-6">
          <CardBox>
            <h5 className="card-title mb-2">Top gifters</h5>
            {top_gifters.length ? (
              <div className="flex flex-col divide-y divide-border dark:divide-darkborder">
                {top_gifters.map((g, i) => (
                  <div key={g.user.uuid} className="flex items-center gap-3 py-2">
                    <span className="w-5 text-xs font-semibold text-darklink tabular-nums">{i + 1}</span>
                    <div className="min-w-0 flex-1 flex items-center gap-2">
                      <PersonCell person={g.user} />
                      {g.is_host && <HostChip />}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold tabular-nums">{num(g.coins)} Coins</p>
                      <p className="text-[11px] text-darklink">{num(g.gifts)} gifts</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-darklink py-2">No gifts in this live.</p>}
          </CardBox>
        </div>
        <div className="col-span-12 lg:col-span-6">
          <CardBox>
            <h5 className="card-title mb-2">Who received</h5>
            {receivers.length ? (
              <div className="flex flex-col divide-y divide-border dark:divide-darkborder">
                {receivers.map((r) => (
                  <div key={r.user.uuid} className="flex items-center gap-3 py-2">
                    <div className="min-w-0 flex-1 flex items-center gap-2">
                      <PersonCell person={r.user} sub={r.is_host ? "Host" : "Co-host"} />
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold tabular-nums">{num(r.coins)} Coins</p>
                      <p className="text-[11px] text-darklink">
                        {num(r.gifts)} gifts{r.from_host.gifts ? ` · ${num(r.from_host.coins)} from the host` : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-darklink py-2">Nobody received gifts.</p>}
          </CardBox>
        </div>
      </div>

      <CardBox>
        <div className="flex items-center justify-between mb-2">
          <h5 className="card-title">Every gift · {num(gifts.total ?? 0)}</h5>
          {loading && <Spinner size="sm" />}
        </div>
        {gifts.data.length ? (
          <div className={`flex flex-col divide-y divide-border dark:divide-darkborder ${loading ? "opacity-60" : ""}`}>
            {gifts.data.map((g) => (
              <div key={g.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="relative size-8 rounded-lg overflow-hidden bg-lightgray dark:bg-dark shrink-0 grid place-items-center">
                  {g.gift.icon?.startsWith("http") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={g.gift.icon} alt="" className="size-full object-cover" />
                  ) : (
                    <Icon icon="solar:gift-bold" height={16} className="text-secondary" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate">
                    <span className="font-medium">{handle(g.sender)}</span>
                    {g.from_host && <span className="text-[10px] font-semibold text-primary"> (host)</span>}
                    <span className="text-darklink"> → </span>
                    <span className="font-medium">{handle(g.receiver)}</span>
                  </p>
                  <p className="text-[11px] text-darklink">{g.gift.name || "Gift"} · {at(g.created_at)}</p>
                </div>
                <span className="text-sm font-semibold tabular-nums shrink-0">{num(g.gift.value)} Coins</span>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-darklink py-2">No gifts in this live.</p>}
        {lastPage > 1 && (
          <div className="flex items-center justify-end gap-2 mt-4 text-sm">
            <Button size="xs" color="light" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <span className="tabular-nums">
              {page} / {lastPage}
            </span>
            <Button size="xs" color="light" disabled={page >= lastPage || loading} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </div>
        )}
      </CardBox>
    </div>
  );
};

export default LivestreamGifts;
