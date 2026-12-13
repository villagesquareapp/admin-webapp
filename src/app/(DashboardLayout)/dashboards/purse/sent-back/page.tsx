import { Suspense } from "react";
import { getPurseTopups } from "@/app/api/purse";
import { LoadError, PageHeader, PURSE_NAV, SubNav } from "../../markets/marketV2Ui";
import SentBackTable from "./SentBackTable";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const res = await getPurseTopups({ status: str(params.status), user: str(params.user), page, limit });
  if (!res?.status || !res.data) return <LoadError message={res?.message} />;
  return <SentBackTable data={res.data} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Money sent back"
        subtitle="Transfers in from an account in someone else's name go back to the payer through the payment partner. Mark each one once the partner has sent it."
        back="/dashboards/purse"
      />
      <SubNav items={PURSE_NAV} active="/dashboards/purse/sent-back" />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
