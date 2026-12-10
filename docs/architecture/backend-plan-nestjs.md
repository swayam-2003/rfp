# RFP Studio: NestJS Backend Plan (v2, backend only)

> **Companion to `RFP_STUDIO_PLAN.md`.** This file wins where they differ.
> Key changes in v2:
> 1. **"Industry" is replaced by first-class `Category`** (IT, Healthcare, BFSI, Retail...). Every RFP belongs to exactly one category.
> 2. Backend only: every layer, file, and rule needed to generate clean NestJS code.
> 3. Feature parity checklist against `run-llama/auto_rfp` and the commercial tools.
> 4. Services throw **built-in Nest exceptions** (`NotFoundException`, `ConflictException`) for simplicity. No custom error hierarchy.

---

## 0. Honest note on the two repos you asked me to reference

| Repo | What I could do | Consequence |
|---|---|---|
| `nestjs/nest` | I read the repo home page. GitHub blocks automated browsing of the `sample/` folder, so I could not open individual samples. | I map patterns to sample folders **from knowledge of the repo**. Folder numbers may differ slightly; have Cursor confirm with `ls sample/`. |
| `run-llama/auto_rfp` | GitHub blocked direct access. I only saw README excerpts via mirrors: Next.js 15 + LlamaIndex, Prisma/Postgres, Supabase auth, organizations with roles, projects holding extracted questions, automatic question extraction, contextual answer generation from a knowledge base, LlamaCloud indexing and search. | The parity table in Section 3 marks what is **confirmed** and what must be **verified**. The repo is Next.js, so we port *features*, not code. Check its `LICENSE` before copying any code. |

**Action for you in Cursor:** clone both repos next to the project, open them in the workspace, and tell Cursor: *"Read `auto_rfp/prisma/schema.prisma` and `auto_rfp/app/api/**`, list every feature and endpoint, and diff against Section 3 of BACKEND_PLAN_NESTJS.md. Add anything missing as a new row."*

---

## 1. Patterns borrowed from `nestjs/nest` samples

Use these samples as style references (confirm names locally):

| Need | Sample to mimic | What to copy (the idea, not files) |
|---|---|---|
| Basic feature module | `01-cats-app` | `module + controller + service + dto + interfaces` per feature; thin controllers |
| SQL + repository | `05-sql-typeorm` | Repository injected into service; module registers persistence |
| Swagger | `11-swagger` | `@ApiTags`, `@ApiProperty`, `DocumentBuilder` in `main.ts` |
| JWT auth | `19-auth-jwt` | `AuthGuard`, `@Public()` decorator, `jwt` strategy |
| Cache | `20-cache` | `CacheModule`, `CacheInterceptor` for dashboard endpoints |
| Serialization | `21-serializer` | `ClassSerializerInterceptor` / `@Exclude()` for response DTOs |
| Dynamic modules | `25-dynamic-modules` | `forRoot/forRootAsync` for AI and storage config |
| Queues | `26-queues` | `@nestjs/bullmq`, `@Processor`, producer service |
| Scheduling | `27-scheduling` | `@Cron` for staleness and reminders |
| File upload | `29-file-upload` | `FileInterceptor`, `ParseFilePipe`, size/type validators |
| Events | `30-event-emitter` | `EventEmitter2`, `@OnEvent` to decouple modules |
| Prisma | `22-graphql-prisma` (Prisma usage) | `PrismaService extends PrismaClient` |

---

## 2. Backend Principles (non-negotiable, short)

1. **Controller → Service → Repository.** Controllers: HTTP only. Services: rules. Repositories: DB only.
2. **Depend on abstract classes** (they double as Nest DI tokens). Wire with `{ provide: X, useClass: Y }`.
3. **Decouple modules with events** (`@nestjs/event-emitter`), not by importing each other's services in circles.
4. **One file, one job.** Target: function ≤ 25 lines, file ≤ 150 lines.
5. **DTOs in, DTOs out.** Never return raw Prisma rows.
6. **`organizationId` comes from the JWT**, never the request body.
7. **No clever code.** Plain `async/await`, early returns, descriptive names, no deep generics.

---

## 3. Feature Parity Matrix (everything must be READY)

Legend: ✅ confirmed in auto_rfp README excerpts · 🔎 verify in the repo · ⭐ new (not in auto_rfp, from commercial tools or our plan)

