# Rahnegar — API-first frontend handoff

This patch is based on `rahnegar-integration.zip` (the main-derived `integration` branch). No backend/database files are changed. Do not copy the demo seed data or old browser store back into the app.

## Data ownership
- `src/lib/data.ts` retains shared UI types and empty compatibility arrays for unfinished screens only. Never populate them with fixtures or global mutable data. Fetch server data through the adapters/hooks.
- `src/lib/state.tsx` no longer reads/writes localStorage or sessionStorage. Legacy `update(...)` is intentionally blocked. Only a user confirmed by the login API is held in React state. Components should call real read/write endpoints and refresh their state from the response.
- `pendingPlan` is transient React state for the guest-to-login navigation, not a saved plan or account database. It survives client-side navigation in the root provider, but not a full reload or a closed tab.
- `planner.ts` no longer generates plans or reconstructs missing meals from local records. Pure UI helpers remain. Backend validation is authoritative.
- Use canonical numeric database IDs (strings in React and route paths, numeric or numeric-string IDs as required in API payloads). Never match database records against old hardcoded slugs.

## Adapters and endpoint contracts
| Feature | Frontend adapter | Contract |
| --- | --- | --- |
| Provinces, cities, categories | `places-api.ts` | `/api/provinces/`, `/api/cities/`, `/api/categories/` |
| Place lists and detail | `places-api.ts` | `/api/places/`, `/api/places/<int:place_id>/` |
| Generate, save, public plans, details | `plans-api.ts` | `/api/plans/generate/`, `save/`, `public/`, `<int:plan_id>/` (from supplied `plans.zip`; not mounted in main yet) |
| Login/register/CSRF | `auth-api.ts` | `/api/accounts/login/`, `register/`, `csrf/` (from supplied melika frontend; not mounted in main yet) |
| Profile, personal plans, trip execution, history, travelogue details | existing component files | To be connected by the responsible teammates; no speculative API URLs |
| Saved items, likes, review submission | `components/ui/Social.tsx` | Disabled writes until real endpoint exists; place reviews already read from detail API |

`api-client.ts` uses the project's existing `/backend-api` proxy. Configure `DJANGO_API_URL` as required by the existing Next config; never commit secrets. `use-api-resource.ts` supports loading/error/retry without a demo fallback. `ApiStatus.tsx` displays the corresponding state.

## Connecting the remaining features
1. Mount and verify the backend URL contract. Add/update the relevant API adapter using its real request/response fields.
2. Replace local store reads/writes in that feature's component with server requests and server-confirmed responses. Do not re-enable the old generic `update` callback.
3. Remove the matching temporary guard in `components/layout/BackendBoundary.tsx` only once the complete read/write path works. The original component files and CSS are retained for integration. Explore currently renders an explicit unavailable state until its adapter exists.
4. Account session hydration (current-user), logout, password recovery, and remember-me still need confirmed server contracts. Logout is blocked rather than pretending to end a server session. Registration returns to real login; a guest draft is preserved on client-side navigation.
5. The builder uses real province/city/category/venue APIs. Both Hamsafar and manual modes submit the same payload. Optional must-see places may be empty. Generated activities use real place IDs; server save is attempted only for a server-confirmed user. The start-execution API is not known and start is explicitly blocked until connected. Editing a saved preview and saving again creates a new copy, not an update to the original; add the update flow once integrated.
6. Existing backend place list returns at most 100 records; public plan list currently requests the first 30 records. Add pagination/search at the service level as the backend evolves. Destination background art is decorative, not a data source.

## Verification
From `frontend/`: `node --test tests/*.test.cjs`, `npm run typecheck`, `npm run build`, then run both frontend and Django and verify the live flows. The test suite here was updated to retire assertions for the deleted demo database/generator. 25 tests passed with mocked API responses and pure helper fixtures; this does not verify a live PostgreSQL server. Full Next build/typecheck and visual browser/mobile tests were not performed (dependencies missing in the offline test environment). The current main backend only mounts place endpoints; all other operations will report unavailability until teammates merge their APIs.
