# Frontend Security Notes

The backend currently issues JWTs in JSON responses and does not expose an HttpOnly-cookie login flow. The UI stores the access token in `sessionStorage` through the Zustand auth store. This limits token persistence to the current browser session, but it is still readable by JavaScript if an XSS bug exists.

Rules followed by the UI:

- Tokens are never logged, rendered, placed in URLs, or copied into analytics.
- Axios adds `Authorization: Bearer <token>` centrally.
- The UI never sends `X-User-Id`, `X-User-Email`, or `X-User-Role`; the gateway injects those.
- Admin route checks are only for navigation and UX. Backend role checks remain authoritative.
- API errors are normalized before display to avoid exposing backend stack traces.

Gateway CORS is configured for the local Vite origin (`http://localhost:5173`) in `config-repo/api-gateway.yml`. For production, prefer a specific deployed frontend origin and consider adding an HttpOnly secure cookie auth flow.
