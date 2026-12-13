import { Suspense } from "react";
import { getLivePlayReceipt } from "@/app/api/live-play";
import ReceiptContent from "./ReceiptContent";

const Wrapper = async ({ kind, id }: { kind: string; id: string }) => {
  const res = await getLivePlayReceipt(kind, id);
  return <ReceiptContent receipt={res?.status ? (res.data ?? null) : null} message={res?.message} />;
};

const Page = async (props: { params: Promise<{ kind: string; id: string }> }) => {
  const { kind, id } = await props.params;
  return (
    <Suspense key={id} fallback={<div className="h-[600px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
      <Wrapper kind={kind} id={id} />
    </Suspense>
  );
};

export default Page;
