import { createApi, PLATFORM_BASE } from './client'

/** `/api/platform/v1`: suite-wide auth and users. */
export const platformApi = createApi(PLATFORM_BASE)
