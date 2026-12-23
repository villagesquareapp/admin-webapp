import { Suspense } from "react";
import { getSettings } from "@/app/api/setting";
import { getPaymentChannels } from "@/app/api/wallet";
import type { Metadata } from "next";
import SettingsComp from "./SettingsComp";

export const metadata: Metadata = {
  title: "Settings",
};

const SettingsWrapper = async () => {
  const [settings, channels]: [ISettingsResponse | null, Awaited<ReturnType<typeof getPaymentChannels>>] =
    await Promise.all([getSettings(), getPaymentChannels()]);

  return (
    <SettingsComp
      settings={settings && Array.isArray(settings?.data) ? settings?.data : null}
      paymentChannels={channels?.data ?? null}
    />
  );
};

const Page = async () => {
  return (
    <Suspense fallback={<div className="h-[600px] w-full animate-pulse bg-gray-100 dark:bg-gray-800 rounded-3xl" />}>
      <SettingsWrapper />
    </Suspense>
  );
};

export default Page;
