import {
  API_URL,
  apiRequest,
} from "@/utils/api";

import type {
  Ad,
  AdLocation,
  AdminAd,
  AdListResponse,
  AdminAdListResponse,
} from "./types";

type AdPayload = {
  name: string;
  location: AdLocation;
  type: AdminAd["type"];
  title: string;
  image_url?: string | null;
  target_url?: string;
  html_code?: string | null;
  priority?: number;
  internal?: boolean;
  active?: boolean;
  start_date?: string | null;
  end_date?: string | null;
};

type AdListResult<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

type AdminAdParams = {
  page?: number;
  location?: AdLocation;
  active?: boolean;
  search?: string;
};

/**
 * Builds the API URL for public requests.
 * These requests do not use apiRequest, so they never attach
 * the user's access token or trigger token refresh.
 */
function getPublicApiUrl(endpoint: string): string {
  if (!API_URL) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  const baseUrl = API_URL.endsWith("/")
    ? API_URL
    : `${API_URL}/`;

  return `${baseUrl}${endpoint.replace(/^\/+/, "")}`;
}

/**
 * Makes an unauthenticated public GET request.
 */
async function publicGet<T>(endpoint: string): Promise<T> {
  const response = await fetch(getPublicApiUrl(endpoint), {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Public ad request failed (${response.status}).`
    );
  }

  return response.json() as Promise<T>;
}

/**
 * Normalizes either a paginated DRF response or a plain array.
 */
function normalizeAdList<T>(
  data: T[] | Partial<AdListResult<T>>
): AdListResult<T> {
  if (Array.isArray(data)) {
    return {
      count: data.length,
      next: null,
      previous: null,
      results: data,
    };
  }

  return {
    count: data.count ?? data.results?.length ?? 0,
    next: data.next ?? null,
    previous: data.previous ?? null,
    results: data.results ?? [],
  };
}

/* -------------------------------------------------------------------------- */
/* PUBLIC AD API                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Fetches active public advertisements.
 *
 * Optional location examples:
 * in_feed, community_feed, sports, challenges, full_page
 */
export async function getPublicAds(
  location?: AdLocation
): Promise<AdListResponse> {
  const params = new URLSearchParams();

  if (location) {
    params.set("location", location);
  }

  const query = params.toString();

  const endpoint = query
    ? `api/ads/?${query}`
    : "api/ads/";

  const data = await publicGet<
    Ad[] | Partial<AdListResponse>
  >(endpoint);

  return normalizeAdList(data);
}

/**
 * Fetches one public advertisement by ID.
 */
export async function getPublicAd(
  id: number
): Promise<Ad> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid advertisement ID.");
  }

  return publicGet<Ad>(`api/ads/${id}/`);
}

/* -------------------------------------------------------------------------- */
/* ADMIN AD API                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Fetches advertisements for the admin dashboard.
 * Uses the existing authenticated API utility.
 */
export async function getAdminAds(
  params: AdminAdParams = {}
): Promise<AdminAdListResponse> {
  const query = new URLSearchParams();

  if (params.page) {
    query.set("page", String(params.page));
  }

  if (params.location) {
    query.set("location", params.location);
  }

  if (params.active !== undefined) {
    query.set("active", String(params.active));
  }

  if (params.search?.trim()) {
    query.set("search", params.search.trim());
  }

  const queryString = query.toString();

  const endpoint = queryString
    ? `api/admin/ads/?${queryString}`
    : "api/admin/ads/";

  const data = await apiRequest(endpoint);

  return normalizeAdList(
    data as AdminAd[] | Partial<AdminAdListResponse>
  );
}

/**
 * Creates an advertisement.
 */
export async function createAd(
  payload: AdPayload
): Promise<AdminAd> {
  return apiRequest("api/admin/ads/", {
    method: "POST",
    data: payload,
  });
}

/**
 * Updates an existing advertisement.
 */
export async function updateAd(
  id: number,
  payload: Partial<AdPayload>
): Promise<AdminAd> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid advertisement ID.");
  }

  return apiRequest(`api/admin/ads/${id}/`, {
    method: "PATCH",
    data: payload,
  });
}

/**
 * Deletes an advertisement.
 */
export async function deleteAd(
  id: number
): Promise<void> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid advertisement ID.");
  }

  await apiRequest(`api/admin/ads/${id}/`, {
    method: "DELETE",
  });
}

/**
 * Fetches one advertisement for the admin dashboard.
 */
export async function getAdminAd(
  id: number
): Promise<AdminAd> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid advertisement ID.");
  }

  return apiRequest(`api/admin/ads/${id}/`);
}