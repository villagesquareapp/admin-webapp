import { Suspense } from "react";
import { getReviewQueue } from "@/app/api/market-v2";
import { LoadError, MARKET_V2_NAV, PageHeader, SubNav } from "../marketV2Ui";
import ReviewQueueTable from "./ReviewQueueTable";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const res = await getReviewQueue({ queue: str(params.queue), search: str(params.search), user: str(params.user), page, limit });
  if (!res?.status || !res.data) return <LoadError message={res?.message} />;
  return <ReviewQueueTable data={res.data} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Listing review"
        subtitle="New listings waiting for staff and price checks, newest first. Approve, reject or remove with a reason the seller sees."
        back="/dashboards/markets"
      />
      <SubNav items={MARKET_V2_NAV} active="/dashboards/markets/review" />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
