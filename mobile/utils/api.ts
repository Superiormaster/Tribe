import axios, {
AxiosHeaders,
AxiosRequestConfig,
InternalAxiosRequestConfig,
} from "axios";

import {
getRefreshToken,
storeRefreshToken,
getActiveAccount,
clearActiveAccount,
} from "@/lib/keyStore";

import { getFingerprint } from "@/lib/fingerprint";

export const API_URL =
process.env.EXPO_PUBLIC_API_URL;

let accessToken: string | null = null;

let refreshPromise: Promise<string> | null = null;

/**

* CENTRAL DIAGNOSTICS REPORTER

* 

* Uses the diagnostics system initialized in index.js.

* Does not create another API client.
  */
  function reportApiDiagnostic(error: any, endpoint?: string) {
  try {
  const status = error?.response?.status;
  
  const message =
  error?.response?.data?.detail ||
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Unknown API error";
  
  const diagnosticEndpoint =
  endpoint ||
  error?.config?.url ||
  "unknown";
  
  // Avoid reporting diagnostics requests themselves.
  if (
  diagnosticEndpoint.includes(
  "/api/diagnostics/"
  )
  ) {
  return;
  }
  
  const diagnostic = {
  error_type:
  error?.code === "ECONNABORTED"
  ? "NETWORK_ERROR"
  : !error?.response
  ? "NETWORK_ERROR"
  : "UNKNOWN",
  
  message: String(message).slice(0, 2000),
  
  stack_trace: String(
  error?.stack || ""
  ).slice(0, 12000),
  
  extra_data: {
  source: "API_CLIENT",
  endpoint: String(diagnosticEndpoint).slice(0, 500),
  method: String(
  error?.config?.method || "unknown"
  ).toUpperCase(),
  http_status: status || null,
  error_code: error?.code || null,
  },
  };
  
  // Never allow diagnostics to break normal API handling.
  const reporter = (
  globalThis as any
  ).__tribeReportDiagnostic;
  
  if (typeof reporter === "function") {
  reporter(diagnostic).catch(() => {});
  }
  } catch {
  // Diagnostics must never interfere with API requests.
  }
  }

/**

* NORMALIZE API URL
  */
  const getBaseURL = () => {
  if (!API_URL) {
  throw new Error(
  "EXPO_PUBLIC_API_URL is not configured."
  );
  }

return API_URL.endsWith("/")
? API_URL
: `${API_URL}/`;
};

const BASE_URL = getBaseURL();

/**

* ACCESS TOKEN MANAGEMENT
  */
  export const setAccessToken = (
  token: string | null
  ) => {
  accessToken = token;
  };

/**

* WAIT FOR INITIAL AUTHENTICATION
  */
  export const waitForAccessToken = async (): Promise<string | null> => {
  let tries = 0;

while (!accessToken && tries < 20) {
await new Promise((resolve) =>
setTimeout(resolve, 200)
);

tries++;

}

return accessToken;
};

/**

* TOKEN EXPIRY CHECK
  */
  const getTokenExpiry = (
  token: string
  ): number | null => {
  try {
  const payload = token.split(".")[1];
  
  if (!payload) {
  return null;
  }
  
  const base64 = payload
  .replace(/-/g, "+")
  .replace(/_/g, "/");
  
  const padded = base64.padEnd(
  Math.ceil(base64.length / 4) * 4,
  "="
  );
  
  const decoded = globalThis.atob(padded);
  
  const data = JSON.parse(decoded);
  
  return typeof data.exp === "number"
  ? data.exp * 1000
  : null;

} catch (error) {
console.error(
"[AUTH] Token expiry decoding failed:",
error
);

return null;

}
};

