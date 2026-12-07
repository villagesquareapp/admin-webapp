import { Suspense } from "react";
import { getLivestreams, getLivestreamCategories } from "@/app/api/livestream";
import LivestreamTable from "../LivestreamTable";
import PostSearch from "../../posts/PostSearch";

const statusFilter = {
  label: "Status",
  key: "status",
  defaultValue: "",
  options: [
    { value: "", label: "All statuses" },
    { value: "live", label: "Live" },
    { value: "scheduled", label: "Scheduled" },
    { value: "ended", label: "Ended" },
    { value: "saved", label: "Saved" },
  ],
};

const scopeFilter = {
  label: "Type",
  key: "scope",
  defaultValue: "",
  options: [
    { value: "", label: "All lives" },
    { value: "general", label: "General" },
    { value: "trybe", label: "Trybe" },
  ],
};

const Wrapper = async ({
  page,
  limit,
  status,
  category,
  scope,
  search,
}: {
  page: number;
  limit: number;
  status?: string;
  category?: string;
  scope?: string;
  search?: string;
}) => {
  const [res, cats] = await Promise.all([
    getLivestreams(page, limit, { status, category, scope, search }),
    getLivestreamCategories(),
  ]);

  const categoryFilter = {
    label: "Category",
    key: "category",
    defaultValue: "",
    options: [
      { value: "", label: "All categories" },
      ...(cats?.data || []).map((c) => ({ value: String(c.id), label: c.trybe_type ? `${c.name} · ${c.trybe_type.name}` : c.name })),
    ],
  };

  return (
    <LivestreamTable
      livestreams={res?.data?.data || []}
      totalPages={res?.data?.last_page || 1}
      currentPage={page}
      pageSize={limit}
      tableTitle="All Livestreams"
      backTo="/dashboards/livestreams"
      filterDropdowns={[statusFilter, scopeFilter, categoryFilter]}
      extraButtons={<PostSearch placeholder="Search streams or host..." />}
    />
  );
};

const Page = async (props: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) => {
  const searchParams = await props.searchParams;
  const page = Number(searchParams.page) || 1;
  const limit = Number(searchParams.limit) || 20;
  const status = searchParams.status as string | undefined;
  const category = searchParams.category as string | undefined;
  const scope = searchParams.scope as string | undefined;
  const search = searchParams.search as string | undefined;

  return (
    <Suspense
      fallback={<div className="h-[500px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}
    >
      <Wrapper page={page} limit={limit} status={status} category={category} scope={scope} search={search} />
    </Suspense>
  );
};

export default Page;
