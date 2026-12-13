import { Suspense } from "react";
import { getPurseChecks, getPurseHolds } from "@/app/api/purse";
import { LoadError, PageHeader, PURSE_NAV, SubNav } from "../../markets/marketV2Ui";
import HoldsView from "./HoldsView";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ params }: { params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const [holds, checks] = await Promise.all([
    getPurseHolds({ state: str(params.state), kind: str(params.kind), user: str(params.user), page, limit }),
    getPurseChecks({ state: "open", page: 1, limit: 50 }),
  ]);
  if (!holds?.status || !holds.data) return <LoadError message={holds?.message} />;
  return <HoldsView holds={holds.data} checks={checks?.status ? (checks.data ?? null) : null} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Holds and payment checks"
        subtitle="Money paid into hold on deals and bid deposits. Put a payment on check to stop the handover code until it clears; open checks are listed below."
        back="/dashboards/purse"
      />
      <SubNav items={PURSE_NAV} active="/dashboards/purse/holds" />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
