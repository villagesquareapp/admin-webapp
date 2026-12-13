import { getAuction } from "@/app/api/market-v2";
import { LoadError, PageHeader } from "../../marketV2Ui";
import AuctionDetail from "./AuctionDetail";

const Page = async (props: { params: Promise<{ auction_id: string }> }) => {
  const { auction_id } = await props.params;
  const res = await getAuction(auction_id);
  if (!res?.status || !res.data) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Auction" subtitle="Marketsquare auction" back="/dashboards/markets/auctions" />
        <LoadError message={res?.message} />
      </div>
    );
  }
  return <AuctionDetail auction={res.data} />;
};

export default Page;
