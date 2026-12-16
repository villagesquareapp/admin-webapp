"use server";

import { apiPost } from "@/lib/api";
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

const read = async <T>(route: string) => baseApiCall<T>("GET", route, { cache: "no-store" }, await getToken());
const post = async <T>(route: string, body: unknown = {}) => apiPost<T>(route, body, await getToken());
const id = encodeURIComponent;

export const getPurseSummary = async () => read<IPurseSummary>(`purse/summary`);

export const getPurses = async (filters: Params) => read<IMarketPage<IPurseRow>>(`purse/purses${query(filters)}`);

export const getPurse = async (userId: string) => read<IPurseDetail>(`purse/purses/${id(userId)}`);

export const actOnPurse = async (
  userId: string,
  action: "pause" | "unpause" | "info-requests",
  reason?: string,
  about?: { topup_id?: string },
) => post<IPurseDetail>(`purse/purses/${id(userId)}/${action}`, { ...(reason ? { reason } : {}), ...(about ?? {}) });

export const getPurseChecks = async (filters: Params) => read<IPurseChecksPage>(`purse/checks${query(filters)}`);

export const closePurseCheck = async (checkId: string) => post(`purse/checks/${id(checkId)}/close`);

export const getPurseVerifications = async (filters: Params) =>
  read<IPurseVerificationsPage>(`purse/verifications${query(filters)}`);

export const getPurseVerificationFiles = async (verificationId: string) =>
  read<{ files: { key: string; label: string; url: string | null }[]; expires_in: number }>(
    `purse/verifications/${id(verificationId)}/files`
  );

export const decidePurseVerification = async (verificationId: string, decision: "passed" | "failed", failure?: string) =>
  post(`purse/verifications/${id(verificationId)}/decision`, { decision, ...(failure ? { failure } : {}) });

export const getPurseHolds = async (filters: Params) => read<IPurseHoldsPage>(`purse/holds${query(filters)}`);

export const checkPurseHold = async (holdId: string, reason: string) => post(`purse/holds/${id(holdId)}/check`, { reason });

export const clearPurseHold = async (holdId: string) => post(`purse/holds/${id(holdId)}/clear`);

export const getPurseDisputes = async (filters: Params) => read<IPurseDisputesPage>(`purse/disputes${query(filters)}`);

export const getPurseDispute = async (disputeId: string) => read<IPurseDispute>(`purse/disputes/${id(disputeId)}`);

export const getPurseDisputeFiles = async (disputeId: string) =>
  read<{ files: { key: string; side: string; label: string; url: string | null }[]; expires_in: number }>(
    `purse/disputes/${id(disputeId)}/files`
  );

export const decidePurseDispute = async (disputeId: string, outcome: "refund" | "seller", reason: string) =>
  post<IPurseDispute>(`purse/disputes/${id(disputeId)}/decision`, { outcome, reason });

export const getPurseWithdrawals = async (filters: Params) =>
  read<IPurseWithdrawalsPage>(`purse/withdrawals${query(filters)}`);

export const getPurseTopups = async (filters: Params) => read<IPurseTopupsPage>(`purse/topups${query(filters)}`);

export const markPurseSentBack = async (topupId: string) => post(`purse/topups/${id(topupId)}/sent-back`);
