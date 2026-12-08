import { Suspense } from "react";
import { getReceiptsByPerson } from "@/app/api/live-play";
import { PageHeader } from "../livePlayUi";
import ReceiptsByPerson from "./ReceiptsByPerson";

type Params = { [key: string]: string | string[] | undefined };

const Wrapper = async ({ user, page, limit }: { user?: string; page: number; limit: number }) => {
  if (!user) return <ReceiptsByPerson data={null} page={page} limit={limit} />;
  const res = await getReceiptsByPerson(user, page, limit);
  return <ReceiptsByPerson data={res?.status ? (res.data ?? null) : null} message={res?.message} page={page} limit={limit} />;
};

const Page = async (props: { searchParams: Promise<Params> }) => {
  const params = await props.searchParams;
  const user = typeof params.user === "string" && params.user.trim() ? params.user.trim() : undefined;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Live receipts"
        subtitle="Every game and Fair share a person answered or won, each with its receipt: what they answered, when, and what they were paid."
      />
      <Suspense fallback={<div className="h-[420px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
        <Wrapper user={user} page={Number(params.page) || 1} limit={Number(params.limit) || 20} />
      </Suspense>
    </div>
  );
};

export default Page;
