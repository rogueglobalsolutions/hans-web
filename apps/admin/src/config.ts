// Backend origin (no trailing slash, no /api). Set VITE_API_URL per environment; see .env.example.
export const API_BASE_URL: string = (import.meta.env.VITE_API_URL || 'http://localhost:5656').replace(/\/+$/, '')
