import { getPurseDispute } from "@/app/api/purse";
import { LoadError, PageHeader } from "../../../markets/marketV2Ui";
import DisputeDetail from "./DisputeDetail";

const Page = async (props: { params: Promise<{ dispute_id: string }> }) => {
  const { dispute_id } = await props.params;
  const res = await getPurseDispute(dispute_id);
  if (!res?.status || !res.data) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Problem" subtitle="Purse problem" back="/dashboards/purse/disputes" />
        <LoadError message={res?.message} />
      </div>
    );
  }
  return <DisputeDetail dispute={res.data} />;
};

export default Page;
