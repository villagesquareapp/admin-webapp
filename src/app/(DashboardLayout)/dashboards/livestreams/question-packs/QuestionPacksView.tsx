"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import CardBox from "@/app/components/shared/CardBox";
import ReasonModal from "@/app/components/shared/ReasonModal";
import ReorderModal from "@/app/components/shared/ReorderModal";
import { Button } from "@/app/components/shared/Button";
import { usePermissions } from "@/utils/permissions";
import { reorderQuestionPacks, updateQuestionPack } from "@/app/api/live-play";
import { Chip } from "../../live-money/livePlayUi";
import { gameLabel, PackModal } from "./packUi";

const QuestionPacksView = ({ packs, message }: { packs: IQuestionPack[] | null; message?: string }) => {
  const router = useRouter();
  const { can } = usePermissions();
  const canManage = can("catalog.manage");
  const [editing, setEditing] = useState<IQuestionPack | null | "new">(null);
  const [switching, setSwitching] = useState<IQuestionPack | null>(null);
  const [ordering, setOrdering] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null);
  const items = useMemo(
    () => (packs ?? []).map((p) => ({ id: p.id, label: p.name, sub: p.games.map(gameLabel).join(", "), muted: !p.is_active })),
    [packs]
  );

  if (!packs) return <p className="text-sm text-error">{message || "Couldn't load the question packs"}</p>;

  return (
    <CardBox>
      <div className="flex items-center justify-between gap-3 mb-3">
        <h5 className="card-title">Packs · {packs.length}</h5>
        {canManage && (
          <div className="flex gap-2">
            {packs.length > 1 && (
              <Button color="light" size="sm" onClick={() => setOrdering(true)}>
                <Icon icon="solar:sort-vertical-linear" height={16} className="me-1" /> Order
              </Button>
            )}
            <Button color="primary" size="sm" onClick={() => setEditing("new")}>
              <Icon icon="solar:add-circle-linear" height={16} className="me-1" /> New pack
            </Button>
          </div>
        )}
      </div>
      {packs.length ? (
        <div className="flex flex-col divide-y divide-border dark:divide-darkborder">
          {packs.map((p) => (
            <div key={p.id} className={`flex items-center gap-3 py-3 ${p.is_active ? "" : "opacity-60"}`}>
              <span className="size-10 rounded-lg overflow-hidden bg-lightprimary text-primary grid place-items-center shrink-0">
                {p.icon?.startsWith("http") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.icon} alt="" className="size-full object-cover" />
                ) : (
                  <Icon icon="solar:question-square-linear" height={20} />
                )}
              </span>
              <Link href={`/dashboards/livestreams/question-packs/${p.id}`} className="min-w-0 flex-1 group">
                <p className="text-sm font-semibold group-hover:text-primary truncate">{p.name}</p>
                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                  {p.games.map((g) => (
                    <Chip key={g} label={gameLabel(g)} tone="bg-lightgray text-darklink dark:bg-dark" />
                  ))}
                  <span className="text-[11px] text-darklink uppercase">{p.language}</span>
                </div>
              </Link>
              <div className="text-right text-xs text-darklink shrink-0">
                <p>
                  <b className="text-ld">{p.active_questions ?? 0}</b> of {p.questions ?? 0} questions on
                </p>
                <p>{p.is_active ? "Active" : "Off"}</p>
              </div>
              {canManage && (
                <div className="flex items-center gap-3 text-xs font-semibold shrink-0">
                  <button onClick={() => setEditing(p)} className="text-primary">
                    Edit
                  </button>
                  <button onClick={() => setSwitching(p)} className={p.is_active ? "text-error" : "text-success"}>
                    {p.is_active ? "Switch off" : "Switch on"}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-darklink py-2">No packs yet.</p>
      )}

      <PackModal
        open={editing !== null}
        pack={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
        onDone={() => router.refresh()}
      />
      <ReasonModal
        open={!!switching}
        title={switching?.is_active ? "Switch this pack off?" : "Switch this pack on?"}
        subject={switching?.name}
        text={switching?.is_active ? "Hosts won't see it; games already running keep their questions." : "Hosts can pick it again."}
        confirmLabel={switching?.is_active ? "Switch off" : "Switch on"}
        color={switching?.is_active ? "warning" : "success"}
        maxLength={200}
        onClose={() => setSwitching(null)}
        onConfirm={async (reason) => {
          if (!switching) return;
          const res = await updateQuestionPack(switching.id, { is_active: !switching.is_active, reason });
          if (!res?.status) {
            toast.error(res?.message || "Couldn't change the pack");
            return false;
          }
          toast.success(switching.is_active ? "Pack switched off" : "Pack switched on");
          router.refresh();
        }}
      />
      <ReorderModal
        open={ordering}
        title="Order the packs"
        hint="Hosts see the packs in this order."
        items={items}
        onClose={() => setOrdering(false)}
        onSave={async (ids) => {
          setOrder(ids);
          return true;
        }}
      />
      <ReasonModal
        open={!!order}
        title="Save the new order?"
        confirmLabel="Save order"
        color="primary"
        icon="solar:sort-vertical-linear"
        maxLength={200}
        onClose={() => setOrder(null)}
        onConfirm={async (reason) => {
          if (!order) return;
          const res = await reorderQuestionPacks(order, reason);
          if (!res?.status) {
            toast.error(res?.message || "Couldn't save the order");
            return false;
          }
          toast.success("Order saved");
          router.refresh();
        }}
      />
    </CardBox>
  );
};

export default QuestionPacksView;
