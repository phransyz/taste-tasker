# TECH_STACK — Feast Planner

## Confirmed stack

| Concern | Choice | Notes |
|---|---|---|
| Framework | Next.js App Router | Full-stack web application |
| UI | React | Server Components by default; client components for interaction |
| Language | TypeScript | Strict mode |
| Package manager | PNPM | Workspace-ready |
| Styling | Tailwind CSS | Utility-first styling |
| Component primitives | shadcn/ui | Accessible, locally owned components |
| Database | PGlite local / PostgreSQL production | Same logical schema and migrations |
| ORM | Drizzle ORM | Typed schema and migrations |
| Validation | Zod | Runtime validation at boundaries and for agent output |
| Hosting | Vercel | Web application and bounded server functions |
| Tests | Vitest + Playwright | Unit/integration and browser E2E |
| CI | GitHub Actions | Checks, tests, build |

## Decisions and conventions

### Next.js

- Use App Router.
- Prefer Server Components for read-only data rendering.
- Use Client Components only for interactive controls such as Gantt drag/drop, filters, checklists, and live execution UI.
- Use Server Actions for suitable first-party mutations and Route Handlers for explicit API/webhook/provider endpoints.
- Keep business logic in application/domain packages, not inside route files.

### Database

- PGlite is the local development/test database.
- PostgreSQL is the production database, provisioned as a managed service compatible with Vercel.
- Drizzle schema and migrations are canonical.
- Validate supported types, constraints, indexes, transactions, and migration behavior on both engines.
- Avoid vendor-specific features unless isolated behind a repository adapter and covered by tests.

### Authentication

- Local single-user authentication; no public sign-up or multi-user roles in initial scope.
- Store a strong password hash using a maintained password-hashing library (Argon2id preferred where deployment/runtime support is verified; otherwise a reviewed alternative).
- Use opaque, random session tokens stored hashed in the database; set Secure, HttpOnly, SameSite cookies and appropriate expiry/rotation.
- Rate-limit login and provide a documented password reset/recovery approach appropriate to a single-user deployment.
- Keep all private reads and writes protected on the server. UI hiding is not authorization.

### AI and agent providers

- Define provider-neutral interfaces.
- Select concrete LLM and web-search providers during implementation after evaluating API capabilities, pricing, structured output, data handling, and Vercel runtime compatibility.
- Store provider/model/version metadata per run.
- Do not bind domain logic to one vendor's message or tool schema.

### Recipe research and extraction

- Web search returns candidate sources and URLs.
- Fetch/extraction is server-side with SSRF protections, timeouts, content limits, and redirect validation.
- Respect website terms, robots directives where applicable, and copyright constraints. Store useful structured recipe data and provenance; do not assume every site permits full-text republication.
- Permit manual entry/correction when extraction is incomplete.

### Calendar

- Optional read-only provider adapter.
- Request the narrowest read scope available.
- Store only necessary busy intervals and source identifiers; avoid retaining event descriptions unless essential and explicitly justified.
- No calendar write scopes or write methods in the interface.

### Scheduling and calculations

- Use pure TypeScript services for unit conversion, quantity aggregation, dependency validation, resource constraints, and schedule generation.
- LLMs may interpret user intent and propose changes but cannot be the arithmetic or constraint authority.
- Use a Gantt UI library only after checking keyboard accessibility, licensing, bundle size, timezone support, and drag/drop behavior. Keep the schedule domain model independent of the chosen renderer.

## Environment configuration

Use validated server-only environment variables. Expected categories include:

- Database connection string / local PGlite configuration.
- Session secret and initial account bootstrap configuration.
- LLM provider credentials and model configuration.
- Web-search provider credentials.
- Calendar OAuth credentials and redirect configuration (optional).
- Public application URL and deployment environment.

Never commit `.env` files or expose server secrets through `NEXT_PUBLIC_` variables. Provide `.env.example` with placeholders only.

## Vercel deployment considerations

- Use managed PostgreSQL with connection pooling appropriate to serverless workloads.
- Do not rely on local filesystem persistence.
- Ensure agent execution is durable and compatible with function execution limits; select a queue/workflow mechanism before implementing long-running agents.
- Configure preview and production environments separately.
- Run migrations as a controlled deployment step, not on every request.
- Confirm Node.js runtime compatibility for database and provider packages.

## Recipe backlog ingestion

- Provide a provider-neutral recipe intake interface for social-media URLs, pasted text/captions, supported uploaded images/video, manual entry, and documented CSV/JSON bulk imports.
- Do not promise direct imports from a social platform until its API, authentication, permissions, terms, and media access have been validated.
- Keep extraction and transcription providers replaceable. Unsupported media or inaccessible posts fall back to manual entry/correction.
- Use server-side validation and safe URL fetching with SSRF protections. Treat all extracted content as untrusted data.

## Grocery conversion implementation

- Implement ingredient normalization, unit conversion, aggregation, and purchase rounding as pure TypeScript domain services with Zod-validated inputs/outputs.
- Store exact and estimated conversion references separately. Estimated factors must include provenance/confidence and be labeled in the UI.
- Keep source recipe quantities intact; calculate a separate purchase recommendation in the chef's preferred purchase unit.
- Avoid generic density assumptions and unverified count conversions. Add conversion fixtures and boundary tests for each supported ingredient conversion.
