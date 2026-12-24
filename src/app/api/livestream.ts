'use server'

import { apiGet, apiPost, apiPatch, apiDelete, apiPut } from '@/lib/api';
import { getToken } from '@/lib/getToken';
import { revalidateCurrentPath } from '@/lib/revalidate';


export const getLivestreamStats = async () => {
    const token = await getToken()
    return await apiGet<ILivestreamStats>(
        `livestream/stats`,
        token
    );
};

export const getLivestreamOverview = async () => {
    const token = await getToken();
    return await apiGet<ILivestreamOverview>(`livestream/overview`, token);
};

export const getLivestreams = async (
    page: number = 1,
    limit: number = 10,
    filters: { status?: string; search?: string; category?: string; scope?: string; override?: string } = {}
) => {
    const token = await getToken();
    const q = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filters.status) q.append('status', filters.status);
    if (filters.search) q.append('search', filters.search);
    if (filters.category) q.append('category', filters.category);
    if (filters.scope) q.append('scope', filters.scope);
    if (filters.override) q.append('override', filters.override);
    return await apiGet<ILivestreamResponse>(`livestream?${q}`, token);
};

export const getLivestreamDetail = async (streamId: string) => {
    const token = await getToken();
    return await apiGet<ILivestreamDetail>(`livestream/${streamId}`, token);
};

export const getLivestreamStatusList = async () => {
    const token = await getToken();
    return await apiGet<ILivestreamStatusList[]>(`livestream/livestream-status-list`, token);
};

// The reason goes to the staff log.
export const forceEndLivestream = async (streamId: string, reason: string) => {
    const token = await getToken();
    const r = await apiPost(`livestream/${streamId}/force-end`, { reason }, token);
    if (r.status) await revalidateCurrentPath();
    return r;
};

// Pin, push down, hide from list and search, or (null) clear. The reason goes to the staff log.
export const setLiveListOverride = async (streamId: string, override: LiveListOverride | null, reason: string) => {
    const token = await getToken();
    const r = await apiPost(`livestream/${streamId}/list-override`, { override, reason }, token);
    if (r.status) await revalidateCurrentPath();
    return r;
};

export const clearLiveText = async (streamId: string, field: LiveClearField, reason: string) => {
    const token = await getToken();
    const r = await apiPost(`livestream/${streamId}/clear`, { field, reason }, token);
    if (r.status) await revalidateCurrentPath();
    return r;
};

// Read only: the live HLS while it runs, the recording once it ended (signed links).
export const getLivePlayer = async (streamId: string) => {
    const token = await getToken();
    return await apiGet<ILivePlayer>(`livestream/${streamId}/player`, token);
};

// Someone in this live: their seat, an active removal, and whether they are watching.
export const findLivePerson = async (streamId: string, user: string) => {
    const token = await getToken();
    return await apiGet<ILivePersonLookup>(`livestream/${streamId}/people/find?${new URLSearchParams({ user })}`, token);
};

export const getStageHistory = async (streamId: string, page = 1, limit = 20) => {
    const token = await getToken();
    const q = new URLSearchParams({ page: String(page), limit: String(limit) });
    return await apiGet<IPaginatedResponse<ILiveStageEvent>>(`livestream/${streamId}/stage-history?${q}`, token);
};

export const getLiveRemovals = async (streamId: string, page = 1, limit = 20) => {
    const token = await getToken();
    const q = new URLSearchParams({ page: String(page), limit: String(limit) });
    return await apiGet<ILiveRemovalsPage>(`livestream/${streamId}/removals?${q}`, token);
};

// Off the stage, but still watching.
export const removeFromStage = async (streamId: string, userId: string, reason: string) => {
    const token = await getToken();
    const r = await apiPost<{ removed: boolean }>(`livestream/${streamId}/stage/${userId}/remove`, { reason }, token);
    if (r.status) await revalidateCurrentPath();
    return r;
};

