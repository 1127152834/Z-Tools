# Repository Guidelines

## Project Structure & Module Organization
The Next.js app lives in `src/app`, organized by locale and route segment. Reusable business logic is split across `src/actions` for server actions, `src/ai` for model orchestration, `src/lib` utilities, and configuration in `src/config`. Drizzle entities and SQL live in `src/db`, while UI primitives sit in `src/components` and shared styling in `src/styles`. Content assets belong in `content/`, production assets in `public/`, and operational scripts in `scripts/` executed with `pnpm tsx scripts/<task>.ts`.

## Build, Test, and Development Commands
Use pnpm for every workflow. `pnpm dev` starts the Next.js dev server. `pnpm build` compiles the app and `pnpm start` runs the output locally. `pnpm lint` runs Biome checks, while `pnpm format` applies formatting fixes. Database flows use `pnpm db:generate`, `pnpm db:migrate`, and `pnpm db:push`; use `pnpm email` to render React Email previews and `pnpm preview` before Cloudflare deployment.

## Coding Style & Naming Conventions
Biome enforces two-space indentation, single quotes, ES5 trailing commas, and required semicolons. Use PascalCase for component files (`UserAvatar.tsx`), camelCase for hooks or helpers (`usePortal.ts`), and kebab-case for route folders. Keep modules tight by colocating feature-specific helpers with their components and limiting barrel exports to shared primitives. Run `pnpm lint` before commits so Biome auto-organizes imports and surfaces regressions.

## Testing Guidelines
Automated tests are currently opt-in; add them when introducing non-trivial logic. Prefer colocated specs such as `feature.spec.ts` or integration scripts that run through `pnpm tsx`. Validate UI manually in `pnpm dev`, capture screenshots for regressions, and document test steps in the pull request. When touching persistence, seed local data via `.env` values and run sanity scripts like `pnpm list-users` before opening a PR.

## Commit & Pull Request Guidelines
Recent history mixes Conventional Commit prefixes with concise summaries (`fix: 修复语言切换TypeError错误`). Follow that pattern: choose a type (`feat`, `fix`, `chore`, `docs`, `refactor`) and an imperative headline; localized wording is welcome if brief. Each PR must describe the change, list verification steps, and link the relevant issue or ticket. Attach screenshots or short clips for UI updates and call out any schema migrations or scripts reviewers should run.

## Environment & Configuration
Copy `env.example` to `.env.local` and supply service keys before running database or email scripts. Drizzle migrations and Cloudflare deployments depend on those variables plus the `opennextjs-cloudflare` bindings. Never commit secrets; rely on `.env.local` for machine-specific overrides.