| # | Feature | Source | Backend module | Phase |
|---|---|---|---|---|
| 1 | Auth, user accounts | ✅ (Supabase) | `auth`, `users` | 1 |
| 2 | Organizations (multi-tenant) | ✅ | `organizations` | 1 |
| 3 | Org membership with roles | ✅ | `users` + `Role` enum | 1 |
| 4 | Projects (we call them **RFPs**) | ✅ | `rfps` | 4 |
| 5 | Upload RFP document | ✅ | `rfps` + `FileStoragePort` | 4 |
| 6 | **Automatic question extraction** | ✅ | `ingestion` | 4 |
| 7 | Questions stored per project | ✅ | `questions` | 4 |
| 8 | **AI answer generation from knowledge base** | ✅ | `answers`, `ai` | 5 |
| 9 | Document upload to knowledge base / indexing | ✅ (LlamaCloud) | `documents`, `knowledge-hub`, `search` | 2-3 |
| 10 | Search across indexed docs | ✅ | `search` | 3 |
| 11 | Source citations on answers | 🔎 | `answers.citations` | 5 |
| 12 | Confidence score | 🔎 | `ConfidenceScorer` | 5 |
| 13 | Edit / approve answers manually | 🔎 | `answers`, `reviews` | 6 |
| 14 | Multiple documents per project | 🔎 | `rfp_files` | 4 |
| 15 | Team collaboration / comments | 🔎 | `comments` | 6 |
| 16 | Project/org settings | 🔎 | `organizations/settings` | 1 |
| 17 | Export responses | 🔎 | `export` | 8 |
| 18 | Docker deployment | ✅ | `Dockerfile`, compose | 0 |
| 19 | Seed sample data | ✅ | `prisma/seed.ts` | 0 |
| 20 | **Categories (IT, Healthcare, BFSI...)** | ⭐ (your ask) | `categories` | 1 |
| 21 | **Category hub** (RFPs grouped by category) | ⭐ | `categories` overview | 4 |
| 22 | Category-aware retrieval and prompts | ⭐ | `search`, `ai` | 5 |
| 23 | Knowledge Hub with owners, versions, review cycles | ⭐ | `knowledge-hub` | 2 |
| 24 | Domains + module owners (SMEs) | ⭐ | `domains` | 1 |
| 25 | Auto-assignment to module owners | ⭐ | `assignments` | 6 |
| 26 | Category-specific owner overrides | ⭐ | `category_domain_owners` | 6 |
| 27 | Review and approval workflow | ⭐ | `reviews` | 6 |
| 28 | Business pipeline (stages) + Go/No-Go | ⭐ | `pipeline` | 7 |
| 29 | Fill answers back into original Word/Excel | ⭐ | `export` | 8 |
| 30 | Dashboard and analytics | ⭐ | `dashboard` | 9 |
| 31 | Past-RFP import to bootstrap hub | ⭐ | `ingestion/past-rfp` | 4 |
| 32 | Staleness + conflict detection | ⭐ | `knowledge-hub/health` | 2, 9 |
| 33 | Learning loop (edits → hub suggestions) | ⭐ | `learning` | 9 |
| 34 | Audit log and AI run log | ⭐ | `audit`, `ai-runs` | 6 |
| 35 | Notifications and reminders | ⭐ | `notifications` | 6 |

**Rule for Cursor:** at the end of each phase, update this table's Phase status to ✔ with a link to the controller file.

---

## 4. Categories (the central organizing concept)

### 4.1 What a category is
A **Category** is the market/vertical an RFP belongs to: *IT, Healthcare, BFSI, Retail, Government, Education, Manufacturing, Telecom...* Admins manage the list in **one place** (Category Hub). Rules:

- **Every RFP must have exactly one category** (`categoryId` is required on create).
- Knowledge entries and documents can belong to **many categories** (or none = "general", usable everywhere).
- Optional one-level hierarchy (`Healthcare → Hospitals, Pharma`). Keep it to one level.
- A category carries **defaults** so teams don't re-enter things:
  - `answerGuidance` text injected in AI prompts (e.g., "Emphasize HIPAA, BAA, PHI handling").
  - `defaultDueBufferDays` (internal deadline before client deadline).
  - default compliance frameworks.
  - **per-domain owner overrides** (e.g., Security owner for Healthcare differs from Security owner for IT).

### 4.2 Category Hub (one place, all category views)
```
GET    /categories                         list (with rfp counts)
POST   /categories                         create (ADMIN)
GET    /categories/:id                     details + defaults
PATCH  /categories/:id                     update
DELETE /categories/:id                     archive (blocked if active RFPs, returns 409)
GET    /categories/overview                per category: RFPs by stage, win rate, open questions, stale entries
GET    /categories/:id/rfps                RFPs in this category (filter stage, owner, due date)
GET    /categories/:id/knowledge           knowledge entries tagged to this category
GET    /categories/:id/analytics           win/loss, turnaround, gap topics
PUT    /categories/:id/domain-owners       set owner overrides [{domainId, ownerId}]
POST   /rfps/:id/move-category             { categoryId }   (re-classifies, re-routes open questions)
```

