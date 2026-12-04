# HUMANITY 2046 — Digital Museum Backend

Backend REST API for **HUMANITY 2046**, a digital museum designed for **La Nuit de l'Info 2026**, built with **Python 3.12+**, **FastAPI**, **SQLAlchemy 2**, **PostgreSQL**, **Alembic**, and strict **Clean Architecture / SOLID** principles.

---

## 1. Project Overview & Features

**HUMANITY 2046** explores how ecological transition, universal accessibility, critical media literacy, and circular engineering shape resilient societies between 2026 and 2046.

### Core Modules
1. **Digital Museum (`/api/v1/museum`)**
   - Browse thematic categories, curated exhibitions, and innovation artifacts.
   - Full-text search and multi-criteria filtering (`category_id`, `category_slug`, `exhibition_id`, `min_year`, `max_year`, `trl_min`, `search`) with pagination.
   - Chronological 2026–2046 timeline grouped into three transition eras.
2. **IMPACT AI (`/api/v1/impact-ai`)**
   - Responsible museum copilot grounded in an audited knowledge base (`knowledge_articles`).
   - Returns cited source references (`source_name`, `source_reference`, `relevance_score`), explicit uncertainty level (`low` / `medium` / `high`) and explanation, system limitations, and actionable recommendations.
   - Ships with a **zero-key deterministic local fallback** (`LocalFallbackAIProvider`) and optional OpenAI-compatible external LLM integration (`ExternalLLMProvider`). Never exposes API keys.
3. **Human or AI? (`/api/v1/detective`)**
   - Interactive **5–8 question** critical-thinking sessions evaluating verification habits (`source_verification`, `provenance_awareness`, `skepticism_calibration`, `overreliance_avoidance`).
   - Returns immediate pedagogical feedback per answer and a reasoned final profile.
   - Includes a mandatory limitations notice: **neither humans nor automated "AI detectors" can reliably detect AI-generated content with certainty**.
4. **Break the Barriers (`/api/v1/barriers`)**
   - Accessibility mini-game score submission, mode-filtered paginated leaderboard, and achievement catalog.
   - Integrates optionally with a visitor's `visitor_code` to award Future Passport points and unlock badges automatically.
5. **Smart Sport Advisor (`/api/v1/sport-advisor`)**
   - Dynamic catalog and personalized recommendation engine for **sports socks** (`sports_socks`) and **Gravel bicycles** (`gravel_bicycle`).
   - Tailors guidance by usage, skill level, size / rider height (cm), budget tier, and circularity priority (`durability`, `repairability`, `low_carbon`), including maintenance schedules, repairability scores, replaceable parts, and second-life options.
6. **Future Passport (`/api/v1/passport`)**
   - Privacy-by-design anonymous progression tracked via a generated `visitor_code` (no names, emails, or PII stored).
   - Tracks points, rank tiers, module completion percentage, completed activities, unlocked achievements, and real-world commitments (`pledged` -> `in_progress` -> `completed`).

---

## 2. Clean Architecture & Folder Structure

Business logic is completely isolated from FastAPI, Pydantic HTTP schemas, and SQLAlchemy ORM models via dependency inversion:

- `app/domain/`: Pure Python entities, repository ABC ports, and pure domain services (`DetectiveEvaluator`, `SportMatcher`, `PassportRules`). **Zero framework or database imports.**
- `app/application/`: Use cases, input/output DTOs, and `AIProvider` port interface orchestrating domain rules and repositories.
- `app/infrastructure/`: SQLAlchemy 2 ORM models, Alembic migrations, repository implementations, idempotent seed script, and AI providers (`LocalFallbackAIProvider`, `ExternalLLMProvider`).
- `app/presentation/`: FastAPI application factory, DI wiring (`dependencies.py`), Pydantic v2 schemas, centralized exception handlers, and `/api/v1` routers.

