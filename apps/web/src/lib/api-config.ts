/** Single source for the REST API origin (see `apps/web/.env.example`). */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1'