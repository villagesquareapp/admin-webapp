"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Checkbox, Label, Modal, ModalBody, Spinner, Textarea } from "flowbite-react";
import { toast } from "sonner";
import { Button } from "@/app/components/shared/Button";
import { usePermissions } from "@/utils/permissions";
import { decideListing } from "@/app/api/market-v2";
import { usePhotoViewer } from "@/app/components/shared/PhotoViewer";
import { ActionButton, at, Empty, Field, PageHeader, Person, price, Section, Status, words } from "../../marketV2Ui";

const DECISIONS: Record<MarketListingDecision, { label: string; title: string; text: string; tone: "success" | "error" | "warning" | "primary" }> = {
  approve: { label: "Approve", title: "Approve this listing?", text: "It goes live for buyers and the seller is told.", tone: "success" },
  reject: { label: "Reject", title: "Reject this listing?", text: "The seller sees your reason and can fix the listing and send it again.", tone: "warning" },
  remove: { label: "Remove", title: "Remove this listing?", text: "It comes down at once. The seller sees your reason and can appeal.", tone: "error" },
  restore: { label: "Restore", title: "Restore this listing?", text: "It goes live again and the seller is told.", tone: "primary" },
};

const DecisionModal = ({
  decision,
  onClose,
  onDone,
  listingId,
}: {
  decision: MarketListingDecision | null;
  onClose: () => void;
  onDone: () => void;
  listingId: string;
}) => {
  const [reason, setReason] = useState("");
  const [strike, setStrike] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!decision) return null;
  const d = DECISIONS[decision];
  const needsReason = decision === "reject" || decision === "remove";

  const submit = async () => {
    if (needsReason && reason.trim().length < 3) {
      toast.error("Add the reason the seller will see");
      return;
    }
    setBusy(true);
    const res = await decideListing(listingId, {
      decision,
      ...(reason.trim() ? { reason: reason.trim() } : {}),
      ...(decision === "remove" ? { strike } : {}),
    });
    setBusy(false);
    if (!res?.status) {
      toast.error(res?.message || "Couldn't save the decision");
      return;
    }
    toast.success(`Listing ${res.data?.status ? words(res.data.status).toLowerCase() : "updated"}`);
    setReason("");
    setStrike(false);
    onDone();
  };

  return (
    <Modal show size="md" onClose={() => !busy && onClose()} popup className="z-[110]">
      <ModalBody>
        <div className="pt-6">
          <h3 className="text-lg font-semibold text-center">{d.title}</h3>
          <p className="text-sm text-darklink mt-1.5 text-center">{d.text}</p>
          <div className="mt-5 flex flex-col gap-3">
            <Textarea
              rows={3}
              value={reason}
              maxLength={500}
              placeholder={needsReason ? "Reason the seller sees" : "Note for the history (optional)"}
              onChange={(e) => setReason(e.target.value)}
              disabled={busy}
            />
            {decision === "remove" && (
              <div className="flex items-start gap-2">
                <Checkbox id="strike" checked={strike} onChange={(e) => setStrike(e.target.checked)} disabled={busy} />
                <Label htmlFor="strike" className="text-sm font-normal">
                  Give the seller a strike (they listed a removed item again)
                </Label>
              </div>
            )}
          </div>
          <div className="flex justify-center gap-3 mt-5">
            <Button color="light" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button color={d.tone === "error" ? "failure" : d.tone} onClick={submit} disabled={busy}>
              {busy && <Spinner size="sm" light />}
              {d.label}
            </Button>
          </div>
        </div>
      </ModalBody>
    </Modal>
  );
};

