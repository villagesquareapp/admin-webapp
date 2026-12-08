// The live page's tabs, in order; the first is the default.
export const LIVE_TABS = ["overview", "people", "gifts", "play"] as const;
export type LiveTab = (typeof LIVE_TABS)[number];