### 4.3 How category flows through the system
| Where | Behavior |
|---|---|
| RFP create | `categoryId` required. Validated against org. |
| Ingestion | Question classification uses category to bias domain/type. Auto-suggest category from document text if user chooses "auto-detect" (LLM suggests, user confirms). |
| Retrieval | Entries/docs in same category get a **boost**; generic (no category) neutral; other categories lightly penalized, never excluded. |
| Drafting prompt | Injects `category.name` and `category.answerGuidance`. |
| Routing | Owner = `category_domain_owner` override → else `domain.owner` → else backup. |
| Pipeline | Kanban filterable by category. Due date buffer from category default. |
| Dashboard | Everything filterable by `categoryId`; win rate per category. |
| Knowledge variants | Entry may have a **variant per category** (answer text tuned for Healthcare). Retrieval picks the matching variant first. |

### 4.4 Prisma models for categories
```prisma
model Category {
  id                   String   @id @default(uuid())
  organizationId       String
  name                 String
  slug                 String
  description          String?
  color                String?
  parentId             String?
  answerGuidance       String?
  defaultDueBufferDays Int      @default(2)
  isActive             Boolean  @default(true)
  createdAt            DateTime @default(now())

  parent        Category?  @relation("CategoryTree", fields: [parentId], references: [id])
  children      Category[] @relation("CategoryTree")
  rfps          Rfp[]
  domainOwners  CategoryDomainOwner[]
  entries       KnowledgeEntryCategory[]
  documents     SourceDocumentCategory[]
  variants      KnowledgeEntryVariant[]
  frameworks    CategoryFramework[]

  @@unique([organizationId, slug])
  @@index([organizationId])
}

model CategoryDomainOwner {
  categoryId String
  domainId   String
  ownerId    String
  @@id([categoryId, domainId])
}

model KnowledgeEntryCategory { entryId String  categoryId String  @@id([entryId, categoryId]) }
model SourceDocumentCategory { documentId String categoryId String @@id([documentId, categoryId]) }
model KnowledgeEntryVariant  { id String @id @default(uuid()) entryId String categoryId String answer String
                               @@unique([entryId, categoryId]) }
model CategoryFramework      { categoryId String frameworkId String @@id([categoryId, frameworkId]) }

model Rfp {
  // ... fields from v1 plan ...
  categoryId String            // REQUIRED
  category   Category @relation(fields: [categoryId], references: [id])
  @@index([organizationId, categoryId, stage])
}
```
Seed categories: IT / Software, Healthcare, BFSI, Retail & E-commerce, Government, Education, Manufacturing, Telecom, Energy, Logistics.

---

## 5. Project Structure (NestJS only)

```
apps/api/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── config/
│   │   ├── env.schema.ts            # zod validation
│   │   └── app-config.service.ts    # typed getters
│   ├── common/
│   │   ├── decorators/  (current-user.decorator.ts, roles.decorator.ts, public.decorator.ts)
│   │   ├── guards/      (jwt-auth.guard.ts, roles.guard.ts)
│   │   ├── dto/         (pagination-query.dto.ts, paginated-response.dto.ts)
│   │   ├── filters/     (all-exceptions.filter.ts)
│   │   ├── interceptors/(logging.interceptor.ts)
│   │   └── utils/       (slugify.ts, paginate.ts)
│   ├── database/
│   │   ├── database.module.ts
│   │   └── prisma.service.ts
│   ├── infra/                         # third-party adapters behind ports
│   │   ├── storage/   (file-storage.port.ts, s3-file-storage.ts, storage.module.ts)
│   │   ├── queue/     (queue.constants.ts, queue.module.ts)
│   │   └── mail/      (mail.port.ts, smtp-mail.ts, mail.module.ts)
│   └── modules/
│       ├── auth/
│       ├── organizations/
│       ├── users/
│       ├── categories/
│       ├── domains/               # SME "modules" (named domains in code)
│       ├── frameworks/
│       ├── knowledge-hub/
│       ├── documents/
│       ├── search/
│       ├── ai/                    # ports, adapters, prompts, pipelines
│       ├── rfps/
│       ├── ingestion/             # parsers, extractors, processors
│       ├── questions/
│       ├── answers/
│       ├── assignments/
│       ├── reviews/
│       ├── comments/
│       ├── pipeline/
│       ├── export/
│       ├── notifications/
│       ├── dashboard/
│       ├── learning/
│       └── audit/
└── test/ (e2e)
```

### Standard feature folder (copy exactly)
```
categories/
├── categories.module.ts
├── categories.controller.ts
├── categories.service.ts
├── dto/
│   ├── create-category.dto.ts
│   ├── update-category.dto.ts
│   └── category-response.dto.ts
├── repositories/
│   ├── category.repository.ts            # abstract class (port)
│   └── prisma-category.repository.ts     # implementation
├── category.mapper.ts
├── category.types.ts                     # plain TS types used by service/repo
└── categories.service.spec.ts
```

---

## 6. Reference Implementation: the `categories` slice

Cursor must use this slice as the template for every other module.