const ListingReviewDetail = ({ listing }: { listing: IMarketListingDetail }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const [decision, setDecision] = useState<MarketListingDecision | null>(null);
  const photos = listing.photos.filter((p) => p.url || p.thumbnail);
  const { open, viewer } = usePhotoViewer(
    photos.map((p, i) => ({ key: String(i), title: `Photo ${i + 1}`, url: (p.url || p.thumbnail) as string })),
    { title: listing.title }
  );
  const canManage = can("content.manage");

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={listing.title}
        subtitle={`${price(listing)} · ${listing.category?.name || "No category"} · listed ${at(listing.created_at)}`}
        back="/dashboards/markets/review"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <Status value={listing.status} />
          {listing.deleted && <Status value="removed" label="Deleted" />}
          {canManage &&
            (Object.keys(DECISIONS) as MarketListingDecision[])
              .filter((d) => listing.can[d])
              .map((d) => (
                <ActionButton
                  key={d}
                  label={DECISIONS[d].label}
                  tone={d === "approve" ? "success" : d === "remove" ? "error" : d === "reject" ? "warning" : "primary"}
                  onClick={() => setDecision(d)}
                />
              ))}
        </div>
      </PageHeader>

      {listing.status_reason && listing.status !== "active" && (
        <div className="rounded-xl border border-ld bg-lightwarning/40 px-4 py-3 text-sm">
          <span className="font-semibold">Reason the seller sees: </span>
          {listing.removal?.reason_sent ?? listing.status_reason}
        </div>
      )}

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-7 flex flex-col gap-4">
          <Section title={`Photos (${photos.length})`}>
            {photos.length ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {photos.map((p, i) => (
                  <button key={i} type="button" onClick={() => open(String(i))} className="aspect-square rounded-lg overflow-hidden bg-lightgray dark:bg-dark">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={(p.thumbnail || p.url) as string} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            ) : (
              <Empty text="No photos" />
            )}
            {viewer}
          </Section>
          <Section title="Description and specifications">
            <p className="text-sm text-darklink whitespace-pre-wrap break-words">{listing.description || "No description."}</p>
            {listing.specs.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 mt-2">
                {listing.specs.map((s, i) => (
                  <Field key={i} label={s.name}>
                    {s.value}
                  </Field>
                ))}
              </div>
            )}
          </Section>
          <Section title="History">
            {listing.history.length ? (
              <ol className="flex flex-col">
                {listing.history.map((h) => (
                  <li key={h.id} className="flex gap-3 py-2 border-b border-ld last:border-0">
                    <span className="text-xs text-darklink w-28 shrink-0">{at(h.at)}</span>
                    <div className="min-w-0 text-sm">
                      <p className="flex items-center gap-1.5 flex-wrap">
                        {h.from_status && <Status value={h.from_status} />}
                        <span className="text-darklink">→</span>
                        <Status value={h.to_status} />
                        <span className="text-xs text-darklink">
                          by {h.actor?.kind === "staff" ? `${h.actor.name ?? "Staff"} (staff)` : h.actor?.username ? `@${h.actor.username}` : words(h.actor_role)}
                        </span>
                      </p>
                      {h.reason && <p className="text-xs mt-1 whitespace-pre-wrap">{h.reason}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <Empty text="No history yet" />
            )}
          </Section>
        </div>

        <div className="col-span-12 lg:col-span-5 flex flex-col gap-4">
          <Section title="Seller">
            <Person person={listing.seller} />
            {listing.store && (
              <Link href={`/dashboards/markets/shops/${listing.store.id}`} className="text-xs text-primary hover:underline">
                {listing.store.name}
                {listing.store.is_main ? " (main store)" : ""} · {words(listing.store.status)}
              </Link>
            )}
            <div className="mt-1">
              {listing.seller.strikes.map((s) => (
                <Field key={s.role} label={`${words(s.role)} strikes`}>
                  {s.count} of {s.of}
                  {s.paused_until ? ` · paused until ${at(s.paused_until)}` : ""}
                </Field>
              ))}
            </div>
            <Link href={`/dashboards/markets/strikes?user=${listing.seller.uuid}`} className="text-xs text-primary hover:underline">
              See strikes
            </Link>
          </Section>
          <Section title="Details">
            <Field label="Price">{price(listing)}{listing.is_negotiable ? " (negotiable)" : ""}</Field>
            <Field label="Condition">{words(listing.condition)}</Field>
            <Field label="Sale">{words(listing.sale_format)}</Field>
            <Field label="Quantity">{listing.quantity ?? "—"}</Field>
            <Field label="Place">{listing.place ?? "—"}</Field>
            <Field label="Views">{listing.views_count}</Field>
            <Field label="Published">{at(listing.published_at)}</Field>
            <Field label="Expires">{at(listing.expires_at)}</Field>
          </Section>
          {listing.removal && (
            <Section title="Removal">
              <Field label="Removed">{at(listing.removal.at)}</Field>
              <Field label="Reason sent">{listing.removal.reason_sent ?? "—"}</Field>
              <Field label="Strike">{listing.removal.strike ? `Yes, clears ${at(listing.removal.strike.clears_at)}` : "No"}</Field>
              <Field label="Can appeal until">{at(listing.removal.appeal_until)}</Field>
            </Section>
          )}
          {listing.appeal && (
            <Section
              title="Appeal"
              extra={
                <Link href="/dashboards/markets/appeals" className="text-xs text-primary hover:underline">
                  Appeals
                </Link>
              }
            >
              <Field label="Status">
                <Status value={listing.appeal.status} />
              </Field>
              <Field label="Reason">{words(listing.appeal.reason)}</Field>
              <Field label="Reply by">{at(listing.appeal.reply_by)}</Field>
              {listing.appeal.text && <p className="text-sm whitespace-pre-wrap">{listing.appeal.text}</p>}
              {listing.appeal.decision_note && <p className="text-xs text-darklink">Answer: {listing.appeal.decision_note}</p>}
            </Section>
          )}
        </div>
      </div>

      <DecisionModal
        decision={decision}
        listingId={listing.id}
        onClose={() => setDecision(null)}
        onDone={() => {
          setDecision(null);
          router.refresh();
        }}
      />
    </div>
  );
};

export default ListingReviewDetail;
