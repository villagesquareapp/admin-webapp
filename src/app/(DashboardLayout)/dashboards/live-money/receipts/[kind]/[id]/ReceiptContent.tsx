"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { Select, Spinner } from "flowbite-react";
import { toast } from "sonner";
import CardBox from "@/app/components/shared/CardBox";
import ReasonModal from "@/app/components/shared/ReasonModal";
import { CardPager, usePagedList } from "@/app/components/shared/CardPager";
import { usePhotoViewer } from "@/app/components/shared/PhotoViewer";
import { usePermissions } from "@/utils/permissions";
import { getReceiptAnswers, getReceiptWinners, hideGameContent, returnGiveawayHold } from "@/app/api/live-play";
import { PersonCell } from "../../../../meetings/meetingsUi";
import {
  at,
  AWARD_STATUS,
  Chip,
  coins,
  END_REASON,
  handle,
  HOLD_STATUS,
  kindText,
  MoneyFigures,
  PageHeader,
  prizeText,
  seconds,
  StateChip,
} from "../../../livePlayUi";
import { AwardRow, ReverseModal } from "../../../payoutParts";

const PAGE = 25;

const Fact = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="rounded-xl border border-ld px-3 py-2.5 min-w-0">
    <p className="text-[11px] text-darklink">{label}</p>
    <div className="text-sm font-semibold mt-0.5 break-words">{value}</div>
  </div>
);

type HideTarget = { field: "photo" | "text"; roundId?: string; subject: string };

// Rounds whose text the host wrote (lyric lines always are).
const isHostText = (q: NonNullable<ILivePlayReceipt["questions"]>[number]) => q.written_by === "host" && !!(q.line || q.text);

const WrittenBy = ({ by }: { by: "host" | "pack" | null | undefined }) =>
  by === "host" ? (
    <Chip label="Host wrote" tone="bg-lightwarning text-warning" />
  ) : by === "pack" ? (
    <Chip label="From a pack" tone="bg-lightgray text-darklink dark:bg-dark" />
  ) : null;

const Options = ({ options, right, counts }: { options: ILivePlayOption[]; right: string | null; counts?: Record<string, number> | null }) => (
  <div className="grid sm:grid-cols-2 gap-1.5 mt-2">
    {options.map((o) => (
      <div
        key={o.id}
        className={`rounded-lg px-2.5 py-1.5 text-xs flex items-center justify-between gap-2 ${
          o.id === right ? "bg-lightsuccess text-success font-semibold" : "bg-lightgray dark:bg-dark"
        }`}
      >
        <span className="truncate">
          {o.id.toUpperCase()}. {o.text}
        </span>
        <span className="tabular-nums shrink-0">
          {counts?.[o.id] != null ? counts[o.id] : ""}
          {o.id === right && <Icon icon="solar:check-circle-bold" height={14} className="inline ms-1" />}
        </span>
      </div>
    ))}
  </div>
);

