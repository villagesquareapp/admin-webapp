import { Suspense } from "react";
import { getFlashDeals } from "@/app/api/market-v2";
import { LoadError, MARKET_V2_NAV, PageHeader, SubNav } from "../marketV2Ui";
import FlashDealsTable from "./FlashDealsTable";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const res = await getFlashDeals({ state: str(params.state), window: str(params.window), page, limit });
  if (!res?.status || !res.data) return <LoadError message={res?.message} />;
  return <FlashDealsTable data={res.data} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Flash deals"
        subtitle="Deals in Market Hour and Market Day windows, with who claimed them. Cancelling takes a deal out of its window; claims already held finish as usual."
        back="/dashboards/markets"
      />
      <SubNav items={MARKET_V2_NAV} active="/dashboards/markets/flash-deals" />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