/**

* SHARED TOKEN REFRESH

* 

* All requests share one refresh operation.
  */
  export const refreshAccessToken = async (): Promise<string> => {
  if (refreshPromise) {
  console.log(
  "[AUTH] Waiting for existing token refresh..."
  );
  
  return refreshPromise;
  }

refreshPromise = (async () => {
try {
console.log("[AUTH] Refreshing access token...");

  /**
   * GET ACTIVE ACCOUNT
   */
  const selected = await getActiveAccount();

  if (!selected) {
    throw new Error(
      "No active account"
    );
  }

  /**
   * GET SECURE REFRESH TOKEN
   */
  const refresh = await getRefreshToken(selected);

  if (!refresh) {
    throw new Error(
      "No refresh token"
    );
  }

  /**
   * DEVICE FINGERPRINT
   */
  const fingerprint = await getFingerprint();

  /**
   * REFRESH REQUEST
   *
   * Direct axios prevents interceptor recursion.
   */
  const res = await axios.post(
    `${BASE_URL}api/users/refresh/`,
    {
      refresh,
    },
    {
      timeout: 30000,

      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",

        "X-Device-Fingerprint": fingerprint,
      },
    }
  );

  const newAccessToken = res.data.access;

  const newRefreshToken = res.data.refresh;

  if (!newAccessToken) {
    throw new Error(
      "Refresh response did not contain an access token."
    );
  }

  /**
   * SAVE NEW ACCESS TOKEN
   */
  setAccessToken(newAccessToken);

  /**
   * ROTATE REFRESH TOKEN
   */
  if (newRefreshToken) {
    await storeRefreshToken(
      selected,
      newRefreshToken
    );
  }

  console.log(
    "[AUTH] Access token refreshed successfully."
  );

  return newAccessToken;

} catch (error) {
  reportApiDiagnostic(
    error,
    "api/users/refresh/"
  );

  console.error(
    "[AUTH] Refresh failed:",
    error
  );

  /**
   * CLEAR ACCESS TOKEN
   */
  setAccessToken(null);

  /**
   * CLEAR ACTIVE ACCOUNT
   */
  try {
    await clearActiveAccount();
  } catch (clearError) {
    console.error(
      "[AUTH] Failed to clear active account:",
      clearError
    );
  }

  throw error;

} finally {
  refreshPromise = null;
}

})();

return refreshPromise;
};

/**

* GET VALID ACCESS TOKEN
* 
* Refreshes before expiration.
  */
  export const getValidAccessToken = async (): Promise<string | null> => {
  const token = await waitForAccessToken();

if (!token) {
console.warn(
"[AUTH] No access token available."
);

return null;

}

const expiry = getTokenExpiry(token);

// Refresh 60 seconds before expiration.
if (
expiry !== null &&
expiry > Date.now() + 60_000
) {
return token;
}

try {
console.log(
"[AUTH] Access token expired or expiring. Refreshing..."
);

return await refreshAccessToken();

} catch (error) {
console.error(
"[AUTH] Could not obtain valid access token:",
error
);

return null;

}
};

/**

* AXIOS CLIENT
  */
  const apiClient = axios.create({
  baseURL: BASE_URL,

headers: {
Accept: "application/json",
},

timeout: 30000,
});

/**

* REQUEST INTERCEPTOR

* 

* Attach:

* - Device fingerprint

* - Valid access token
    */
    apiClient.interceptors.request.use(
    async (config) => {
    const fingerprint = await getFingerprint();
  
  if (!config.headers) {
  config.headers = new AxiosHeaders();
  }
  
  config.headers.set(
  "X-Device-Fingerprint",
  fingerprint
  );
  
  const token = await getValidAccessToken();
  
  if (token) {
  config.headers.set(
  "Authorization",
  `Bearer ${token}`
  );
  }
  
  return config;
  },

(error) => {
reportApiDiagnostic(error);

return Promise.reject(error);

}
);

