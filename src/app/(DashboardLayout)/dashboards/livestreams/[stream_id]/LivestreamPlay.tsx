"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { Spinner } from "flowbite-react";
import CardBox from "@/app/components/shared/CardBox";
import { getLiveGames } from "@/app/api/live-play";
import {
  at,
  Chip,
  coins,
  EmptyNote,
  GAME_LABEL,
  handle,
  HOLD_STATUS,
  MODE_LABEL,
  MoneyFigures,
  prizeText,
  receiptHref,
  StateChip,
} from "../../live-money/livePlayUi";

const Payer = ({ payer }: { payer: ILivePlayPayer | null }) =>
  !payer ? (
    <span className="text-darklink">No payer</span>
  ) : payer.kind === "sponsor" ? (
    <span>
      Sponsor <span className="font-medium">{handle(payer.user)}</span>
    </span>
  ) : (
    <span>The host</span>
  );

const Row = ({ r }: { r: ILivePlayGameRow | ILivePlayShareRow }) => {
  const title = r.kind === "game" ? GAME_LABEL[r.type] ?? r.type : `Fair share · ${MODE_LABEL[r.mode] ?? r.mode}`;
  const stuck = r.hold_status === "held" && r.state !== "running" && r.state !== "picking";
  return (
    <Link
      href={receiptHref(r.kind, r.id)}
      className="w-full text-left rounded-xl border border-ld p-3 hover:border-primary transition flex flex-col gap-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold flex items-center gap-2 flex-wrap">
            {title}
            <StateChip state={r.state} />
            {r.hold_status && r.hold_status !== "settled" && <Chip {...(HOLD_STATUS[r.hold_status] ?? { label: r.hold_status, tone: "" })} />}
            {stuck && <Chip label="Still held" tone="bg-lighterror text-error" />}
          </p>
          <p className="text-xs text-darklink mt-0.5">
            {prizeText(r.prize)} · <Payer payer={r.payer} /> · {at(r.created_at)}
          </p>
          {r.preview && <p className="text-xs mt-1 truncate max-w-[520px]">“{r.preview}”</p>}
        </div>
        <div className="text-right shrink-0 text-xs text-darklink">
          {r.kind === "game" ? (
            <p>
              {r.rounds_played} of {r.rounds} rounds
            </p>
          ) : (
            <p>
              {r.answered} answered · {r.right} right
            </p>
          )}
          <p>
            {r.winners} winner{r.winners === 1 ? "" : "s"}
            {r.unpaid ? ` · ${r.unpaid} unpaid` : ""}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-4 text-xs tabular-nums flex-wrap">
        <span>Held <b>{coins(r.held)}</b></span>
        <span>Given <b>{coins(r.given)}</b></span>
        <span>Returned <b>{coins(r.returned)}</b></span>
        {r.sponsor_fee > 0 && <span>10% paid <b>{coins(r.sponsor_fee)}</b></span>}
        <span className="ms-auto text-primary font-semibold inline-flex items-center gap-1">
          Receipt <Icon icon="solar:alt-arrow-right-linear" height={14} />
        </span>
      </div>
    </Link>
  );
};

// Games and Fair share run on this live, each opening its receipt.
const LivestreamPlay = ({ streamId }: { streamId: string }) => {
  const [data, setData] = useState<ILivePlayForLive | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getLiveGames(streamId);
    if (res?.status && res.data) {
      setData(res.data);
      setError(null);
    } else setError(res?.message || "Couldn't load games and Fair share");
    setLoading(false);
  }, [streamId]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <CardBox>
        <div className="flex justify-center py-10">{loading ? <Spinner /> : <p className="text-sm text-darklink">{error}</p>}</div>
      </CardBox>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <CardBox>
        <div className="flex items-center justify-between gap-3 mb-3">
          <h5 className="card-title">Coins on this live</h5>
          <button onClick={load} disabled={loading} className="text-xs font-semibold text-primary inline-flex items-center gap-1 disabled:opacity-50">
            <Icon icon="solar:refresh-linear" height={14} /> Refresh
          </button>
        </div>
        <MoneyFigures m={data.totals} />
        <p className="text-[11px] text-darklink mt-2">
          Held includes a sponsor&apos;s 10%. Given counts prizes paid so far while a hold is open.
        </p>
      </CardBox>

      <CardBox>
        <h5 className="card-title mb-3">Games · {data.games.length}</h5>
        {data.games.length ? (
          <div className="flex flex-col gap-2.5">
            {data.games.map((g) => (
              <Row key={g.id} r={g} />
            ))}
          </div>
        ) : (
          <EmptyNote text="No games on this live." />
        )}
      </CardBox>

      <CardBox>
        <h5 className="card-title mb-3">Fair share · {data.share_outs.length}</h5>
        {data.share_outs.length ? (
          <div className="flex flex-col gap-2.5">
            {data.share_outs.map((s) => (
              <Row key={s.id} r={s} />
            ))}
          </div>
        ) : (
          <EmptyNote text="No Fair share on this live." />
        )}
      </CardBox>
    </div>
  );
};

export default LivestreamPlay;
