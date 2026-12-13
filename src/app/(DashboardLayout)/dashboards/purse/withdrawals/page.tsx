import { Suspense } from "react";
import { getPurseWithdrawals } from "@/app/api/purse";
import { LoadError, PageHeader, PURSE_NAV, SubNav } from "../../markets/marketV2Ui";
import WithdrawalsTable from "./WithdrawalsTable";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const res = await getPurseWithdrawals({ status: str(params.status), user: str(params.user), page, limit });
  if (!res?.status || !res.data) return <LoadError message={res?.message} />;
  return <WithdrawalsTable data={res.data} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Purse withdrawals"
        subtitle="Money people sent from their Purse to a bank. Pending, sending and failed ones come first; a failed withdrawal goes back to the Purse."
        back="/dashboards/purse"
      />
      <SubNav items={PURSE_NAV} active="/dashboards/purse/withdrawals" />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
