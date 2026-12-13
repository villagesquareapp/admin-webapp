import { getPurse } from "@/app/api/purse";
import { LoadError, PageHeader } from "../../markets/marketV2Ui";
import PurseDetail from "./PurseDetail";

const Page = async (props: { params: Promise<{ user_id: string }> }) => {
  const { user_id } = await props.params;
  const res = await getPurse(user_id);
  if (!res?.status || !res.data) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Purse" subtitle="Marketsquare Purse" back="/dashboards/purse" />
        <LoadError message={res?.message} />
      </div>
    );
  }
  return <PurseDetail purse={res.data} />;
};

export default Page;
