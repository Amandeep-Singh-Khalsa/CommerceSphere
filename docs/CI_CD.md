# CI/CD

GitHub Actions is configured under `.github/workflows`.

## CI

`ci.yml` runs on pushes and pull requests targeting `main`.

- Backend: sets up Temurin Java 21, runs `./mvnw -B test`, then packages all Maven modules with `./mvnw -B -DskipTests package`.
- Frontend: sets up Node 22 and pnpm, installs dependencies with `pnpm install --frozen-lockfile`, then runs format, lint, unit tests, Playwright browser tests, and `pnpm run build`.
- Artifacts: pushes to `main` upload backend JARs and the frontend `dist/` build.

The backend test job uses the repository's H2-backed tests and does not require Docker services.

## Publish

`publish.yml` runs on pushes to `main`, version tags such as `v1.0.0`, and manual workflow dispatch.

It builds `ecommerce-ui/Dockerfile` and publishes the frontend image to GitHub Container Registry:

```text
ghcr.io/<github-owner>/ecommerce-ui
```

Tags include the branch name, Git tag, commit SHA, and `latest` for the default branch.

No extra secrets are required for GHCR publishing; the workflow uses `GITHUB_TOKEN` with `packages: write` permission.
