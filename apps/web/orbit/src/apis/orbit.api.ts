import { createApi, ORBIT_BASE } from './client'

/** `/api/orbit/v1`: Orbit's own routes (posts, and later branches, people, communities). */
export const orbitApi = createApi(ORBIT_BASE)
