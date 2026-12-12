import { createApi, ORBIT_BASE } from './client'

/** `/api/orbit/v1`: Orbit's own routes (launches and planets; later echoes, drifts, orbits). */
export const orbitApi = createApi(ORBIT_BASE)
