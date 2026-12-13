"use client";

import { words } from "../marketV2Ui";

export const OUTCOME: Record<string, string> = {
  sold: "Sold",
  won: "Won, waiting for payment",
  bought_now: "Bought now",
  no_bids: "No bids",
  reserve_not_met: "Reserve not met",
  unpaid: "Winner didn't pay",
  second_chance: "Offered to the next bidder",
  cancelled: "Cancelled",
};

export const outcomeText = (o?: string | null) => (o ? OUTCOME[o] ?? words(o) : "—");
