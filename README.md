# NGO Grant Finder — Nigeria & Africa

A separate web application for discovering public funding opportunities relevant to Nigerian and African nonprofit organisations.

## Features
- Live Grants.gov search through its public, unauthenticated `search2` API.
- Official funding-source directory for UN Partner Portal, EU Funding & Tenders, EU International Partnerships, AfDB, Global Innovation Fund, UNDP, UN Women, UNICEF and GlobalGiving.
- NGO organisation profile and institutional-capacity checklist.
- Save Grants.gov opportunities in the current browser.
- Explicit eligibility warning: Grants.gov listings are US federal notices and are not presumed eligible for Nigerian organisations.

## Run locally
```bash
npm install
npm run dev
```

No API key is required for the Grants.gov `search2` endpoint. The app calls it from a server-side Next.js route to avoid browser CORS issues.

## Important scope note
Only Grants.gov is currently queried as a live API. Other sources are linked to their official opportunity portals because public, stable APIs are not confirmed for all of them. The interface does not misrepresent those destinations as live aggregated feeds. Before applying, confirm country, legal-entity, registration-age, audit, co-funding, partnership and thematic requirements in the original call document.

## Official API documentation
- https://www.grants.gov/api/api-guide
- https://www.grants.gov/api/applicant


## AI-assisted writing setup

The Application & Proposal Studio includes an optional server-side Google Gemini integration. The default model is `gemini-3.5-flash-lite`, selected from Google's current model catalogue. Its API Free Tier currently lists free input and output tokens, subject to project eligibility and rate limits. Free-tier prompts and responses may be used by Google to improve its products; users must explicitly consent in the app and should not send confidential or unnecessary sensitive information.

1. Create an API key in [Google AI Studio](https://aistudio.google.com/api-keys).
2. In Vercel, open the `nigeria-ngo-grant-finder` project.
3. Open **Settings → Environment Variables**.
4. Add `GEMINI_API_KEY` and paste the key as its value. Add a second variable named `AI_ACCESS_CODE` and set a long private passphrase known only to you. Select Production (and Preview/Development if required) for both.
5. Save the variable and redeploy the latest production deployment.
6. Open **Application & Proposal Studio**, prepare a draft from selected documents, tick the data-sharing consent box, and select **Generate full draft with AI**.

Optional: set `GEMINI_MODEL` to another model code that is available to your AI Studio project. The current default is `gemini-3.5-flash-lite`.

The API key and private access code are read only by the server-side route at `/api/ai/draft`; do not add either to a `NEXT_PUBLIC_*` variable or commit them to GitHub. The route also applies a basic per-IP hourly request limit. This shared access code is a protective gate, not a substitute for full user accounts. Gemini Free Tier access is not guaranteed for every Google account/project and usage is subject to changing quotas.

## Application portal assistance

The studio can prepare answers from the current evidence and pasted application questions, open the official application URL, and copy reviewed answers. It does not log in to external portals, upload documents to third-party websites, or submit applications. The applicant must review and transfer each answer manually.

## Cloud document synchronisation

The reusable document library is currently browser-local. Cloud synchronisation is not enabled because this repository does not yet have its own authenticated cloud database/storage connection. Do not reuse another project's Supabase database for private applicant records. A dedicated backend, user authentication, private storage buckets, access policies and account recovery should be configured before enabling cross-device sync.


## Supabase backend (Grant Finder isolation)

The Grant Finder uses the existing PMF Grant Management Supabase project, but its data is isolated in a dedicated `grant_finder` Postgres schema. Its eight tables have Row Level Security enabled. The schema is exposed to PostgREST for server-side access only: `anon` and `authenticated` have no schema usage, while the privileged server role has access. PMF's existing `public` tables and policies are not altered by the Grant Finder schema setup.

A private Storage bucket named `grant-finder-private` is reserved for applicant documents (20 MB maximum per file). It is not publicly accessible. The server-side health check is available at `/api/grant-finder/health`; it confirms that the server key can reach the Grant Finder schema and private bucket without returning credentials or applicant data.

Required Vercel variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (public key only; never use a secret key in a browser variable)
- `SUPABASE_SERVICE_ROLE_KEY` (server-only secret; never prefix with `NEXT_PUBLIC_`, expose in client components, or commit to GitHub)

The service-role key bypasses RLS. Any future server API that uses it must authenticate the requesting user and enforce ownership checks on every record and document operation. The health endpoint is diagnostic only; it does not provide applicant CRUD or sign-in. Cross-device document sync and user-level application data access should not be enabled until the authenticated server routes are implemented and tested.
