import { Suspense } from "react";
import { getGamePayouts } from "@/app/api/live-play";
import { PageHeader } from "../livePlayUi";
import PayoutsTable from "./PayoutsTable";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const filters = { user: str(params.user), live: str(params.live), status: str(params.status), reversed: str(params.reversed) };
  const res = await getGamePayouts(filters, page, limit);
  return (
    <PayoutsTable
      data={res?.status ? (res.data ?? null) : null}
      message={res?.message}
      page={page}
      limit={limit}
      filtered={Object.values(filters).some(Boolean)}
    />
  );
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Game payouts"
        subtitle="Prizes from live games and Fair share. Payouts are final for users; staff can reverse one, once, taking back only what is still in the wallet."
      />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
