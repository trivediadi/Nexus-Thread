# Nexus Thread

A full-stack community discussion platform built with **FastAPI**, **PostgreSQL 18 (`pgvector`)**, and the **Google Gemini API**—featuring nested comments, net-score voting, cached AI thread summarization, and semantic vector search with live Google Search grounding fallback.

## Key Features

- **Forum Core**
  - JWT-based authentication (`register`, `login`, authenticated route protection)
  - Post creation, editing, and feeds with `new`, `top`, and `hot` sorting plus `search` and `user_id` filtering
  - Nested comment threads assembled efficiently in memory with `selectinload`
  - Net-score voting for both posts and comments
- **AI & Semantic Search (`google-genai` SDK)**
  - **Cached Post Summarization:** Generates concise TL;DR summaries and `ai_tags` via `gemini-3.5-flash-lite`, persisted in PostgreSQL to avoid redundant API calls
  - **Background Vector Indexing:** Post creation queues a FastAPI `BackgroundTasks` job to generate and store 768-dimensional embeddings (`gemini-embedding-2`, `RETRIEVAL_DOCUMENT`) without slowing down the HTTP response
  - **Hybrid AI Search (`/search/ai`):** Embeds the user query (`RETRIEVAL_QUERY`), ranks the top 4 posts inside PostgreSQL using `pgvector` cosine distance, and returns either a synthesized community answer or a live **Google Search grounding** fallback
- **Containerized Backend**
  - Docker Compose orchestration with `pgvector/pgvector:pg18` and health-checked startup
  - Non-root FastAPI container running automatic Alembic migrations on boot

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2.0 (`AsyncSession` + `asyncpg`), Pydantic v2, Alembic |
| **Database** | PostgreSQL 18 with `pgvector` |
| **AI / Embeddings** | Google GenAI SDK (`gemini-3.5-flash-lite`, `gemini-embedding-2`) |
| **Auth** | JWT (`OAuth2PasswordBearer`) |
| **DevOps** | Docker, Docker Compose |
| **Frontend** | React (Vite), Tailwind CSS |

## How AI Search Works

1. When a post is created, a background task calls `index_post_embedding` to generate an embedding with `task_type="RETRIEVAL_DOCUMENT"` and save it to `posts.embedding`.
2. When a user queries `/search/ai`, the query is embedded with `task_type="RETRIEVAL_QUERY"`.
3. PostgreSQL computes cosine distance (`<=>`) across non-null embeddings, orders by closest match, and returns the top 4 rows.
4. Any post with similarity `(1.0 - distance) >= 0.65` (configurable) is passed to Gemini to synthesize a grounded community answer (`source_type: "community_posts"`).
5. If no posts clear the similarity threshold, Nexus Thread falls back to Gemini with Google Search grounding (`source_type: "google_search"`).

## Project Structure

```text
Nexus_Thread/
├── backend/
│   ├── migrations/
│   ├── app/
│   │   ├── api/v1/          # Auth, posts, comments, voting, AI search routes
│   │   ├── core/            # Database session & config
│   │   ├── models/          # SQLAlchemy models (User, Post, Comment, Vote)
│   │   ├── schemas/         # Pydantic v2 request/response schemas
│   │   └── services/        # Gemini summarization, embeddings & grounding
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── main.py
│   └── requirement.txt
├── frontend/                # React (Vite) + Tailwind CSS
├── .env.example
├── .gitignore
└── docker-compose.yml
```

## Quick Start (Docker)

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd Nexus_Thread
```

### 2. Configure environment variables

Copy both example files and fill in your values (especially `POSTGRES_PASSWORD` and `GEMINI_API_KEY`):

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

> **Note:** Docker Compose reads the root `.env` for `${POSTGRES_*}` substitution and passes `backend/.env` into the backend container. It automatically overrides `DB_CONNECTION` inside Docker to point at `db:5432`.

### 3. Build and start the stack

```bash
docker compose up --build
```

The backend will wait for PostgreSQL to pass its health check, run `alembic upgrade head`, and start Uvicorn on port `8000`.

- **Interactive API Docs (Swagger UI):** `http://localhost:8000/docs`
- **PostgreSQL (host port):** `localhost:5433`

### Useful Commands

```bash
# Run in detached mode
docker compose up -d --build

# Check resolved compose config
docker compose config

# View backend logs
docker compose logs -f backend

# Stop containers (preserves pgdata volume)
docker compose down
```

## Key API Endpoints

| Area | Endpoint | Auth Required | Description |
| :--- | :--- | :---: | :--- |
| **Auth** | `POST /user/register` | No | Register a new user account |
| **Auth** | `POST /user/login` | No | Authenticate and receive a JWT access token |
| **Auth** | `GET /user/is_auth` | Yes | Fetch the currently authenticated user |
| **Auth** | `PATCH /user/me` | Yes | Update display name |
| **Auth** | `GET /user/{user_id}` | No | Fetch a user's public profile |
| **Auth** | `POST /user/forgot-password` | No | Request a password reset email/link |
| **Auth** | `POST /user/reset-password` | No | Reset password using a one-time token |
| **Auth** | `PATCH /user/change-password` | Yes | Change password for the current user |
| **Posts** | `GET /posts/` | No | List posts (`sort_by`: `new`, `top`, `hot`; `search`, `user_id`, `skip`, `limit`) |
| **Posts** | `POST /posts/create` | Yes | Create a post & queue background vector indexing |
| **Posts** | `GET /posts/me/votes` | Yes | List the authenticated user's voted posts (`direction`: `up` \| `down`) |
| **Posts** | `GET /posts/{username}/submitted` | No | List posts submitted by a username |
| **Posts** | `GET /posts/{post_id}` | No | Fetch a single post with comment count |
| **Posts** | `PATCH /posts/{post_id}` | Yes | Edit own post (clears stale AI summary & re-indexes embedding) |
| **Posts** | `DELETE /posts/{post_id}` | Yes | Delete own post (`204 No Content`) |
| **Posts** | `POST /posts/{post_id}/vote` | Yes | Upvote, downvote, or remove vote on a post |
| **Posts** | `POST /posts/{post_id}/summarize` | Yes | Generate or return cached TL;DR and AI tags |
| **Comments** | `GET /comments/user/{user_id}` | No | List public comments authored by a user |
| **Comments** | `GET /posts/{post_id}/comments` | No | Fetch nested comment tree for a post |
| **Comments** | `POST /posts/{post_id}/comments` | Yes | Create a top-level comment or nested reply |
| **Comments** | `PATCH /posts/{post_id}/comments/{comment_id}` | Yes | Edit own comment |
| **Comments** | `DELETE /posts/{post_id}/comments/{comment_id}` | Yes | Delete own comment (`204 No Content`) |
| **Comments** | `POST /posts/{post_id}/comments/{comment_id}/vote` | Yes | Upvote, downvote, or remove vote on a comment |
| **AI** | `GET /search/ai` | No | Semantic search across posts with Google Search fallback |
| **Health** | `GET /health` | No | Database connectivity health check |

> **Swagger UI Note:** `POST /user/login` accepts a JSON body (`LoginSchema`), so when testing protected endpoints in `/docs`, paste the returned `access_token` manually into Authorize instead of submitting the OAuth2 form.

## Roadmap

- [x] Integrate the React (Vite) + Tailwind CSS frontend
- [x] Add a dedicated `GET /health` endpoint and point Dockerfile `HEALTHCHECK` to it
- [ ] Add a `pgvector` HNSW index migration for large-scale vector search
- [ ] Add rate limiting / auth protection on `GET /search/ai`
- [ ] Add automated API tests with `pytest` and GitHub Actions CI