```text
humanity2046_backend/
├── alembic/
│   ├── env.py
│   ├── script.py.mako
│   └── versions/
│       └── 20261203_0001_initial_schema.py
├── app/
│   ├── core/
│   │   ├── config.py
│   │   ├── exceptions.py
│   │   └── logging.py
│   ├── domain/
│   │   ├── entities/
│   │   ├── repositories/
│   │   └── services/
│   ├── application/
│   │   ├── dto/
│   │   ├── interfaces/
│   │   └── use_cases/
│   ├── infrastructure/
│   │   ├── ai/
│   │   ├── database/
│   │   └── repositories/
│   └── presentation/
│       ├── api/v1/
│       ├── schemas/
│       ├── dependencies.py
│       ├── error_handlers.py
│       └── main.py
├── tests/
│   ├── conftest.py
│   ├── unit/
│   └── api/
├── .env.example
├── alembic.ini
├── Dockerfile
├── docker-compose.yml
├── pyproject.toml
├── requirements.txt
└── README.md
```

---

## 3. Technologies Used

- **Python 3.12+**
- **FastAPI 0.115+** & **Uvicorn**
- **Pydantic v2** & **pydantic-settings**
- **SQLAlchemy 2.0**
- **PostgreSQL 16** (with `psycopg` v3) + local **SQLite** dev/test compatibility
- **Alembic** for schema migrations
- **HTTPX** (optional external LLM client & test client)
- **Pytest** for unit & API integration tests
- **Docker** & **Docker Compose**

---

## 4. Installation & Local Execution

### Prerequisites
- Python 3.12+
- PostgreSQL 16 (optional for quick local dev; SQLite works out of the box)

### Setup
```bash
# 1. Create and activate a virtual environment
python -m venv .venv
# Linux / macOS:
source .venv/bin/activate
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1

# 2. Install dependencies
pip install -r requirements.txt

# 3. Copy environment configuration
cp .env.example .env
```

### Run the API locally
```bash
uvicorn app.presentation.main:app --reload --host 0.0.0.0 --port 8000
```

Interactive OpenAPI documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

---

## 5. Environment Variables

| Variable | Default | Description |
|---|---|---|
| `APP_NAME` | `HUMANITY 2046 Backend` | Service display name in OpenAPI & health endpoint |
| `APP_ENV` | `development` | Environment (`development`, `test`, `staging`, `production`) |
| `APP_VERSION` | `1.0.0` | Semantic API version |
| `DEBUG` | `false` | Enable debug mode |
| `API_V1_PREFIX` | `/api/v1` | Base prefix for all v1 endpoints |
| `AUTO_SEED` | `true` | Automatically run idempotent seed data on startup |
| `CORS_ORIGINS` | `["http://localhost:3000","http://localhost:5173","http://127.0.0.1:5173"]` | Allowed CORS origins (JSON list or comma-separated) |
| `CORS_ALLOW_CREDENTIALS` | `true` | Allow credentials on CORS requests |
| `DATABASE_URL` | `sqlite:///./humanity2046.db` | SQLAlchemy DB URL (use `postgresql+psycopg://user:pass@host:5432/db` for Postgres) |
| `DATABASE_ECHO` | `false` | Log SQL statements |
| `AI_PROVIDER` | `local_fallback` | `local_fallback` or `external_llm` |
| `AI_FALLBACK_ON_ERROR` | `true` | Automatically fall back to `local_fallback` if external LLM fails |
| `AI_REQUEST_TIMEOUT_SECONDS` | `15.0` | HTTP timeout for optional external LLM calls |
| `EXTERNAL_AI_BASE_URL` | `https://api.openai.com/v1` | OpenAI-compatible base URL |
| `EXTERNAL_AI_API_KEY` | *(empty)* | Secret API key (`SecretStr`, never logged or exposed) |
| `EXTERNAL_AI_MODEL` | `gpt-4o-mini` | Target model when `AI_PROVIDER=external_llm` |
| `LOG_LEVEL` | `INFO` | Logging verbosity |

---

## 6. Database Setup & Migrations

### PostgreSQL + Alembic
```bash
export DATABASE_URL="postgresql+psycopg://humanity:humanity2046@localhost:5432/humanity2046"

# Apply schema migrations
alembic upgrade head

# Seed curated museum, KB, detective, product, and achievement data
python -m app.infrastructure.database.seed
```

