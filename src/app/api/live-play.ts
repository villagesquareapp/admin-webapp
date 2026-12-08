"use server";

import { apiPatch, apiPost, apiPut } from "@/lib/api";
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

// Reads keep the API's message (e.g. "No user found"), unlike apiGet.
const read = async <T>(route: string) => baseApiCall<T>("GET", route, { cache: "no-store" }, await getToken());

// Games and Fair share on one live (the live page's tab).
export const getLiveGames = async (streamId: string) => read<ILivePlayForLive>(`live-play/lives/${encodeURIComponent(streamId)}`);

export const getLivePlayReceipt = async (kind: string, id: string) =>
  read<ILivePlayReceipt>(`live-play/receipts/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`);

export const getReceiptAnswers = async (kind: string, id: string, page = 1, limit = 50, questionId?: string) =>
  read<IPaginatedResponse<ILivePlayAnswer>>(
    `live-play/receipts/${encodeURIComponent(kind)}/${encodeURIComponent(id)}/answers${query({ page, limit, question_id: questionId })}`
  );

export const getReceiptWinners = async (kind: string, id: string, page = 1, limit = 50) =>
  read<IPaginatedResponse<ILivePlayAward>>(
    `live-play/receipts/${encodeURIComponent(kind)}/${encodeURIComponent(id)}/winners${query({ page, limit })}`
  );

export const getReceiptsByPerson = async (user: string, page = 1, limit = 20) =>
  read<ILivePlayPersonReceipts>(`live-play/receipts${query({ user, page, limit })}`);

export const getGiveawayHolds = async (filters: { state?: string; user?: string; live?: string }, page = 1, limit = 20) =>
  read<ILivePlayHoldsPage>(`live-play/money/holds${query({ ...filters, page, limit })}`);

// The main API returns what's left to the payer; the reason goes to the staff log.
export const returnGiveawayHold = async (id: string, reason: string) =>
  apiPost<{ id: string; returned_now: boolean }>(`live-play/money/holds/${encodeURIComponent(id)}/return`, { reason }, await getToken());

// Content staff: hide a Guess the price photo, or remove host-written text
// from one round (roundId) or from every round.
export const hideGameContent = async (gameId: string, field: "photo" | "text", reason: string, roundId?: string) =>
  apiPost<{ id: string; field: string; round_id: string | null; hidden: unknown }>(
    `live-play/games/${encodeURIComponent(gameId)}/hide`,
    { field, reason, ...(roundId ? { round_id: roundId } : {}) },
    await getToken()
  );

export const getGamePayouts = async (
  filters: { user?: string; live?: string; status?: string; reversed?: string },
  page = 1,
  limit = 20
) => read<ILivePlayPayoutsPage>(`live-play/money/payouts${query({ ...filters, page, limit })}`);

export const reverseGamePayout = async (awardId: string, reason: string) =>
  apiPost<{ award_id: string; currency: string; wanted: number; taken: number }>(
    `live-play/money/payouts/${encodeURIComponent(awardId)}/reverse`,
    { reason },
    await getToken()
  );

export const getDailyLimits = async (filters: { user?: string; at_limit?: string; day?: string }, page = 1, limit = 20) =>
  read<ILivePlayDayPage>(`live-play/limits${query({ ...filters, page, limit })}`);

export const getLimitOverrides = async (user?: string, page = 1, limit = 20) =>
  read<ILivePlayOverridesPage>(`live-play/limits/overrides${query({ user, page, limit })}`);

// null keeps the app setting for that side.
export const saveLimitOverride = async (
  userId: string,
  body: { give_per_day: number | null; receive_per_day: number | null; reason: string }
) => apiPut<ILivePlayOverride>(`live-play/limits/overrides/${encodeURIComponent(userId)}`, body, (await getToken()) as string);

export const removeLimitOverride = async (userId: string, reason: string) =>
  apiPost(`live-play/limits/overrides/${encodeURIComponent(userId)}/remove`, { reason }, await getToken());

export const getSponsorOffers = async (filters: { status?: string; user?: string; live?: string; flagged?: string }, page = 1, limit = 20) =>
  read<ILivePlaySponsorsPage<ILivePlayOffer>>(`live-play/sponsors${query({ kind: "offers", ...filters, page, limit })}`);

export const getSponsorAsks = async (filters: { status?: string; user?: string; live?: string; flagged?: string }, page = 1, limit = 20) =>
  read<ILivePlaySponsorsPage<ILivePlayAsk>>(`live-play/sponsors${query({ kind: "asks", ...filters, page, limit })}`);

export const getSponsorPairs = async () => read<ILivePlayPairs>(`live-play/sponsors/pairs`);

export const getQuestionPacks = async () => read<IQuestionPack[]>(`question-packs`);

export const getQuestionPack = async (id: string) => read<IQuestionPackDetail>(`question-packs/${encodeURIComponent(id)}`);

type PackFields = { name?: string; icon?: string | null; language?: string; games?: string[]; is_active?: boolean };

export const createQuestionPack = async (body: PackFields & { name: string; games: string[]; reason: string }) =>
  apiPost<IQuestionPack>(`question-packs`, body, await getToken());

export const updateQuestionPack = async (id: string, body: PackFields & { reason: string }) =>
  apiPatch<IQuestionPack>(`question-packs/${encodeURIComponent(id)}`, body, await getToken());

export const reorderQuestionPacks = async (ids: string[], reason: string) =>
  apiPut(`question-packs/order`, { ids, reason }, (await getToken()) as string);

type QuestionFields = { text: string; options: string[]; right_index: number; seconds: number; is_active?: boolean };

export const addPackQuestion = async (packId: string, body: QuestionFields & { reason: string }) =>
  apiPost<IPackQuestion>(`question-packs/${encodeURIComponent(packId)}/questions`, body, await getToken());

export const updatePackQuestion = async (packId: string, questionId: string, body: Partial<QuestionFields> & { reason: string }) =>
  apiPatch<IPackQuestion>(
    `question-packs/${encodeURIComponent(packId)}/questions/${encodeURIComponent(questionId)}`,
    body,
    await getToken()
  );

export const importPackQuestions = async (packId: string, csv: string, reason: string) =>
  apiPost<{ added: number; updated: number }>(`question-packs/${encodeURIComponent(packId)}/import`, { csv, reason }, await getToken());

export const exportPackQuestions = async (packId: string) =>
  read<{ filename: string; csv: string; count: number }>(`question-packs/${encodeURIComponent(packId)}/export`);