const Answers = ({ r }: { r: ILivePlayReceipt }) => {
  const [question, setQuestion] = useState("");
  const fetcher = useCallback(
    (page: number) => getReceiptAnswers(r.kind, r.id, page, PAGE, question || undefined),
    [r.kind, r.id, question]
  );
  const { page, setPage, data, busy } = usePagedList<ILivePlayAnswer>(fetcher);
  const asked = (r.questions ?? []).filter((q) => q.kind === "question" || q.kind === "verdict" || q.kind === "call");
  return (
    <CardBox>
      <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
        <h5 className="card-title">Who answered · {coins(data?.total ?? 0)}</h5>
        <div className="flex items-center gap-2">
          {busy && <Spinner size="sm" />}
          {asked.length > 1 && (
            <Select
              sizing="sm"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Every question</option>
              {asked.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.position}. {(q.line || q.text || q.kind).slice(0, 40)}
                </option>
              ))}
            </Select>
          )}
        </div>
      </div>
      {data?.data.length ? (
        <div className={`flex flex-col divide-y divide-border dark:divide-darkborder ${busy ? "opacity-60" : ""}`}>
          {data.data.map((a) => (
            <div key={`${a.question_id}:${a.user.uuid}`} className="flex items-center gap-3 py-2 text-sm">
              {a.round != null && <span className="w-6 text-xs text-darklink tabular-nums">{a.round}.</span>}
              <div className="min-w-0 flex-1">
                <PersonCell person={a.user} />
              </div>
              <div className="min-w-0 w-[34%]">
                <p className={`truncate ${a.is_right ? "text-success font-semibold" : a.is_right === false ? "text-error" : ""}`}>
                  {a.option_id.toUpperCase()}. {a.option_text ?? ""}
                </p>
                <p className="text-[11px] text-darklink">
                  {seconds(a.answered_ms)}
                  {a.answered_at ? ` · ${at(a.answered_at, "h:mm:ss a")}` : ""}
                </p>
              </div>
              <div className="w-[120px] text-right shrink-0">
                {a.award ? (
                  <Chip {...(AWARD_STATUS[a.award.status] ?? { label: a.award.status, tone: "" })} />
                ) : a.is_right ? (
                  <span className="text-[11px] text-darklink">{r.mode === "i_pick" ? "Not picked" : "Right, not paid"}</span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : (
        !busy && <p className="text-sm text-darklink py-2">Nobody answered.</p>
      )}
      <CardPager page={page} last={data?.last_page || 1} busy={busy} onPage={setPage} />
    </CardBox>
  );
};

const Winners = ({ r, canReverse }: { r: ILivePlayReceipt; canReverse: boolean }) => {
  const fetcher = useCallback((page: number) => getReceiptWinners(r.kind, r.id, page, PAGE), [r.kind, r.id]);
  const { page, setPage, data, busy, reload } = usePagedList<ILivePlayAward>(fetcher);
  const [reversing, setReversing] = useState<ILivePlayAward | null>(null);
  return (
    <CardBox>
      <div className="flex items-center justify-between gap-3 mb-2">
        <h5 className="card-title">Who was paid · {coins(data?.total ?? 0)}</h5>
        {busy && <Spinner size="sm" />}
      </div>
      {data?.data.length ? (
        <div className={`flex flex-col divide-y divide-border dark:divide-darkborder ${busy ? "opacity-60" : ""}`}>
          {data.data.map((a) => (
            <AwardRow key={a.id} a={a} onReverse={canReverse && a.can_reverse ? () => setReversing(a) : undefined} />
          ))}
        </div>
      ) : (
        !busy && <p className="text-sm text-darklink py-2">Nobody won a prize.</p>
      )}
      <CardPager page={page} last={data?.last_page || 1} busy={busy} onPage={setPage} />
      <ReverseModal award={reversing} onClose={() => setReversing(null)} onDone={reload} />
    </CardBox>
  );
};

// Hidden or removed by staff, from the staff log.
const HiddenChip = ({ h, label }: { h: ILivePlayHidden; label: string }) => (
  <span title={at(h.at)}>
    <Chip label={`${label}${h.by?.name ? ` by ${h.by.name}` : ""}`} tone="bg-lightgray text-darklink dark:bg-dark" />
  </span>
);

const HostContent = ({ r, onHide }: { r: ILivePlayReceipt; onHide?: (h: HideTarget) => void }) => {
  const c = r.host_content;
  const photo = c?.item?.photo_url;
  const photos = useMemo(() => (photo ? [{ key: "item", title: c?.item?.name || "Guess the price", url: photo }] : []), [photo, c?.item?.name]);
  const { open, viewer } = usePhotoViewer(photos, { title: "Guess the price photo" });
  if (!c || (!c.item && !c.matter && !c.tale_title)) return null;
  const photoHidden = r.staff_hidden?.find((h) => h.field === "photo");
  return (
    <CardBox>
      <div className="flex items-center justify-between gap-2 mb-3">
        <h5 className="card-title">What the host showed</h5>
        {photoHidden ? (
          <HiddenChip h={photoHidden} label="Photo hidden" />
        ) : (
          photo &&
          r.type === "guess_price" &&
          onHide && (
            <button
              onClick={() => onHide({ field: "photo", subject: c.item?.name || "Guess the price photo" })}
              className="text-xs font-semibold bg-lighterror text-error px-2.5 py-1 rounded-md"
            >
              Hide photo
            </button>
          )
        )}
      </div>
      {c.item && (
        <div className="flex gap-3 items-start">
          {photo ? (
            <button onClick={() => open("item")} className="size-24 rounded-xl overflow-hidden border border-ld shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" className="size-full object-cover" />
            </button>
          ) : (
            <span className="size-24 rounded-xl grid place-items-center bg-lightgray dark:bg-dark text-darklink text-xs">No photo</span>
          )}
          <div className="text-sm">
            <p className="font-semibold">{c.item.name ?? "—"}</p>
            {c.item.from && <p className="text-darklink">From {c.item.from}</p>}
            {c.item.price != null && <p className="text-darklink tabular-nums">Real price {coins(c.item.price)}</p>}
          </div>
        </div>
      )}
      {c.matter && (
        <div className="text-sm">
          <p className="text-[11px] text-darklink">The matter</p>
          <p className="font-semibold">“{c.matter}”</p>
          {c.sides.length > 0 && (
            <p className="text-xs text-darklink mt-1">
              Sides: {c.sides.map((s) => s.name || handle(s.user)).join(" vs ")}
            </p>
          )}
        </div>
      )}
      {c.tale_title && (
        <p className="text-sm">
          <span className="text-darklink">Tale: </span>
          <span className="font-semibold">{c.tale_title}</span>
        </p>
      )}
      {viewer}
    </CardBox>
  );
};

const ReceiptContent = ({ receipt: r, message }: { receipt: ILivePlayReceipt | null; message?: string }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [returning, setReturning] = useState(false);
  const [hiding, setHiding] = useState<HideTarget | null>(null);

  if (!r) {
    return (
      <CardBox>
        <div className="py-16 text-center text-darklink">
          <Icon icon="solar:bill-cross-linear" height={40} className="mx-auto mb-3" />
          <p>{message || "Receipt not found."}</p>
        </div>
      </CardBox>
    );
  }

  const m = r.money;
  const finance = can("finance.manage");
  const canModerate = can("content.manage") && r.kind === "game";
  const hides = r.staff_hidden ?? [];
  const allTextHidden = hides.find((h) => h.field === "text" && !h.round_id);
  const roundHidden = (id: string) => hides.find((h) => h.field === "text" && h.round_id === id);
  const hostWritten = (r.questions ?? []).filter((q) => isHostText(q) && !roundHidden(q.id));
  const live = r.livestream;
  const title = `${kindText({ kind: r.kind, type: r.type, mode: r.mode })} receipt`;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={title}
        subtitle={`${live.title || "Untitled live"} · hosted by ${handle(r.host)} · ${at(r.created_at)}`}
        back={`/dashboards/livestreams/${live.uuid}?tab=play`}
      >
        <div className="flex items-center gap-2 flex-wrap">
          <StateChip state={r.state} />
          {m.hold_status && m.hold_status !== "settled" && <Chip {...(HOLD_STATUS[m.hold_status] ?? { label: m.hold_status, tone: "" })} />}
          {finance && m.hold_status === "held" && (
            <button onClick={() => setReturning(true)} className="text-xs font-semibold bg-error text-white px-3 py-1.5 rounded-md">
              Return this hold
            </button>
          )}
        </div>
      </PageHeader>

      <div className="grid grid-cols-12 gap-5 items-start">
        <div className="col-span-12 lg:col-span-7 flex flex-col gap-5">
          <CardBox>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <Fact label="Prize" value={prizeText(r.prize)} />
              {r.kind === "game" ? (
                <>
                  <Fact label="Places a round" value={r.places ?? "—"} />
                  <Fact label="Rounds" value={`${r.rounds_played ?? 0} of ${r.rounds ?? 0} played`} />
                </>
              ) : (
                <>
                  <Fact label="Places" value={r.places ?? "—"} />
                  <Fact label="Answered" value={`${coins(r.answered)} · ${coins(r.right)} right`} />
                </>
              )}
              <Fact label="Each place" value={`${coins(r.prize.each_coins)} Coins`} />
              <Fact
                label="Paid by"
                value={r.payer?.kind === "sponsor" ? `Sponsor ${handle(r.payer.user)}` : r.payer ? "The host" : "Nobody (no prize)"}
              />
              <Fact
                label="Winners"
                value={`${r.winners}${r.unpaid ? ` · ${r.unpaid} unpaid` : ""}${r.cancelled ? ` · ${r.cancelled} not paid` : ""}${
                  r.reversed ? ` · ${r.reversed} reversed` : ""
                }`}
              />
              {r.picked_by && <Fact label="Picked by" value={handle(r.picked_by)} />}
              <Fact label="Ended" value={r.ended_at ? `${at(r.ended_at)} · ${END_REASON[r.end_reason ?? ""] ?? r.end_reason ?? ""}` : "Not yet"} />
            </div>
          </CardBox>

          {r.kind === "fair_share" && (
            <CardBox>
              <div className="flex items-center justify-between gap-2">
                <h5 className="card-title">The question</h5>
                {r.question && <WrittenBy by={r.question.written_by} />}
              </div>
              {r.question ? (
                <>
                  <p className="text-sm font-semibold mt-2">{r.question.text}</p>
                  <Options options={r.question.options} right={r.question.right_option_id} counts={r.counts} />
                  <p className="text-[11px] text-darklink mt-2">
                    {r.question.seconds} s · opened {at(r.question.opens_at, "h:mm:ss a")}
                  </p>
                </>
              ) : (
                <p className="text-sm text-darklink mt-2">No question: the first people to join the share-out win.</p>
              )}
            </CardBox>
          )}

          {r.kind === "game" && (
            <CardBox>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h5 className="card-title">Questions</h5>
                {allTextHidden ? (
                  <HiddenChip h={allTextHidden} label="Host text removed" />
                ) : (
                  canModerate &&
                  hostWritten.length > 0 && (
                    <button
                      onClick={() => setHiding({ field: "text", subject: `${hostWritten.length} host-written round${hostWritten.length === 1 ? "" : "s"}` })}
                      className="text-xs font-semibold bg-lighterror text-error px-2.5 py-1 rounded-md"
                    >
                      Remove all host text
                    </button>
                  )
                )}
              </div>
              {r.questions?.length ? (
                <div className="flex flex-col divide-y divide-border dark:divide-darkborder">
                  {r.questions.map((q) => (
                    <div key={q.id} className="py-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm">
                          <span className="text-darklink tabular-nums">{q.position}. </span>
                          {q.kind !== "question" && <span className="text-[11px] text-darklink uppercase me-1">{q.kind}</span>}
                          <span className="font-semibold">{q.line || q.text || "—"}</span>
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <WrittenBy by={q.written_by} />
                          <Chip label={q.status} tone="bg-lightgray text-darklink dark:bg-dark capitalize" />
                          {roundHidden(q.id) ? (
                            <HiddenChip h={roundHidden(q.id)!} label="Text removed" />
                          ) : (
                            canModerate &&
                            !allTextHidden &&
                            isHostText(q) && (
                              <button
                                onClick={() => setHiding({ field: "text", roundId: q.id, subject: q.line || q.text || "" })}
                                className="text-[11px] font-semibold text-error border border-error/40 px-2 py-0.5 rounded-md"
                              >
                                Remove text
                              </button>
                            )
                          )}
                        </div>
                      </div>
                      {q.line && q.text && q.text !== q.line && <p className="text-xs text-darklink mt-0.5">{q.text}</p>}
                      {q.options.length > 0 && <Options options={q.options} right={q.right_option_id} counts={q.counts} />}
                      <p className="text-[11px] text-darklink mt-1.5">
                        {q.seconds} s{q.opens_at ? ` · opened ${at(q.opens_at, "h:mm:ss a")}` : ""} · {coins(q.answered)} answered ·{" "}
                        {coins(q.right)} right{q.pays ? "" : q.kind === "question" ? " · no prize this round" : ""}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-darklink">No questions yet.</p>
              )}
            </CardBox>
          )}

          <HostContent r={r} onHide={canModerate ? setHiding : undefined} />
          <Answers r={r} />
        </div>

        <div className="col-span-12 lg:col-span-5 flex flex-col gap-5">
          <CardBox>
            <h5 className="card-title mb-3">Coins</h5>
            <MoneyFigures m={m} compact />
            <div className="text-xs text-darklink mt-3 flex flex-col gap-1">
              {m.outcome && <p>Outcome: {END_REASON[m.outcome] ?? m.outcome.replace(/_/g, " ")}</p>}
              {m.settled_at && <p>Settled {at(m.settled_at)}</p>}
              {m.returned_by && (
                <p>
                  Returned by {m.returned_by.name ?? "staff"}
                  {m.return_reason ? `: ${m.return_reason}` : ""}
                </p>
              )}
              {!m.hold_id && <p>No Coins were held (a prize-free round).</p>}
            </div>
          </CardBox>

          {r.sponsor && (
            <CardBox>
              <h5 className="card-title mb-2">Sponsor</h5>
              <PersonCell person={r.sponsor.user} />
              <div className="grid grid-cols-2 gap-2 mt-3">
                <Fact label={`Host's ${m.sponsor_fee_percent}% held`} value={`${coins(m.sponsor_fee_held)} Coins`} />
                <Fact label={`${m.sponsor_fee_percent}% paid to host`} value={`${coins(m.sponsor_fee)} Coins`} />
                {r.sponsor.offer && (
                  <Fact
                    label="Offer"
                    value={`${coins(r.sponsor.offer.used_coins)} of ${coins(r.sponsor.offer.up_to)} used · ${r.sponsor.offer.status}`}
                  />
                )}
                {r.sponsor.ask && (
                  <Fact label="Ask" value={`${coins(r.sponsor.ask.room_coins)} Coins · ${r.sponsor.ask.status}`} />
                )}
              </div>
              <p className="text-[11px] text-darklink mt-2">
                The host gets {m.sponsor_fee_percent}% of what was actually given, paid when the hold settles; nothing if nobody won
                or the game ended early.
              </p>
              <Link href={`/dashboards/live-money/sponsors?user=${encodeURIComponent(r.sponsor.user?.uuid ?? "")}`} className="text-xs font-semibold text-primary mt-2 inline-block">
                Sponsor records for this person
              </Link>
            </CardBox>
          )}

          <Winners r={r} canReverse={finance} />
        </div>
      </div>

      <ReasonModal
        open={!!hiding}
        title={hiding?.field === "photo" ? "Hide this photo?" : hiding?.roundId ? "Remove this round's text?" : "Remove all host text?"}
        subject={hiding?.subject}
        text="It's taken down in the app and the live is told. Your reason goes in the staff log."
        confirmLabel={hiding?.field === "photo" ? "Hide photo" : "Remove text"}
        icon="solar:eye-closed-bold-duotone"
        placeholder="Why? (3 to 200 characters)"
        maxLength={200}
        onClose={() => setHiding(null)}
        onConfirm={async (reason) => {
          if (!hiding) return;
          const res = await hideGameContent(r.id, hiding.field, reason, hiding.roundId);
          if (!res?.status) {
            toast.error(res?.message || "It wasn't hidden");
            return false;
          }
          toast.success(hiding.field === "photo" ? "Photo hidden" : "Text removed");
          router.refresh();
        }}
      />

      <ReasonModal
        open={returning}
        title="Return this hold?"
        subject={`${coins(m.held)} Coins held`}
        text="Prizes decided but not paid are cancelled, the rest goes back to the payer with no sponsor fee, and anything still running on it stops."
        confirmLabel="Return hold"
        maxLength={200}
        onClose={() => setReturning(false)}
        onConfirm={async (reason) => {
          if (!m.hold_id) return;
          const res = await returnGiveawayHold(m.hold_id, reason);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't return the hold");
            return false;
          }
          toast.success(res.data?.returned_now === false ? "It had already settled" : "Hold returned to the payer");
          router.refresh();
        }}
      />
    </div>
  );
};

export default ReceiptContent;
