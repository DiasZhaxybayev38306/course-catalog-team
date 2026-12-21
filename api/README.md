# api

The backend of Course Catalog.
- **Framework:** FastAPI with REST, GraphQL (Strawberry) and a WebSocket channel.
- **Data:** SQLAlchemy 2 on PostgreSQL 18 with pgvector; Alembic migrations.
- **Sign-in:** JWT tokens; passwords are stored as Argon2id hashes.

The project normally runs with Docker Compose from the repository root (see the
[main README](../README.md)). This page is for working on the API directly.

## Code layout

| File | Purpose |
|------|---------|
| `main.py` | creates the application: routers, CORS, error handlers, GraphQL at `/graphql` |
| `config.py` | reads the settings from `../.env`, then from `.env`; stops at start if `SECRET_KEY` is missing or too short |
| `services.py` | the business rules: registration, enrollment, courses, lessons, progress, certificates. REST and GraphQL call the same functions, and this layer knows nothing about HTTP |
| `routes/` | thin REST routes: validate the request, call a service, build the response |
| `graphql_api.py` | GraphQL types, permission checks and DataLoaders against N+1 |
| `auth.py`, `security.py` | the current user from the token, role checks, password hashing, token creation |
| `problem.py`, `errors.py` | every error as `application/problem+json` (RFC 9457) |
| `ratelimit.py` | the limits on sign-in attempts and AI requests, counted in the `rate_events` table |
| `ai.py` | the AI client: `mock` (a hashed bag of words) or `live` (an OpenAI-compatible API), with timeouts and logging |
| `assistant.py`, `prompts/` | embeddings, search by meaning, recommendations and answers from the catalog; the system prompts as files |
| `reindex.py` | computes missing and outdated course embeddings; runs at every container start |
| `realtime.py`, `routes/ws.py` | one-time WebSocket tickets and the hub that broadcasts live events |
| `videos.py` | streaming video upload with a signature check, random file names, deletion |
| `certificate_pdf.py` | draws the completion certificate as a PDF (fpdf2, the DejaVu font for any alphabet) |
| `models.py`, `db.py`, `alembic/` | tables, constraints and migrations |
| `seed.py`, `seed/sample.mp4` | the demo data in development, or only the first administrator in production; idempotent |
| `counter.py` | the `X-SQL-Queries` header used by the N+1 checks |

## Startup inside the container

`entrypoint.sh` runs four steps in order:
1. `alembic upgrade head` applies the migrations.
2. `seed.py` loads the demo data. A repeated run adds nothing.
3. `reindex.py` updates the course embeddings.
4. uvicorn starts in a single process.

The process runs as a user without root rights, and the videos are kept in the
volume mounted at `VIDEO_DIR` (`/data/videos`).

## Running without Docker

You need Python 3.13 and PostgreSQL 18 with the pgvector extension. Use either the
database from Compose, with its port published, or a local server with its own role
and database.

```bash
python -m venv ../.venv
../.venv/Scripts/activate            # macOS/Linux: source ../.venv/bin/activate
pip install -r requirements-dev.txt
```

The settings come from `../.env` (the root copy of `.env.example`) and then from
`api/.env`, whose values take priority. Put the local differences in `api/.env`:

```bash
DATABASE_URL=postgresql+psycopg://catalog:catalog-dev-password@localhost:5432/course_catalog
VIDEO_DIR=./data/videos
```

Then run:

```bash
alembic upgrade head     # create or update the schema
python seed.py           # demo data; a second run changes nothing
python reindex.py        # course embeddings for search and the assistant
fastapi dev main.py      # http://localhost:8000/docs
```

## Before a commit

```bash
ruff check .                  # lint; the rules are in ruff.toml
alembic check                 # the models and the migrations agree
python ../check_all.py        # the end-to-end checks against a running stack
```

Change the schema only with a new migration:
`alembic revision --autogenerate -m "..."`. Autogenerate does not detect CHECK
constraints, so add them to the migration by hand. Constraint names follow the
naming convention in `db.py`.
