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
