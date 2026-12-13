import { Suspense } from "react";
import type { Metadata } from "next";
import { getLivestreamSettings } from "@/app/api/livestream";
import CardBox from "@/app/components/shared/CardBox";
import SuiteHeader from "../../business-suite/SuiteHeader";
import LivestreamSettingsForm from "./LivestreamSettingsForm";

export const metadata: Metadata = { title: "Livestream settings" };

const Wrapper = async () => {
  const res = await getLivestreamSettings();
  if (!res?.status || !res.data) {
    return (
      <CardBox>
        <div className="py-12 text-center text-darklink text-sm">{res?.message || "Livestream settings are unavailable right now."}</div>
      </CardBox>
    );
  }
  return <LivestreamSettingsForm data={res.data} />;
};

const Page = () => (
  <div className="flex flex-col gap-5">
    <SuiteHeader title="Livestream settings" subtitle="Limits, gifts, games and money for lives" back="/dashboards/livestreams" />
    <Suspense fallback={<div className="h-[600px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
      <Wrapper />
    </Suspense>
  </div>
);

export default Page;