### Creating a new migration
```bash
alembic revision --autogenerate -m "describe_change"
alembic upgrade head
```

---

## 7. API Endpoints & Examples

All endpoints live under `/api/v1`.

### Health
- `GET /api/v1/health`

### Digital Museum
- `GET /api/v1/museum/categories`
- `GET /api/v1/museum/exhibitions?featured=true&page=1&page_size=10`
- `GET /api/v1/museum/exhibitions/{exhibition_id}`
- `GET /api/v1/museum/innovations?search=gravel&trl_min=7&min_year=2026&max_year=2046`
- `GET /api/v1/museum/innovations/{innovation_id}`
- `GET /api/v1/museum/timeline`

Example request:
```bash
curl "http://localhost:8000/api/v1/museum/innovations?search=gravel&page=1&page_size=5"
```

### IMPACT AI
- `GET /api/v1/impact-ai/status`
- `GET /api/v1/impact-ai/knowledge-base?topic=responsible_ai`
- `POST /api/v1/impact-ai/ask`

Example request & response:
```bash
curl -X POST "http://localhost:8000/api/v1/impact-ai/ask" \
  -H "Content-Type: application/json" \
  -d '{"question": "Why should we avoid relying on AI detectors?"}'
```
```json
{
  "answer": "Empirical benchmarks consistently show that automated 'AI text or image detectors' suffer from high false-positive rates...",
  "provider_mode": "local_fallback",
  "model_used": "humanity2046-kb-retriever-v1",
  "uncertainty_level": "low",
  "uncertainty_explanation": "Low uncertainty within museum scope: strong alignment with 'Why Automated AI Detectors Cannot Be Trusted Alone'...",
  "limitations": [
    "Local fallback mode retrieves and synthesizes curated museum articles without external generative inference.",
    "2046 projections represent evidence-informed scenarios rather than guaranteed forecasts."
  ],
  "sources": [
    {
      "title": "Why Automated AI Detectors Cannot Be Trusted Alone",
      "source_name": "Civic Media Literacy Observatory",
      "source_reference": "Briefing Note #14 — Provenance Over Detection",
      "source_url": "https://humanity2046.museum.example/research/provenance-over-detection",
      "relevance_score": 0.91
    }
  ],
  "actionable_recommendations": [
    "Complete a 5–8 question Human or AI? session to practice lateral reading.",
    "Check original publication URLs, author accountability, and primary data links."
  ]
}
```

### Human or AI?
- `GET /api/v1/detective/questions`
- `POST /api/v1/detective/sessions` (`question_count`: 5..8)
- `GET /api/v1/detective/sessions/{session_id}`
- `POST /api/v1/detective/sessions/{session_id}/answers`

Example start session:
```bash
curl -X POST "http://localhost:8000/api/v1/detective/sessions" \
  -H "Content-Type: application/json" \
  -d '{"question_count": 6}'
```

### Break the Barriers
- `POST /api/v1/barriers/scores`
- `GET /api/v1/barriers/leaderboard?game_mode=accessibility_sprint&page=1&page_size=10`
- `GET /api/v1/barriers/achievements`

Example score submission:
```bash
curl -X POST "http://localhost:8000/api/v1/barriers/scores" \
  -H "Content-Type: application/json" \
  -d '{"player_alias": "Ada2046", "game_mode": "accessibility_sprint", "score": 1450, "barriers_broken": 16, "duration_seconds": 92, "accuracy_rate": 93.5}'
```

### Smart Sport Advisor
- `GET /api/v1/sport-advisor/products?category=gravel_bicycle`
- `GET /api/v1/sport-advisor/products/{product_id}`
- `POST /api/v1/sport-advisor/recommendations`

Example recommendation request:
```bash
curl -X POST "http://localhost:8000/api/v1/sport-advisor/recommendations" \
  -H "Content-Type: application/json" \
  -d '{
    "category": "gravel_bicycle",
    "usage": "bikepacking",
    "skill_level": "intermediate",
    "size": "M",
    "rider_height_cm": 178,
    "priority": "repairability"
  }'
```

