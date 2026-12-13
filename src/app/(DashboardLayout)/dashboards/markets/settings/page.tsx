import { getMarketSettings } from "@/app/api/market-v2";
import { LoadError, MARKET_V2_NAV, PageHeader, SubNav } from "../marketV2Ui";
import MarketSettingsForm from "./MarketSettingsForm";

const Page = async () => {
  const res = await getMarketSettings();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Marketsquare settings"
        subtitle="Every Marketsquare number and switch. Saving a section takes effect in the apps within a minute and goes in the staff log."
        back="/dashboards/markets"
      />
      <SubNav items={MARKET_V2_NAV} active="/dashboards/markets/settings" />
      {res?.status && res.data ? <MarketSettingsForm settings={res.data} /> : <LoadError message={res?.message} />}
    </div>
  );
};

export default Page;
