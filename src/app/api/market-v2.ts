"use server";

import { apiPost, apiPut } from "@/lib/api";
import { baseApiCall } from "@/lib/api/base";
import { getToken } from "@/lib/getToken";

type Params = Record<string, string | number | undefined | null>;

const query = (params: Params) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : "";
};

// Reads keep the API's message, unlike apiGet.
const read = async <T>(route: string) => baseApiCall<T>("GET", route, { cache: "no-store" }, await getToken());
const post = async <T>(route: string, body: unknown = {}) => apiPost<T>(route, body, await getToken());
const id = encodeURIComponent;

// ---- listing review ----
export const getReviewQueue = async (filters: Params) =>
  read<IMarketListingQueue>(`marketsquare/listings${query(filters)}`);

export const getMarketListing = async (listingId: string) => read<IMarketListingDetail>(`marketsquare/listings/${id(listingId)}`);

export const decideListing = async (
  listingId: string,
  body: { decision: MarketListingDecision; reason?: string; strike?: boolean }
) => post<{ id: string; status: string }>(`marketsquare/listings/${id(listingId)}/decision`, body);

// ---- appeals and strikes ----
export const getMarketAppeals = async (filters: Params) => read<IMarketAppealsPage>(`marketsquare/appeals${query(filters)}`);

export const decideMarketAppeal = async (appealId: string, decision: "uphold" | "overturn", note?: string) =>
  post<{ id: string; status: string }>(`marketsquare/appeals/${id(appealId)}/decision`, {
    decision,
    ...(note ? { note } : {}),
  });

export const getMarketStrikes = async (filters: Params) => read<IMarketStrikesPage>(`marketsquare/strikes${query(filters)}`);

export const getUserStrikes = async (userId: string) => read<IMarketUserStrikes>(`marketsquare/strikes/${id(userId)}`);

// ---- review reports ----
export const getReviewReports = async (filters: Params) =>
  read<IMarketReviewReportsPage>(`marketsquare/review-reports${query(filters)}`);

export const hideReportedReview = async (reportId: string, reason: string) =>
  post(`marketsquare/review-reports/${id(reportId)}/hide`, { reason });

export const keepReportedReview = async (reportId: string, reason?: string) =>
  post(`marketsquare/review-reports/${id(reportId)}/dismiss`, reason ? { reason } : {});

// ---- settings ----
export const getMarketSettings = async () => read<IMarketSettings>(`marketsquare/settings`);

export const saveMarketSettingsGroup = async (group: string, values: Record<string, unknown>) =>
  apiPut<IMarketSettingsGroup>(`marketsquare/settings/${id(group)}`, { values }, (await getToken()) as string);

// ---- flash deals, promotions, auctions ----
export const getFlashDeals = async (filters: Params) => read<IMarketFlashDealsPage>(`marketsquare/flash-deals${query(filters)}`);

export const getFlashDeal = async (dealId: string) => read<IMarketFlashDeal>(`marketsquare/flash-deals/${id(dealId)}`);

export const cancelFlashDeal = async (dealId: string, reason: string) =>
  post<IMarketFlashDeal>(`marketsquare/flash-deals/${id(dealId)}/cancel`, { reason });

export const getPromotions = async (filters: Params) => read<IMarketPromotionsPage>(`marketsquare/promotions${query(filters)}`);

export const getPromotion = async (promotionId: string) => read<IMarketPromotion>(`marketsquare/promotions/${id(promotionId)}`);

export const stopPromotion = async (promotionId: string, reason: string) =>
  post<IMarketPromotion>(`marketsquare/promotions/${id(promotionId)}/stop`, { reason });

export const getAuctions = async (filters: Params) => read<IMarketAuctionsPage>(`marketsquare/auctions${query(filters)}`);

export const getAuction = async (auctionId: string) => read<IMarketAuctionDetail>(`marketsquare/auctions/${id(auctionId)}`);

export const actOnAuction = async (auctionId: string, action: "pause" | "resume" | "cancel", reason?: string) =>
  post<IMarketAuctionDetail>(`marketsquare/auctions/${id(auctionId)}/${action}`, reason ? { reason } : {});

export const cancelAuctionBid = async (bidId: string, reason: string) =>
  post<IMarketAuctionDetail>(`marketsquare/auctions/bids/${id(bidId)}/cancel`, { reason });
