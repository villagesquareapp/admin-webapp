import { getMarketSettings, getRulesPage } from "@/app/api/market-v2";
import { LoadError, MARKET_V2_NAV, PageHeader, SubNav } from "../../marketV2Ui";
import RulesPageEditor from "./RulesPageEditor";

const Page = async ({ params }: { params: Promise<{ key: string }> }) => {
  const { key } = await params;
  const [page, settings] = await Promise.all([
    getRulesPage(key),
    getMarketSettings(),
  ]);
  const numbers = Object.fromEntries(
    (settings?.data?.groups ?? []).map((g) => [g.key, g.values]),
  );
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={page?.data?.title ?? "Rules page"}
        subtitle="Write in plain text: “## ” starts a heading and “- ” a bullet. {{group.key}} puts in a number from Marketsquare settings, so the page stays right when a setting changes; add |time to a number of minutes to show it in words (“1 hour”)."
        back="/dashboards/markets/rules"
      />
      <SubNav items={MARKET_V2_NAV} active="/dashboards/markets/rules" />
      {page?.status && page.data ? (
        <RulesPageEditor page={page.data} numbers={numbers} />
      ) : (
        <LoadError message={page?.message} />
      )}
    </div>
  );
};

export default Page;
