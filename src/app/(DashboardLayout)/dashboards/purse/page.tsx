import { Suspense } from "react";
import { getPurses, getPurseSummary } from "@/app/api/purse";
import { LoadError, PageHeader, PURSE_NAV, SubNav } from "../markets/marketV2Ui";
import PursesTable from "./PursesTable";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const [summary, res] = await Promise.all([
    getPurseSummary(),
    getPurses({ status: str(params.status), level: str(params.level), user: str(params.user), page, limit }),
  ]);
  if (!res?.status || !res.data) return <LoadError message={res?.message} />;
  return <PursesTable data={res.data} summary={summary?.status ? (summary.data ?? null) : null} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Purse"
        subtitle="Marketsquare Purses (naira): status, level and balances. Open one to see its checks, money in and out, holds and problems."
      />
      <SubNav items={PURSE_NAV} active="/dashboards/purse" />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
