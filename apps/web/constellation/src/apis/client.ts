import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';

/** Where the backend lives, as the browser sees it: same origin, via the Vite proxy in dev. */
export const PLATFORM_BASE = '/api/platform/v1';
export const CONSTELLATION_BASE = '/api/constellation/v1';
export const REFRESH_URL = `${PLATFORM_BASE}/auth/refresh`;

/**
 * Routes where a 401 means "these credentials are wrong", not "the access
 * cookie expired". Refreshing and retrying there would hide the real answer.
 */
const AUTH_ROUTES = [
  '/auth/login',
  '/auth/signup',
  '/auth/refresh',
  '/auth/logout',
].map((path) => `${PLATFORM_BASE}${path}`);

/**
 * Set by some suite APIs on a public read whose access cookie was sent but
 * rejected (expired). The answer is the visitor's view; refreshing and reading
 * again gives the signed-in one.
 */
const ACCESS_EXPIRED = 'x-access-expired';

type RetryableConfig = InternalAxiosRequestConfig & { retried?: boolean };

function fullPath(config: InternalAxiosRequestConfig): string {
  return `${config.baseURL ?? ''}${config.url ?? ''}`;
}

/**
 * One refresh in flight at a time; every 401 waits on it. The backend rotates
 * the refresh token on each use and treats a second use outside its 10s grace
 * window as theft, revoking the whole login. A page firing several requests
 * after the access cookie expires must therefore refresh once, not once each.
 */
export function makeRefreshOnce(
  refresh: () => Promise<unknown>,
): () => Promise<boolean> {
  let inFlight: Promise<boolean> | null = null;
  return () => {
    inFlight ??= refresh()
      .then(
        () => true,
        () => false,
      )
      .finally(() => {
        inFlight = null;
      });
    return inFlight;
  };
}

/** Raw axios, not an instance: the refresh call must not go through the 401 interceptor. */
export const refreshOnce = makeRefreshOnce(() => axios.post(REFRESH_URL));

/**
 * An axios instance for one backend API. Cookies ride along automatically; on
 * a 401, or on a public read flagged `x-access-expired`, it refreshes once
 * (shared) and retries the request once.
 */
export function createApi(
  baseURL: string,
  refresh: () => Promise<boolean> = refreshOnce,
): AxiosInstance {
  const api = axios.create({ baseURL, withCredentials: true });

  api.interceptors.response.use(
    async (response: AxiosResponse) => {
      const request = response.config as RetryableConfig;
      if (response.headers[ACCESS_EXPIRED] !== '1' || request.retried)
        return response;
      request.retried = true;
      // Signed out for real: the visitor's answer is the right one.
      if (!(await refresh())) return response;
      return api(request);
    },
    async (error: AxiosError) => {
      const request = error.config as RetryableConfig | undefined;
      if (
        !request ||
        error.response?.status !== 401 ||
        request.retried ||
        AUTH_ROUTES.includes(fullPath(request))
      ) {
        throw error;
      }
      request.retried = true;
      if (!(await refresh())) throw error;
      return api(request);
    },
  );

  return api;
}
