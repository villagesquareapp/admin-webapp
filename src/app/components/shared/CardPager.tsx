"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/app/components/shared/Button";

// Previous / Next under a list inside a card, for pages that hold more than
// one list (ReusableTable keeps its page in the URL, one list per page).
export const CardPager = ({
  page,
  last,
  busy,
  onPage,
}: {
  page: number;
  last: number;
  busy: boolean;
  onPage: (p: number) => void;
}) =>
  last > 1 ? (
    <div className="flex items-center justify-end gap-2 mt-3 text-sm">
      <Button size="xs" color="light" disabled={page <= 1 || busy} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <span className="tabular-nums">
        {page} / {last}
      </span>
      <Button size="xs" color="light" disabled={page >= last || busy} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </div>
  ) : null;

// One page of a server-paged list, kept in the component. A new fetcher
// (other filters) loads again from the current page.
export function usePagedList<T, P extends IPaginatedResponse<T> = IPaginatedResponse<T>>(
  fetcher: (page: number) => Promise<{ status: boolean; message?: string; data?: P } | null>
) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<P | null>(null);
  const [busy, setBusy] = useState(true);
  const load = useCallback(async () => {
    setBusy(true);
    const res = await fetcher(page);
    if (res?.status && res.data) setData(res.data);
    else toast.error(res?.message || "Couldn't load the list");
    setBusy(false);
  }, [fetcher, page]);
  useEffect(() => {
    load();
  }, [load]);
  return { page, setPage, data, busy, reload: load };
}