### Future Passport
- `GET /api/v1/passport/commitments/templates`
- `POST /api/v1/passport/visitors`
- `GET /api/v1/passport/visitors/{visitor_code}`
- `POST /api/v1/passport/visitors/{visitor_code}/activities`
- `POST /api/v1/passport/visitors/{visitor_code}/commitments`
- `PATCH /api/v1/passport/visitors/{visitor_code}/commitments/{commitment_id}`

---

## 8. AI Architecture, Data Sent, Limitations & Fallback Mode

### Architecture
`ImpactAIUseCases` depends solely on the abstract `AIProvider` interface (`app/application/interfaces/ai_provider.py`). Concrete adapters live in `app/infrastructure/ai/`:
- **`LocalFallbackAIProvider` (default)**: Runs 100% locally with zero API keys or outbound network requests. Retrieves top-scoring entries from `KnowledgeRepository`, computes epistemic uncertainty (`low`, `medium`, `high`), attaches citations, and refuses to fabricate facts when coverage is absent.
- **`ExternalLLMProvider` (optional)**: Activated only when `AI_PROVIDER=external_llm` and `EXTERNAL_AI_API_KEY` is non-empty. Uses `httpx.Client` against an OpenAI-compatible `/chat/completions` endpoint.

### Data Sent Externally
- When `AI_PROVIDER=local_fallback` (default): **Zero data leaves the server.**
- When `AI_PROVIDER=external_llm`: Only the visitor's `question` text and the retrieved museum `KnowledgeArticle` excerpts are transmitted in the chat payload. Anonymous `visitor_code` values and database records are **never** sent to the external LLM.

### Fallback & Safety Guarantees
- If the external LLM times out, returns HTTP 4xx/5xx, or produces malformed JSON and `AI_FALLBACK_ON_ERROR=true`, the service transparently falls back to `LocalFallbackAIProvider` and notes the fallback in `limitations`.
- `EXTERNAL_AI_API_KEY` uses Pydantic `SecretStr`, is never returned by `/api/v1/impact-ai/status`, and is scrubbed by `SecretRedactingFilter` in application logs.

---

## 9. Testing Commands

```bash
# Run full unit + API integration suite
pytest

# Run only unit tests
pytest tests/unit

# Run only API integration tests
pytest tests/api
```

---

## 10. Docker Execution

Run the complete stack (PostgreSQL 16 + Alembic migrations + initial seeding + FastAPI):

```bash
docker compose up --build
```

The API will be reachable at `http://localhost:8000` (Swagger UI at `http://localhost:8000/docs`).

To tear down containers and volumes:
```bash
docker compose down -v
```

---

## 11. Security Considerations

- **No exposed secrets**: `EXTERNAL_AI_API_KEY` is stored as `SecretStr`, never included in status/error responses, and masked by log redaction filters.
- **Privacy-by-design**: Future Passport uses random pseudonymous `visitor_code` tokens (`H46-...`) and collects zero PII (no names, emails, passwords, or IP logs).
- **Input & schema validation**: Strict Pydantic v2 validation on all inputs (string bounds, numeric ranges, enum constraints) plus centralized safe error envelopes that hide internal tracebacks in HTTP 500 responses.
- **Configurable CORS**: Explicit origin allowlist via `CORS_ORIGINS` (never wildcard `*` with credentials).
- **SQL injection protection**: All database queries use SQLAlchemy 2 parameterized ORM expressions.

---

## 12. Future Improvements

- Vector/hybrid semantic embeddings (`pgvector`) for larger knowledge bases while preserving citation grounding.
- Multilingual (`fr` / `en`) localized exhibition and advisory content negotiation via `Accept-Language`.
- Signed exportable Future Passport summary badges (PDF/JSON-LD) for museum visitors.
- Rate limiting per route (`slowapi` / reverse-proxy policies) and Prometheus OpenTelemetry metrics for production traffic.
