import { Suspense } from "react";
import { getLivestreamDetail } from "@/app/api/livestream";
import LivestreamDetailContent from "./LivestreamDetailContent";
import { LIVE_TABS, LiveTab } from "./liveTabs";

const Wrapper = async ({ id, tab }: { id: string; tab: LiveTab }) => {
  const res = await getLivestreamDetail(id);
  return <LivestreamDetailContent detail={res?.data?.stream_details ?? null} streamId={id} tab={tab} />;
};

const Page = async (props: {
  params: Promise<{ stream_id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) => {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const tab = LIVE_TABS.includes(searchParams.tab as LiveTab) ? (searchParams.tab as LiveTab) : LIVE_TABS[0];
  return (
    <Suspense
      key={params.stream_id}
      fallback={<div className="h-[600px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}
    >
      <Wrapper id={params.stream_id} tab={tab} />
    </Suspense>
  );
};

export default Page;