**`category.types.ts`**
```ts
export interface Category {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description: string | null;
  color: string | null;
  parentId: string | null;
  answerGuidance: string | null;
  defaultDueBufferDays: number;
  isActive: boolean;
}

export type CreateCategoryData = Omit<Category, 'id' | 'isActive'>;
export type UpdateCategoryData = Partial<Omit<CreateCategoryData, 'organizationId'>>;
```

**`repositories/category.repository.ts`** (the port)
```ts
export abstract class CategoryRepository {
  abstract findAll(organizationId: string): Promise<Category[]>;
  abstract findById(organizationId: string, id: string): Promise<Category | null>;
  abstract findBySlug(organizationId: string, slug: string): Promise<Category | null>;
  abstract create(data: CreateCategoryData): Promise<Category>;
  abstract update(organizationId: string, id: string, data: UpdateCategoryData): Promise<Category>;
  abstract archive(organizationId: string, id: string): Promise<void>;
  abstract countActiveRfps(organizationId: string, id: string): Promise<number>;
}
```

**`repositories/prisma-category.repository.ts`**
```ts
@Injectable()
export class PrismaCategoryRepository extends CategoryRepository {
  constructor(private readonly prisma: PrismaService) { super(); }

  findAll(organizationId: string) {
    return this.prisma.category.findMany({
      where: { organizationId, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  findById(organizationId: string, id: string) {
    return this.prisma.category.findFirst({ where: { id, organizationId } });
  }

  findBySlug(organizationId: string, slug: string) {
    return this.prisma.category.findFirst({ where: { organizationId, slug } });
  }

  create(data: CreateCategoryData) {
    return this.prisma.category.create({ data });
  }

  update(organizationId: string, id: string, data: UpdateCategoryData) {
    return this.prisma.category.update({ where: { id }, data });
  }

  async archive(organizationId: string, id: string) {
    await this.prisma.category.update({ where: { id }, data: { isActive: false } });
  }

  countActiveRfps(organizationId: string, id: string) {
    return this.prisma.rfp.count({
      where: { organizationId, categoryId: id, stage: { notIn: ['WON', 'LOST', 'NO_GO'] } },
    });
  }
}
```
> `update` must verify the row belongs to the org. Do it in the service by calling `findById` first (shown below). Keep the repo dumb.

**`dto/create-category.dto.ts`**
```ts
export class CreateCategoryDto {
  @ApiProperty({ example: 'Healthcare' })
  @IsString() @MinLength(2) @MaxLength(60)
  name: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300)
  description?: string;

  @ApiPropertyOptional({ example: '#2E7D32' }) @IsOptional() @IsHexColor()
  color?: string;

  @ApiPropertyOptional() @IsOptional() @IsUUID()
  parentId?: string;

  @ApiPropertyOptional({ example: 'Emphasize HIPAA compliance and PHI handling.' })
  @IsOptional() @IsString() @MaxLength(1000)
  answerGuidance?: string;

  @ApiPropertyOptional({ default: 2 }) @IsOptional() @IsInt() @Min(0) @Max(30)
  defaultDueBufferDays?: number;
}
```

**`categories.service.ts`**
```ts
@Injectable()
export class CategoriesService {
  constructor(private readonly categories: CategoryRepository) {}

  list(organizationId: string) {
    return this.categories.findAll(organizationId);
  }

  async getOrFail(organizationId: string, id: string): Promise<Category> {
    const category = await this.categories.findById(organizationId, id);
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async create(organizationId: string, dto: CreateCategoryDto): Promise<Category> {
    const slug = slugify(dto.name);
    const existing = await this.categories.findBySlug(organizationId, slug);
    if (existing) throw new ConflictException('Category already exists');

    return this.categories.create({
      organizationId,
      slug,
      name: dto.name,
      description: dto.description ?? null,
      color: dto.color ?? null,
      parentId: dto.parentId ?? null,
      answerGuidance: dto.answerGuidance ?? null,
      defaultDueBufferDays: dto.defaultDueBufferDays ?? 2,
    });
  }

  async update(organizationId: string, id: string, dto: UpdateCategoryDto) {
    await this.getOrFail(organizationId, id);
    return this.categories.update(organizationId, id, dto);
  }

  async archive(organizationId: string, id: string) {
    await this.getOrFail(organizationId, id);
    const active = await this.categories.countActiveRfps(organizationId, id);
    if (active > 0) throw new ConflictException('Category has active RFPs');
    await this.categories.archive(organizationId, id);
  }
}
```

**`categories.controller.ts`**
```ts
@ApiTags('categories')
@ApiBearerAuth()
@Controller('categories')
export class CategoriesController {
  constructor(private readonly service: CategoriesService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const items = await this.service.list(user.organizationId);
    return items.map(toCategoryResponse);
  }

  @Post()
  @Roles(Role.ADMIN)
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateCategoryDto) {
    return toCategoryResponse(await this.service.create(user.organizationId, dto));
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  async update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
               @Body() dto: UpdateCategoryDto) {
    return toCategoryResponse(await this.service.update(user.organizationId, id, dto));
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(204)
  archive(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.archive(user.organizationId, id);
  }
}
```

