import { Suspense } from "react";
import { getGiveawayHolds } from "@/app/api/live-play";
import { PageHeader } from "../livePlayUi";
import HoldsTable from "./HoldsTable";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const res = await getGiveawayHolds({ state: str(params.state), user: str(params.user), live: str(params.live) }, page, limit);
  return <HoldsTable data={res?.status ? (res.data ?? null) : null} message={res?.message} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Giveaway holds"
        subtitle="Coins set aside for live games and Fair share. A hold still open after its live ended is stuck: return it here."
      />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