/**

* RESPONSE INTERCEPTOR
* 
* Automatically refresh expired access tokens.
  */
  apiClient.interceptors.response.use(
  (response) => response,

async (error) => {
const originalRequest =
error.config as
| (InternalAxiosRequestConfig & {
_retry?: boolean;
})
| undefined;

/**
 * IGNORE ERRORS WITHOUT REQUEST
 */
if (!originalRequest) {
  reportApiDiagnostic(error);
  return Promise.reject(error);
}

/**
 * IGNORE DIAGNOSTICS ENDPOINT
 */
if (
  originalRequest.url?.includes(
    "/api/diagnostics/"
  )
) {
  return Promise.reject(error);
}

/**
 * IGNORE REFRESH ENDPOINT
 *
 * It is handled separately inside
 * refreshAccessToken().
 */
if (
  originalRequest.url?.includes(
    "/api/users/refresh/"
  )
) {
  return Promise.reject(error);
}

/**
 * ONLY HANDLE 401
 */
if (
  !error.response ||
  error.response.status !== 401
) {
  reportApiDiagnostic(
    error,
    originalRequest.url
  );

  return Promise.reject(error);
}

/**
 * PREVENT INFINITE RETRIES
 */
if (originalRequest._retry) {
  reportApiDiagnostic(
    error,
    originalRequest.url
  );

  return Promise.reject(error);
}

originalRequest._retry = true;

try {
  /**
   * CHECK WHETHER ANOTHER REQUEST
   * HAS ALREADY REFRESHED THE TOKEN.
   */
  const headers = AxiosHeaders.from(
    originalRequest.headers
  );

  const requestAuthorization =
    headers.get("Authorization");

  const currentAuthorization =
    accessToken
      ? `Bearer ${accessToken}`
      : null;

  let newAccessToken: string;

  if (
    currentAuthorization &&
    requestAuthorization !== currentAuthorization
  ) {
    console.log(
      "[AUTH] Using access token refreshed by another request."
    );

    newAccessToken = accessToken as string;

  } else {
    /**
     * REFRESH ACCESS TOKEN
     */
    newAccessToken = await refreshAccessToken();
  }

  /**
   * UPDATE ORIGINAL REQUEST
   */
  headers.set(
    "Authorization",
    `Bearer ${newAccessToken}`
  );

  originalRequest.headers = headers;

  console.log(
    "[AUTH] Retrying request with refreshed token:",
    originalRequest.url
  );

  return apiClient(originalRequest);

} catch (refreshError) {
  reportApiDiagnostic(
    error,
    originalRequest.url
  );

  console.error(
    "[AUTH] Request retry failed:",
    refreshError
  );

  return Promise.reject(refreshError);
}

}
);

/**

* GENERIC API REQUEST HELPER
  */
  export async function apiRequest<T = any>(
  endpoint: string,
  options: AxiosRequestConfig = {}
  ): Promise<T> {
  try {
  if (
  options.data &&
  typeof FormData !== "undefined" &&
  !(options.data instanceof FormData)
  ) {
  options.headers = {
  "Content-Type": "application/json",
  ...(options.headers || {}),
  };
  }
  
  const response =
  await apiClient.request({
  url: endpoint,
  ...options,
  });
  
  console.log("🌐 API REQUEST:", {
  url: endpoint,
  method: options.method,
  });
  
  console.log("🌐 API RESPONSE:", response.data);
  console.log("🌐 RESPONSE TYPE:", typeof response.data);
  console.log(
  "🌐 RESPONSE IS ARRAY:",
  Array.isArray(response.data)
  );
  
  return response.data as T;

} catch (err: any) {
if (err.response) {
console.error(
"API ERROR:",
err.response.status,
err.response.data
);

  throw {
    status: err.response.status,

    ...(
      typeof err.response.data === "object" &&
      err.response.data !== null
        ? err.response.data
        : { message: err.response.data }
    ),
  };
}

console.error(
  "FULL API ERROR:",
  err
);

console.error(
  "Error name:",
  err.name
);

console.error(
  "Error message:",
  err.message
);

console.error(
  "Error code:",
  err.code
);

throw err;

}
}

/**

* PUBLIC SPORTS ADS
  */
  export async function fetchPublicSportsAds() {
  if (!API_URL) {
  throw new Error(
  "EXPO_PUBLIC_API_URL is not configured."
  );
  }

const baseUrl = API_URL.endsWith("/")
? API_URL
: `${API_URL}/`;

const response = await fetch(
`${baseUrl}api/advertising/serve?placement=sports&limit=3`,
{
method: "GET",

  headers: {
    Accept: "application/json",
  },
}

);

if (!response.ok) {
const error = new Error(
`Could not load sports advertisements (${response.status}).`
);

reportApiDiagnostic(
  {
    message: error.message,
    response: {
      status: response.status,
    },
    config: {
      method: "GET",
      url: "api/advertising/serve",
    },
  }
);

throw error;

}

return response.json();
}

export default apiClient;