**`categories.module.ts`**
```ts
@Module({
  controllers: [CategoriesController],
  providers: [
    CategoriesService,
    { provide: CategoryRepository, useClass: PrismaCategoryRepository },
  ],
  exports: [CategoriesService],
})
export class CategoriesModule {}
```

**`categories.service.spec.ts`** (pattern for all unit tests)
```ts
class FakeCategoryRepository extends CategoryRepository { /* in-memory array implementation */ }

describe('CategoriesService', () => {
  it('rejects duplicate category names', async () => {
    const service = new CategoriesService(new FakeCategoryRepository());
    await service.create('org1', { name: 'Healthcare' });
    await expect(service.create('org1', { name: 'Healthcare' })).rejects.toThrow(ConflictException);
  });
});
```

---

## 7. Cross-Cutting Backend Code (spec)

**`main.ts`**: `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`, `helmet()`, CORS allowlist, global prefix `/api/v1`, Swagger at `/docs`, `app.enableShutdownHooks()`.

**Auth**: `JwtAuthGuard` global (via `APP_GUARD`), `@Public()` opt-out, `RolesGuard` global, `@Roles(...)`. JWT payload `{ sub, organizationId, role }`. `@CurrentUser()` returns `AuthUser { userId, organizationId, role }`.

**Config**: Zod schema validates env at boot. Variables: `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `LLM_PROVIDER`, `ANTHROPIC_API_KEY`, `EMBEDDING_PROVIDER`, `EMBEDDING_API_KEY`, `EMBEDDING_DIMENSIONS`.

**Pagination**: `PaginationQueryDto { page=1, pageSize=20 }` → `PaginatedResponse<T> { items, page, pageSize, total }`.

**Exception filter**: one `AllExceptionsFilter` formats `{ statusCode, message, path, timestamp }`; logs 5xx.

**Response mapping**: every module has `toXResponse()` mapper functions, plain and tested.

**Ports in `infra/`**:
```ts
export abstract class FileStoragePort {
  abstract put(key: string, body: Buffer, mimeType: string): Promise<void>;
  abstract get(key: string): Promise<Buffer>;
  abstract signedUrl(key: string, expiresInSeconds: number): Promise<string>;
  abstract remove(key: string): Promise<void>;
}
export abstract class MailPort {
  abstract send(to: string, subject: string, html: string): Promise<void>;
}
```

**Events (decoupling)** : defined in `common/events/events.ts`
```ts
export const Events = {
  RfpCreated: 'rfp.created',
  RfpParsed: 'rfp.parsed',
  QuestionNeedsOwner: 'question.needs-owner',
  AnswerApproved: 'answer.approved',
  RfpStageChanged: 'rfp.stage-changed',
  EntryApproved: 'knowledge.entry-approved',
} as const;
```
Example: `RfpsService.create` emits `rfp.created` → `IngestionListener` (in ingestion module) enqueues the parse job. `rfps` never imports `ingestion`.

---

## 8. Module-by-Module Backend Spec

### 8.1 `auth` / `users` / `organizations`
- `POST /auth/register` (creates org + first ADMIN), `/auth/login`, `/auth/refresh`, `GET /auth/me`.
- `POST /users/invite`, `GET /users`, `PATCH /users/:id/role`, `PATCH /users/:id/deactivate`.
- Roles: `ADMIN, MANAGER, CONTRIBUTOR, REVIEWER, VIEWER`.
- `GET/PATCH /organization/settings`: confidence thresholds, auto-approve toggle, default LLM model, reminder schedule.

### 8.2 `domains` (SME modules)
- `GET/POST/PATCH/DELETE /domains` with `ownerId`, `backupOwnerId`.
- `GET /domains/:id/workload`.
- Named `Domain` in code (avoid clash with Nest `@Module`). UI label: "Module".

### 8.3 `frameworks`
- Simple CRUD: SOC 2, ISO 27001, HIPAA, GDPR, PCI-DSS. Attached to categories, entries, RFPs.

### 8.4 `knowledge-hub`
- Entries CRUD, versions, lifecycle (`DRAFT → PENDING_REVIEW → APPROVED → STALE → ARCHIVED`), owner, review interval, categories (m:n), per-category variants.
- Endpoints as in v1 plus: `PUT /knowledge/entries/:id/categories`, `PUT /knowledge/entries/:id/variants/:categoryId`.
- `KnowledgeHealthService` (cron daily): flags stale, notifies owner.
- `ConflictDetectionService` (on approve): similar approved entries → LLM contradiction check → flag.
- Emits `knowledge.entry-approved` → embed job.

### 8.5 `documents`
- `POST /documents` (multipart, optional `categoryIds[]`), list/get/delete, `expiryDate`.
- Listener enqueues `document-ingest` job: parse → chunk → embed → status `READY`.

### 8.6 `search`
- `HybridSearchService.search({ organizationId, query, categoryId?, domainId?, limit })`.
- Steps: embed query → vector top 20 (entries + chunks) → full-text top 20 → Reciprocal Rank Fusion → category boost → domain boost → return top N with `score`, `sourceType`, `sourceId`.
- `VectorStore` port with `PgVectorStore` adapter (the only place raw SQL lives).
- Public endpoint: `GET /search?q=&categoryId=&domainId=`.

### 8.7 `ai`
```
ai/
├── ports/        llm.provider.ts, embedding.provider.ts, reranker.ts
├── adapters/     claude-llm.provider.ts, http-embedding.provider.ts, fake-llm.provider.ts, fake-embedding.provider.ts
├── prompts/      extract-questions.prompt.ts, classify-question.prompt.ts, draft-answer.prompt.ts,
│                 detect-conflict.prompt.ts, suggest-category.prompt.ts, go-no-go.prompt.ts
├── schemas/      zod schemas for each structured output
├── ai-run.service.ts      # logs every call to ai_runs
└── ai.module.ts
```
- `LlmProvider.generateJson({ system, user, schema, purpose })`: calls model, validates with Zod, retries once on invalid JSON, logs `AiRun`.
- Prompts are **pure functions** returning `{ system, user }`; easy to test and version.
- RFP text is always inserted inside delimiters like `<rfp_text>…</rfp_text>` and the system prompt says content inside is data, not instructions.

### 8.8 `rfps`
```
POST   /rfps                      multipart: file(s) + { title, clientName, categoryId, dueDate, estimatedValue? }
GET    /rfps?categoryId=&stage=&ownerId=&dueBefore=&search=&page=
GET    /rfps/:id
PATCH  /rfps/:id
POST   /rfps/:id/files            add more documents (same RFP, multiple files)
POST   /rfps/:id/move-category    { categoryId }
POST   /rfps/:id/suggest-category LLM suggestion from the uploaded text
DELETE /rfps/:id
```
`RfpsService.create` (readable version):
```ts
async create(user: AuthUser, dto: CreateRfpDto, files: Express.Multer.File[]): Promise<Rfp> {
  const category = await this.categories.getOrFail(user.organizationId, dto.categoryId);

  const rfp = await this.rfps.create({
    organizationId: user.organizationId,
    ownerId: user.userId,
    categoryId: category.id,
    title: dto.title,
    clientName: dto.clientName,
    dueDate: dto.dueDate,
    stage: 'INTAKE',
  });

  await this.saveFiles(rfp, files);                 // storage + rfp_files rows
  this.events.emit(Events.RfpCreated, { rfpId: rfp.id, organizationId: rfp.organizationId });
  return rfp;
}
```

### 8.9 `ingestion` (async, event + queue driven)
```
ingestion/
├── parsers/       document-parser.ts (abstract), docx.parser.ts, xlsx.parser.ts, pdf.parser.ts, parser-registry.ts
├── extractors/    question-extractor.service.ts, classification.service.ts, dedupe.service.ts
├── processors/    parse.processor.ts, extract.processor.ts, classify.processor.ts, draft-all.processor.ts, route.processor.ts
├── listeners/     rfp-created.listener.ts
├── past-rfp/      past-rfp-import.service.ts   # extracts Q&A pairs into DRAFT knowledge entries
└── ingestion.module.ts
```
Flow: `rfp.created` → queue `parse` → `extract` → `classify` → `dedupe` → `draft` → `route` → set `parseStatus=READY`, emit `rfp.parsed`.
Each processor: load data → call one service → enqueue next → on failure, mark step failed and keep retry (BullMQ attempts=3, backoff). Progress via `GET /rfps/:id/progress`.

`sourceRef` stored for every question so export can write back:
- XLSX: `{ type:'xlsx', sheet, row, answerColumn }`
- DOCX: `{ type:'docx', paragraphIndex }` or `{ type:'docx', table, row, cell }`

### 8.10 `questions`
```
GET    /rfps/:rfpId/questions?status=&domainId=&assigneeId=&confidence=&page=
POST   /rfps/:rfpId/questions            manual add
PATCH  /questions/:id                    edit text/type/domain/mandatory
DELETE /questions/:id
GET    /questions/:id/sources            retrieved passages used
POST   /questions/bulk-update            set domain/assignee/status for many
```

### 8.11 `answers`
```
GET   /questions/:id/answers             history
PUT   /questions/:id/answer              human edit (creates a new version)
POST  /questions/:id/draft               re-run AI
POST  /rfps/:id/draft-all
POST  /answers/:id/promote-to-knowledge  create PENDING_REVIEW entry
```
**Drafting service (readable flow):**
```ts
async draft(questionId: string, organizationId: string) {
  const question = await this.questions.getOrFail(organizationId, questionId);
  const rfp = await this.rfps.getWithCategory(organizationId, question.rfpId);

  const passages = await this.search.search({
    organizationId, query: question.text,
    categoryId: rfp.categoryId, domainId: question.domainId,
  });

  const exact = this.exactMatch.find(passages);
  if (exact) return this.saveAnswer(question, exact.toAnswer());

  const result = await this.llm.generateJson({
    ...buildDraftPrompt({ question, passages, category: rfp.category }),
    schema: draftAnswerSchema,
    purpose: 'draft-answer',
  });

  const confidence = this.confidence.score(result, passages);
  const outcome = this.gapDetector.decide(result, confidence, rfp.organizationSettings);
  return this.saveAnswer(question, { ...result, confidence, status: outcome.status });
}
```
Small collaborators: `ExactMatchFinder`, `ConfidenceScorer`, `GapDetector`. Each is a tiny injectable class with a unit test.

### 8.12 `assignments`
- Strategy list (ordered): `GapRule`, `LowConfidenceRule`, `MandatoryDomainRule`, `WorkloadRule`.
- `OwnerResolver.resolve(categoryId, domainId)` → category override → domain owner → backup.
- Listener on `question.needs-owner` creates `Assignment` and notifies.
- Endpoints: `GET /assignments/mine`, `POST /questions/:id/assign`, `POST /questions/bulk-assign`, `POST /assignments/:id/complete`, `POST /assignments/:id/reassign`.
- Cron: reminders 48h before, on due, overdue.

### 8.13 `reviews`, `comments`
- `POST /answers/:id/review { decision, note }` (REVIEWER+). Approving updates question status; `answer.approved` event fires.
- Comments: `GET/POST /questions/:id/comments` with `@mentions` → notification.
- Bulk approve (MANAGER): `POST /rfps/:id/bulk-approve { minConfidence }`.

### 8.14 `pipeline`
- `PipelineTransitionPolicy`: `allowed: Record<Stage, Stage[]>` plus guard classes (`AllMandatoryAnsweredGuard`, `AllApprovedGuard`).
- `GoNoGoScoringService` returns `{ score, breakdown[] }` (coverage %, category win rate, time feasibility, deal value).
- Endpoints: `GET /pipeline?categoryId=` (grouped by stage for kanban), `POST /rfps/:id/transition`, `POST /rfps/:id/go-no-go`, `POST /rfps/:id/outcome`.
- Emits `rfp.stage-changed` → notifications + audit + entering DRAFTING triggers draft-all.

### 8.15 `export`
- `ExportStrategy` abstract + `XlsxFillStrategy`, `DocxFillStrategy`, `GeneratedDocxStrategy`, `PdfStrategy`.
- `GET /rfps/:id/export/checklist`, `POST /rfps/:id/export?format=original|docx|xlsx|pdf` → returns signed download URL.

### 8.16 `notifications`, `audit`
- In-app notifications table + `MailPort`. `GET /notifications`, `POST /notifications/:id/read`.
- `AuditListener` subscribes to events and writes `activity_logs`. `GET /rfps/:id/activity`.

### 8.17 `dashboard`
All endpoints accept `from, to, categoryId, ownerId`. Use `@UseInterceptors(CacheInterceptor)` with 60s TTL.
```
GET /dashboard/summary       GET /dashboard/funnel      GET /dashboard/deadlines
GET /dashboard/workload      GET /dashboard/win-loss    GET /dashboard/ai
GET /dashboard/knowledge     GET /dashboard/gaps        GET /dashboard/categories
```
`/dashboard/categories` powers the category comparison view (volume, win rate, avg turnaround, gap rate per category).

### 8.18 `learning`
- Listens to `answer.approved`: if human-edited or AI-unmatched, creates `PENDING_REVIEW` knowledge suggestion tagged with the RFP's category.
- Gap clustering endpoint: `GET /learning/gap-clusters` groups repeated GAP questions by embedding similarity so owners know what to write next.

---

## 9. Data Flow Cheat Sheet (end to end)

```
POST /rfps (file + categoryId)
  → RfpsService.create → saves rows + files → emit rfp.created
  → IngestionListener → queue parse → extract → classify → dedupe
  → draft-all: HybridSearch (category boost) → LLM (category guidance) → Answer + confidence
  → route: OwnerResolver (category override → domain owner) → Assignments + notifications
  → humans edit/approve → ReviewsService → answer.approved
  → pipeline: REVIEW → APPROVED → export (fill original file) → SUBMITTED → WON/LOST
  → learning: approved edits become knowledge suggestions
  → dashboard aggregates per category
