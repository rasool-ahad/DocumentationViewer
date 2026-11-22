export const env = { apiBaseUrl: (process.env.API_BASE_URL ?? "http://localhost:63076").replace(/\/$/, "") } as const;
