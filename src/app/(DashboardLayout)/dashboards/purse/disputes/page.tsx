import { Suspense } from "react";
import { getPurseDisputes } from "@/app/api/purse";
import { LoadError, PageHeader, PURSE_NAV, SubNav } from "../../markets/marketV2Ui";
import DisputesTable from "./DisputesTable";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const res = await getPurseDisputes({ state: str(params.state), user: str(params.user), page, limit });
  if (!res?.status || !res.data) return <LoadError message={res?.message} />;
  return <DisputesTable data={res.data} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Problems"
        subtitle="Problems buyers reported on money on hold. Read both sides and their photos, then refund the buyer or pay the seller with a written reason."
        back="/dashboards/purse"
      />
      <SubNav items={PURSE_NAV} active="/dashboards/purse/disputes" />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
