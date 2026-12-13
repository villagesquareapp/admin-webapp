import { Suspense } from "react";
import { getAuctions } from "@/app/api/market-v2";
import { LoadError, MARKET_V2_NAV, PageHeader, SubNav } from "../marketV2Ui";
import AuctionsTable from "./AuctionsTable";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const res = await getAuctions({ state: str(params.state), user: str(params.user), page, limit });
  if (!res?.status || !res.data) return <LoadError message={res?.message} />;
  return <AuctionsTable data={res.data} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Auctions"
        subtitle="Live auctions, those ending soon, and ended ones with how they turned out. Open one for the bid feed with real names."
        back="/dashboards/markets"
      />
      <SubNav items={MARKET_V2_NAV} active="/dashboards/markets/auctions" />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
