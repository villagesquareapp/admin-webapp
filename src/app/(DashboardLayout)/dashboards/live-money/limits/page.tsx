import { Suspense } from "react";
import { getDailyLimits, getLimitOverrides } from "@/app/api/live-play";
import { PageHeader } from "../livePlayUi";
import { DailyLimitsTable, LimitTabs, OverridesTable } from "./DailyLimits";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  if (params.tab === "overrides") {
    const res = await getLimitOverrides(str(params.user), page, limit);
    return <OverridesTable data={res?.status ? (res.data ?? null) : null} message={res?.message} page={page} limit={limit} />;
  }
  const res = await getDailyLimits({ user: str(params.user), at_limit: str(params.at_limit), day: str(params.day) }, page, limit);
  return <DailyLimitsTable data={res?.status ? (res.data ?? null) : null} message={res?.message} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Daily limits"
        subtitle="Coins each person gave away and won in live games and Fair share today (midnight is Lagos time), and accounts with their own limit."
      />
      <LimitTabs tab={params.tab === "overrides" ? "overrides" : "today"} />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
