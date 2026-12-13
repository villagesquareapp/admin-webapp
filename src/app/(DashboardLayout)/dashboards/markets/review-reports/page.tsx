import { Suspense } from "react";
import { getReviewReports } from "@/app/api/market-v2";
import { LoadError, MARKET_V2_NAV, PageHeader, SubNav } from "../marketV2Ui";
import ReviewReportsTable from "./ReviewReportsTable";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const res = await getReviewReports({ status: str(params.status), page, limit });
  if (!res?.status || !res.data) return <LoadError message={res?.message} />;
  return <ReviewReportsTable data={res.data} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Reported reviews"
        subtitle="Reviews people reported. Hide the review, or keep it and close the report. Either way every open report on that review closes."
        back="/dashboards/markets"
      />
      <SubNav items={MARKET_V2_NAV} active="/dashboards/markets/review-reports" />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
