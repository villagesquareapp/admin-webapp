"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ToggleSwitch } from "flowbite-react";
import { createColumnHelper } from "@/utils/table";
import { Icon } from "@iconify/react";
import { Button } from "@/app/components/shared/Button";
import { FaPlus } from "react-icons/fa";
import { toast } from "sonner";
import ReusableTable from "@/app/components/shared/ReusableTable";
import { formatDate } from "@/utils/dateUtils";
import type { CategoryScope } from "@/utils/categoryScope";
import { CategoryFormModal } from "./ManageCategoriesModal";
import {
  addLivestreamCategory,
  updateLivestreamCategory,
  deleteLivestreamCategory,
  reorderLivestreamCategories,
  setLivestreamCategoryActive,
} from "@/app/api/livestream";
import { usePermissions } from "@/utils/permissions";

const LivestreamCategoryTable = ({ categories, scope }: { categories: ILivestreamCategory[]; scope: CategoryScope }) => {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [editCat, setEditCat] = useState<ILivestreamCategory | null>(null);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState(categories);
  const [moving, setMoving] = useState(false);
  const { can } = usePermissions();
  const canManage = can("catalog.manage");

  useEffect(() => setRows(categories), [categories]);

  const afterWrite = () => router.refresh();

  // Order is saved for this list (General or one Trybe type) as shown.
  const move = async (index: number, by: -1 | 1) => {
    const next = [...rows];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    setRows(next);
    setMoving(true);
    try {
      const res = await reorderLivestreamCategories(next.map((c) => c.id));
      if (res?.status) afterWrite();
      else {
        toast.error(res?.message || "The order wasn't saved");
        setRows(rows);
      }
    } finally {
      setMoving(false);
    }
  };

  const toggle = async (cat: ILivestreamCategory, on: boolean) => {
    setRows((r) => r.map((c) => (c.id === cat.id ? { ...c, is_active: on } : c)));
    const res = await setLivestreamCategoryActive(cat.id, on);
    if (res?.status) {
      toast.success(on ? `${cat.name} is on` : `${cat.name} is off for new lives`);
      afterWrite();
    } else {
      toast.error(res?.message || "Not changed");
      setRows((r) => r.map((c) => (c.id === cat.id ? { ...c, is_active: cat.is_active } : c)));
    }
  };

  const handleAdd = async (data: { name: string; description: string; icon: string }) => {
    setLoading(true);
    try {
      const res = await addLivestreamCategory(data.name, data.description, data.icon, scope.trybeTypeId ?? undefined);
      if (res?.status) { toast.success("Category added"); setAddOpen(false); afterWrite(); }
      else toast.error(res?.message || "Failed to add category");
    } finally { setLoading(false); }
  };

  const handleEdit = async (data: { name: string; description: string; icon: string }) => {
    if (!editCat) return;
    setLoading(true);
    try {
      const res = await updateLivestreamCategory(editCat.id, { name: data.name, description: data.description, icon: data.icon || undefined });
      if (res?.status) { toast.success("Category updated"); setEditCat(null); afterWrite(); }
      else toast.error(res?.message || "Failed to update category");
    } finally { setLoading(false); }
  };

  const handleDelete = async (cat: ILivestreamCategory) => {
    if (!window.confirm(`Delete "${cat.name}"? This can't be undone.`)) return;
    const res = await deleteLivestreamCategory(cat.id);
    if (res?.status) { toast.success("Category deleted"); afterWrite(); }
    else toast.error(res?.message || "Failed to delete");
  };

  const col = createColumnHelper<ILivestreamCategory>();
  const columns = [
    col.display({
      id: "order",
      header: () => <span>Order</span>,
      cell: (info) => {
        const i = info.row.index;
        return (
          <div className="flex items-center gap-0.5">
            <span className="text-xs text-darklink tabular-nums w-5">{i + 1}</span>
            <button
              onClick={() => move(i, -1)}
              disabled={!canManage || moving || i === 0}
              className="p-1 rounded hover:bg-lightprimary hover:text-primary text-darklink disabled:opacity-30 disabled:pointer-events-none"
              title="Move up"
            >
              <Icon icon="solar:alt-arrow-up-linear" height={16} />
            </button>
            <button
              onClick={() => move(i, 1)}
              disabled={!canManage || moving || i === rows.length - 1}
              className="p-1 rounded hover:bg-lightprimary hover:text-primary text-darklink disabled:opacity-30 disabled:pointer-events-none"
              title="Move down"
            >
              <Icon icon="solar:alt-arrow-down-linear" height={16} />
            </button>
          </div>
        );
      },
    }),
    col.accessor("name", {
      header: () => <span>Category</span>,
      cell: (info) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-lightprimary grid place-items-center shrink-0">
            <Icon icon={info.row.original.icon_id || "solar:gallery-broken"} width={20} className="text-primary" />
          </div>
          <span className="font-medium">{info.getValue()}</span>
        </div>
      ),
    }),
    col.accessor("description", {
      header: () => <span>Description</span>,
      cell: (info) => <span className="text-sm text-darklink line-clamp-1 max-w-[280px]">{info.getValue() || "—"}</span>,
    }),
    col.accessor("is_active", {
      header: () => <span title="Off: not offered when going live. Lives already in it keep it.">On</span>,
      cell: (info) => (
        <ToggleSwitch
          checked={info.getValue() !== false}
          disabled={!canManage}
          onChange={(on) => toggle(info.row.original, on)}
          label=""
        />
      ),
    }),
    col.accessor("streams_count", {
      header: () => <span>Streams</span>,
      cell: (info) => <span className="text-sm font-semibold tabular-nums">{info.getValue() ?? 0}</span>,
    }),
    col.accessor("created_at", {
      header: () => <span>Created</span>,
      cell: (info) => <span className="text-sm text-darklink">{info.getValue() ? formatDate(info.getValue()!) : "—"}</span>,
    }),
    col.display({
      id: "actions",
      header: () => <span>Actions</span>,
      cell: (info) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => setEditCat(info.row.original)} className="qa-btn p-2 rounded-lg hover:bg-lightprimary hover:text-primary text-darklink" title="Edit">
            <Icon icon="solar:pen-new-square-linear" height={17} />
          </button>
          <button onClick={() => handleDelete(info.row.original)} className="p-2 rounded-lg hover:bg-lighterror hover:text-error text-darklink" title="Delete">
            <Icon icon="solar:trash-bin-trash-linear" height={17} />
          </button>
        </div>
      ),
    }),
  ];

  return (
    <div className="col-span-12">
      <ReusableTable
        tableData={Array.isArray(rows) ? rows : []}
        columns={columns}
        totalPages={1}
        currentPage={1}
        pageSize={rows.length || 1}
        dense
        tableTitle={`Livestream Categories · ${scope.label}`}
        backTo="/dashboards/livestreams"
        extraButtons={
          <Button onClick={() => setAddOpen(true)}>
            <FaPlus className="mr-2" /> Add category
          </Button>
        }
      />
      <p className="text-xs text-darklink mt-2 px-1">
        The app lists categories in this order. One that's off isn't offered when going live; lives already in it keep it.
      </p>

      <CategoryFormModal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        onSubmit={handleAdd}
        loading={loading}
        title={`Add Category · ${scope.label}`}
        submitText="Add"
      />
      <CategoryFormModal
        isOpen={!!editCat}
        onClose={() => setEditCat(null)}
        onSubmit={handleEdit}
        loading={loading}
        title="Edit Category"
        submitText="Save"
        defaultName={editCat?.name || ""}
        defaultDescription={editCat?.description || ""}
        defaultIcon={editCat?.icon_id || ""}
      />
    </div>
  );
};

export default LivestreamCategoryTable;