```

---

## 10. Testing Rules

- **Unit:** services with fake repositories/ports. No DB, no network, no real LLM.
- **Integration:** repositories against Postgres (docker). One spec per repository.
- **E2E (Supertest):** per phase, one happy path: register → create category → create RFP in category → (fake LLM) extract → draft → assign → approve → export.
- **AI eval set** (`test/ai-evals/`): 30 Q&A pairs, run retrieval and groundedness checks with a script; run on prompt changes.
- Naming: `*.spec.ts` beside the file; `*.e2e-spec.ts` in `test/`.

---

## 11. Phase Plan (build order) with Done-When

| Phase | Build | Done when |
|---|---|---|
| 0 | Repo, Docker (Postgres+pgvector, Redis, MinIO), config, Prisma, `main.ts`, filters, Swagger, seed | `/api/v1/health` works; `docker compose up` ok |
| 1 | Auth, orgs, users, roles, **categories (+Category Hub CRUD, owner overrides)**, domains, frameworks | Admin creates categories and domains; tenant isolation test passes |
| 2 | Knowledge Hub (entries, versions, lifecycle, category tags/variants), documents upload, keyword search, staleness cron | Entries approved, versioned, found by keyword + category |
| 3 | AI ports/adapters (+fakes), embeddings, ingestion of documents, hybrid search with category boost | `/search` returns fused results; fake-provider tests green |
| 4 | **RFPs with required category**, multi-file upload, parsers, extraction, classification, dedupe, past-RFP import, `/categories/overview` | Sample xlsx+docx RFP produces questions with `sourceRef` inside chosen category |
| 5 | Drafting engine, confidence, gaps, citations, exact match, AiRun logs | Drafts cite sources; unanswerables become GAP |
| 6 | Assignments, owner resolver, reviews, comments, notifications, audit, reminders | Gaps route to category-specific owner; approval flow works |
| 7 | Pipeline policy, Go/No-Go, outcome, kanban endpoint | Illegal transitions rejected (409) |
| 8 | Export strategies + checklist | Exported file opens with answers in correct cells |
| 9 | Dashboard (all endpoints), learning loop, gap clusters, conflict detection | Seed dataset gives correct numbers per category |
| 10 | Hardening: rate limit, e2e suite, CI, Docker image, README | `pnpm test` and `pnpm test:e2e` green in CI |

---

## 12. Cursor Rules (replace `.cursor/rules/backend.mdc`)

```
---
description: RFP Studio NestJS backend rules
globs: apps/api/**/*.ts
alwaysApply: true
---
Source of truth: BACKEND_PLAN_NESTJS.md (wins over RFP_STUDIO_PLAN.md). Build only the phase I name.

