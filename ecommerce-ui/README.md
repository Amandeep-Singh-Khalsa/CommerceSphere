# E-Commerce UI

React + TypeScript frontend for the e-commerce microservices backend.

## Prerequisites

- Node.js 20+
- Backend running through the API Gateway on `http://localhost:8080`

## Setup

```bash
npm install
npm run dev
```

The app reads `VITE_API_BASE_URL` from `.env`; the default is `http://localhost:8080`.

## Scripts

- `npm run dev` starts Vite.
- `npm run build` type-checks and creates a production build.
- `npm run lint` runs ESLint.
- `npm run test` runs Vitest.

The frontend calls only gateway `/api/**` endpoints. It does not call individual backend service ports.
