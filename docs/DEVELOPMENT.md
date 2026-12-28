# Frontend Development

## Install and Run

```bash
cd ecommerce-ui
npm install
npm run dev
```

Start the backend gateway before testing live API flows:

```bash
./mvnw -q -DskipTests package
./scripts/run-local.sh
```

## Quality Checks

```bash
npm run lint
npm run test
npm run test:e2e
npm run build
```

Vitest tests run against mocked/local code and do not require the backend. The current Playwright smoke tests mock gateway API responses so they can validate UI routing and flows without a running backend. Add live-backend E2E coverage once Docker and the service fleet are available.