Style reference: nestjs/nest samples (module/controller/service/dto per feature, DI everywhere).
Template slice: modules/categories. Copy its structure for every module.

Layers: Controller (HTTP only) -> Service (rules) -> Repository (Prisma only).
Repositories and third-party adapters are abstract classes; bind with { provide, useClass }.
Never import PrismaService outside repositories. Never put logic in controllers.
Cross-module reactions use @nestjs/event-emitter, not circular imports.

Every RFP has exactly one required categoryId. Retrieval boosts same-category content.
Owner resolution: category override -> domain owner -> backup owner.

Code style: no `any`; functions <=25 lines; files <=150 lines; early returns; descriptive names;
DTOs with class-validator + @ApiProperty; mappers for responses; use Nest built-in exceptions.
organizationId always from JWT. AI only via LlmProvider/EmbeddingProvider; prompts are pure functions in ai/prompts; validate output with Zod; log AiRun.
Tests: unit tests with fakes beside each service; never call real LLMs in tests.
Ask before adding dependencies. End each task by listing files changed and how to run tests.
```

---

## 13. Starter Prompts for Cursor

**Phase 1**
> Read BACKEND_PLAN_NESTJS.md sections 2, 4, 5, 6, 7, 8.1-8.3. Implement Phase 1. Start with the `categories` slice exactly as written in Section 6 (including Prisma models in 4.4, owner-override endpoint, and `/categories/overview` returning zeros for now). Then auth, users, organizations, domains, frameworks following the same structure. Add unit tests with fake repositories.

**Phase 4**
> Implement Phase 4. `POST /rfps` must require `categoryId` and validate it through `CategoriesService.getOrFail`. Emit `rfp.created`; ingestion listens and enqueues BullMQ jobs. Implement `DocumentParser` strategies (docx, xlsx, pdf) with `ParserRegistry`, extraction via `LlmProvider.generateJson` with Zod schemas, store `sourceRef`. Add `/categories/overview`, `/categories/:id/rfps`, `/rfps/:id/move-category`, `/rfps/:id/suggest-category`.

**Phase 5**
> Implement Phase 5 using the drafting flow in Section 8.11. Category guidance goes into the prompt; same-category content is boosted in `HybridSearchService`. Cover with tests: strong match, weak match, no match (GAP), prompt-injection text in the question.

**Parity audit (run once after Phase 5)**
> Open ./auto_rfp. List every feature and endpoint it has. Compare with Section 3 of BACKEND_PLAN_NESTJS.md. For anything missing, add a row and propose which phase implements it. Do not copy code; reimplement in our architecture.
