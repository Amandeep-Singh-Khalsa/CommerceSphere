# Repository Guidelines

## Project Structure & Module Organization

This is a Java 21 Spring Boot multi-module Maven repository. The root `pom.xml` manages dependency versions and aggregates the modules. Business services live in `user-service/`, `product-service/`, `inventory-service/`, `cart-service/`, `order-service/`, `notification-service/`, and `search-service/`. Platform modules include `api-gateway/`, `config-server/`, `discovery-server/`, and `platform-common/`. The `monolith/` module is retained as a reference implementation, not the target for new microservice features. Shared runtime config is in `config-repo/`; Compose, Prometheus, and Grafana files are in `docker/`; API and architecture docs are in `docs/`.

## Build, Test, and Development Commands

- `./mvnw -q -DskipTests package` builds every module.
- `./mvnw -pl product-service -am package` builds one module and its required dependencies.
- `./mvnw test` runs the full test suite.
- `./mvnw -pl monolith test` runs tests for a single module.
- `docker compose -f docker-compose.infra.yml --profile redis --profile kafka --profile search --profile observability up -d` starts local infrastructure.
- `./scripts/run-local.sh` starts services in dependency order; `./scripts/stop-local.sh` stops them.

On Windows, use `mvnw.cmd` for Maven commands. The shell scripts require a Bash-compatible environment.

## Coding Style & Naming Conventions

Use 4-space indentation for Java and follow standard Spring Boot layering: controllers expose HTTP APIs, services hold business logic, repositories handle persistence, DTOs stay in `dto/`, clients in `client/`, and event publishers/listeners in `event/`. Keep packages aligned with the existing pattern, such as `com.ecommerce.productservice` and `com.ecommerce.orderservice`; shared code belongs under `com.ecommerce.common` in `platform-common/`. Prefer constructor injection and clear exception types from the shared exception package.

## Testing Guidelines

Tests use JUnit 5, Mockito, MockMvc, H2, and Spring Boot test support. Place tests under each module's `src/test/java` tree and name them `*Test` or `*IntegrationTest` to match existing examples such as `OrderServiceTest` and `OrderGoldenFlowIntegrationTest`. Unit-test service logic directly; use integration tests for security, persistence, and checkout flows. Tests should not require Docker unless explicitly documented.

## Commit & Pull Request Guidelines

Recent history uses short, imperative summaries such as `added openapi spec and guide`. Keep commits focused and describe the user-visible change. Pull requests should include a concise description, affected modules, test commands run, linked issues if applicable, and screenshots or HTTP examples when API behavior changes.

## Security & Configuration Tips

Client traffic should enter through `api-gateway`; downstream services trust the injected `X-User-*` headers. Do not re-parse JWTs in business services. Runtime behavior belongs in `config-repo/application.yml` or `config-repo/<service>.yml` rather than duplicated module resource files.
