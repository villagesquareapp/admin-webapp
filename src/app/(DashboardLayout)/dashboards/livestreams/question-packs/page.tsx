import { Suspense } from "react";
import { getQuestionPacks } from "@/app/api/live-play";
import { PageHeader } from "../../live-money/livePlayUi";
import QuestionPacksView from "./QuestionPacksView";

const Wrapper = async () => {
  const res = await getQuestionPacks();
  return <QuestionPacksView packs={res?.status ? (res.data ?? null) : null} message={res?.message} />;
};

const Page = () => (
  <div className="flex flex-col gap-4">
    <PageHeader
      title="Question packs"
      subtitle="Trivia, Hot seat and Àlọ́ riddle packs hosts pick from in a live. Only active packs with active questions show in the app."
    />
    <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
      <Wrapper />
    </Suspense>
  </div>
);

export default Page;
