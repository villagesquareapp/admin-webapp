import { Suspense } from "react";
import { getQuestionPack } from "@/app/api/live-play";
import PackQuestionsView from "./PackQuestionsView";

const Wrapper = async ({ id }: { id: string }) => {
  const res = await getQuestionPack(id);
  return <PackQuestionsView pack={res?.status ? (res.data ?? null) : null} message={res?.message} />;
};

const Page = async (props: { params: Promise<{ pack_id: string }> }) => {
  const { pack_id } = await props.params;
  return (
    <Suspense key={pack_id} fallback={<div className="h-[600px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
      <Wrapper id={pack_id} />
    </Suspense>
  );
};

export default Page;
