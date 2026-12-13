import { Suspense } from "react";
import { getSponsorAsks, getSponsorOffers, getSponsorPairs } from "@/app/api/live-play";
import { PageHeader } from "../livePlayUi";
import { AsksTable, OffersTable, PairsTable, SponsorTabs, SponsorTab } from "./SponsorsView";

type Params = { [key: string]: string | string[] | undefined };
const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

const Wrapper = async ({ tab, params }: { tab: SponsorTab; params: Params }) => {
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 20;
  const filters = { status: str(params.status), user: str(params.user), live: str(params.live), flagged: str(params.flagged) };
  if (tab === "pairs") {
    const res = await getSponsorPairs();
    return <PairsTable data={res?.status ? (res.data ?? null) : null} message={res?.message} />;
  }
  if (tab === "asks") {
    const res = await getSponsorAsks(filters, page, limit);
    return <AsksTable data={res?.status ? (res.data ?? null) : null} message={res?.message} page={page} limit={limit} />;
  }
  const res = await getSponsorOffers(filters, page, limit);
  return <OffersTable data={res?.status ? (res.data ?? null) : null} message={res?.message} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  const tab: SponsorTab = params.tab === "asks" || params.tab === "pairs" ? params.tab : "offers";
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Sponsors"
        subtitle="Sponsor offers and asks on lives: what was used, given, the host's 10% and what came back. The same sponsor and host seen often are flagged."
      />
      <SponsorTabs tab={tab} />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper tab={tab} params={params} />
      </Suspense>
    </div>
  );
};

export default Page;
