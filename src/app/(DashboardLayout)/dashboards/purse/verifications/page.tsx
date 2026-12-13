import { Suspense } from "react";
import { getPurseVerifications } from "@/app/api/purse";
import { LoadError, PageHeader, PURSE_NAV, SubNav } from "../../markets/marketV2Ui";
import VerificationsTable from "./VerificationsTable";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const res = await getPurseVerifications({ status: str(params.status), kind: str(params.kind), user: str(params.user), page, limit });
  if (!res?.status || !res.data) return <LoadError message={res?.message} />;
  return <VerificationsTable data={res.data} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Purse checks"
        subtitle="Identity checks waiting for staff (no automatic answer, or the automatic one failed), oldest first. Pass, or fail with a reason the app explains."
        back="/dashboards/purse"
      />
      <SubNav items={PURSE_NAV} active="/dashboards/purse/verifications" />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