// Out of the live; they can't come back until staff lift it.
export const removeFromLive = async (streamId: string, userId: string, reason: string) => {
    const token = await getToken();
    const r = await apiPost<{ removed: boolean }>(`livestream/${streamId}/viewers/${userId}/remove`, { reason }, token);
    if (r.status) await revalidateCurrentPath();
    return r;
};

export const liftLiveRemoval = async (streamId: string, userId: string, reason: string) => {
    const token = await getToken();
    const r = await apiPost<{ lifted: boolean }>(`livestream/${streamId}/removals/${userId}/lift`, { reason }, token);
    if (r.status) await revalidateCurrentPath();
    return r;
};

export const getLivestreamSettings = async () => {
    const token = await getToken();
    return await apiGet<ILivestreamSettings>(`app-settings/livestream`, token);
};

// One section of the page in one request: { name: value }; nothing is saved
// if any value is refused.
export const saveLivestreamSettings = async (values: Record<string, unknown>) => {
    const token = await getToken();
    return await apiPatch<{ settings: ILivestreamSetting[] }>(`app-settings/livestream`, values, token);
};

export const getLivestreamGifts = async (streamId: string, page = 1, limit = 20) => {
    const token = await getToken();
    const q = new URLSearchParams({ page: String(page), limit: String(limit) });
    return await apiGet<ILivestreamGifts>(`livestream/${streamId}/gifts?${q}`, token);
};

// Category CRUD
// type: "general", a Trybe type uuid, or omitted for every category.
export const getLivestreamCategories = async (type?: string) => {
    const token = await getToken();
    const q = type ? `?${new URLSearchParams({ type })}` : '';
    return await apiGet<ILivestreamCategory[]>(
        `livestream/categories${q}`,
        token
    );
};

export const getTopPerformanceCategories = async () => {
    const token = await getToken();
    return await apiGet<ITopPerformanceCategory[]>(
        `livestream/categories/top`,
        token
    );
};

// No trybeTypeId creates a General category.
export const addLivestreamCategory = async (name: string, description: string, icon: string, trybeTypeId?: string) => {
    const token = await getToken();
    if (!token) throw new Error("No token found");

    const response = await apiPost(
        `livestream/categories/add`,
        { name, description, icon, ...(trybeTypeId ? { trybe_type_id: trybeTypeId } : {}) },
        token
    );

    if (response.status) {
        await revalidateCurrentPath();
    }
    return response;
};

export const updateLivestreamCategory = async (categoryId: number, data: { name?: string; description?: string; icon?: string }) => {
    const token = await getToken();
    if (!token) throw new Error("No token found");

    const body: { name?: string; description?: string; icon?: string } = {};
    if (data.name) body.name = data.name;
    if (data.icon) body.icon = data.icon;
    if (data.description) body.description = data.description;

    const response = await apiPut(
        `livestream/categories/${categoryId}`,
        body,
        token
    );
    if (response.status) {
        await revalidateCurrentPath();
    }
    return response;
};

export const setLivestreamCategoryActive = async (categoryId: number, isActive: boolean) => {
    const token = await getToken();
    if (!token) throw new Error("No token found");
    const response = await apiPut(`livestream/categories/${categoryId}`, { is_active: isActive }, token);
    if (response.status) await revalidateCurrentPath();
    return response;
};

// The scope's categories, first to last.
export const reorderLivestreamCategories = async (ids: number[]) => {
    const token = await getToken();
    if (!token) throw new Error("No token found");
    const response = await apiPut(`livestream/categories/order`, { ids }, token);
    if (response.status) await revalidateCurrentPath();
    return response;
};

export const deleteLivestreamCategory = async (categoryId: number) => {
    const token = await getToken();
    if (!token) throw new Error("No token found");
    const response = await apiDelete(
        `livestream/categories/${categoryId}`,
        token
    );
    if (response.status) {
        await revalidateCurrentPath();
    }
    return response;
};



