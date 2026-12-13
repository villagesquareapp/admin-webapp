import { getMarketListing } from "@/app/api/market-v2";
import { LoadError, PageHeader } from "../../marketV2Ui";
import ListingReviewDetail from "./ListingReviewDetail";

const Page = async (props: { params: Promise<{ listing_id: string }> }) => {
  const { listing_id } = await props.params;
  const res = await getMarketListing(listing_id);
  if (!res?.status || !res.data) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Listing" subtitle="Marketsquare listing review" back="/dashboards/markets/review" />
        <LoadError message={res?.message} />
      </div>
    );
  }
  return <ListingReviewDetail listing={res.data} />;
};

export default Page;
