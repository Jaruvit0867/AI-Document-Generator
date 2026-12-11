# Deploying Vision Draft

## Release from main

The frontend and backend are two Vercel projects connected to the same [GitHub repository](https://github.com/Jaruvit0867/AI-Document-Generator). Both use `main` as their production branch.

| Vercel project | Root directory | Framework | Production |
| --- | --- | --- | --- |
| `ai-document-generator-backend` | `backend` | FastAPI, app object in `main.py`, dependencies in `requirements.txt` | [API](https://ai-document-generator-backend.vercel.app) · [API docs](https://ai-document-generator-backend.vercel.app/docs) |
| `ai-document-generator` | `frontend` | Next.js | [Web app](https://ai-document-generator-alpha.vercel.app) |

1. Open a pull request against `main`. Review the diff and Vercel checks, then merge and note the **merge commit SHA**.
2. Open **Deployments** in the [backend project](https://vercel.com/jaruvit0867s-projects/ai-document-generator-backend). Find the **Production** deployment for `main` and match its source commit to the merge SHA. For a frontend release, do the same in the [frontend project](https://vercel.com/jaruvit0867s-projects/ai-document-generator).
3. Wait for **Ready**. Confirm the deployment's domains include the production URL in the table. A previous deployment can keep serving that URL while the new build runs.
4. Run the [production smoke test](#production-smoke-test). Routine releases reuse the existing Neon database and Vercel environment settings.

After an environment-only change, redeploy the affected project from the intended `main` commit. The frontend embeds its public API URL at build time. [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)

## Neon database

Production uses the Neon Free project `ai-document-generator` in Singapore (`aws-ap-southeast-1`), with PostgreSQL 17 and database `doc_generator_db`. Its schema is already installed. [Neon project](https://console.neon.tech/app/projects/raspy-breeze-70904026)

**For a new, empty environment only**, create a Neon Free project and select an empty database. In **Connect**, select the intended branch and database. Use the **direct** connection for schema setup and the **pooled** connection for the running backend. Keep the TLS parameters supplied by Neon. [Neon connection guide](https://neon.com/docs/connect/connection-pooling)

**The schema script drops all six application tables with `CASCADE`. Running it against a populated database will erase application data.** In the new database's SQL Editor, first verify the database name and that the public schema has zero tables.

```sql
SELECT current_database() AS database_name,
       count(*) AS public_tables
FROM pg_tables
WHERE schemaname = 'public';
```

Run [backend/schema.sql](backend/schema.sql) once in that empty database's SQL Editor. Alternatively, from the repository root, with `NEON_DIRECT_URL` set privately to that same empty database's direct connection string, run:

```bash
psql "$NEON_DIRECT_URL" -X --set=ON_ERROR_STOP=1 --single-transaction --file=backend/schema.sql
```

The script enables the `vector` extension and creates `users`, `projects`, `documents`, `embeddings`, `chat_history`, and `diagrams`, along with their indexes and the project update trigger. An existing database can be checked with these read-only queries:

```sql
SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;
SELECT extversion FROM pg_extension WHERE extname = 'vector';
SELECT format_type(atttypid, atttypmod) AS embedding_type
FROM pg_attribute
WHERE attrelid = 'public.embeddings'::regclass AND attname = 'embedding';
```

Expect the six tables, a pgvector version, and `vector(1536)`.

## Backend settings

In the backend Vercel project's **Settings → Environment Variables**, configure the following values for **Production**. Both AI operations use the same OpenRouter key and base URL. The `OPENAI_` prefix is the variable name the existing Python client reads.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | The Neon **pooled** PostgreSQL URL for `doc_generator_db`, including TLS options |
| `SECRET_KEY` | The existing JWT signing secret. For a new environment, generate one with `python3 backend/generate_secret_key.py` and save it across deployments |
| `OPENAI_API_KEY` | The OpenRouter API key with credits and access to both models below |
| `OPENAI_BASE_URL` | `https://openrouter.ai/api/v1` |
| `OPENAI_MODEL` | `openai/gpt-6-luna` for JSON extraction and document chat |
| `OPENAI_EMBEDDING_MODEL` | `openai/text-embedding-3-small` for 1536-dimensional embeddings |
| `DEBUG` | `false` |

Keep the database URL, signing secret, and OpenRouter key in backend environment settings. The production OpenRouter key is scoped to **Production**. To exercise the full pipeline on a Preview deployment, configure Preview credentials and a test database for that environment. [OpenRouter chat model](https://openrouter.ai/openai/gpt-6-luna) · [OpenRouter embedding model](https://openrouter.ai/openai/text-embedding-3-small)

For local development, put the same variable names in the Git-ignored `backend/.env`, using development credentials. From the repo root, start FastAPI in a Python environment with the project's dependencies:

```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

## Frontend settings

Set this variable for **Production** in the frontend Vercel project:

```dotenv
NEXT_PUBLIC_API_BASE_URL=https://ai-document-generator-backend.vercel.app
```

Use the origin alone. The client appends paths such as `/auth/login` and `/projects/`. Set the value explicitly because the source code still has a legacy fallback. **Preview** has a separate setting. For local development, set the variable in `frontend/.env.local` to `http://localhost:8000` for a local backend or to the hosted API above, then restart Next.js.

## Production smoke test

1. Open the [health endpoint](https://ai-document-generator-backend.vercel.app/health). It returns a fixed status payload. Exercise the database and OpenRouter through the web app in the following steps.
2. Sign in to the [live dashboard](https://ai-document-generator-alpha.vercel.app/dashboard) with a test account. In the browser Network panel, verify the request to `/projects/` uses the production backend origin.
3. Create and open a test project. Upload a small TXT file containing a project name, requirements, and a distinctive pickup code. Select **Generate Plan**. Confirm **Proposal** displays the name and requirements from the file, then open **Diagrams** and check the four diagram types.
4. In **Chat**, ask for the pickup code without including it in the question. Verify the displayed answer matches the document. Remove the test project when finished.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Production shows the previous release | Compare the merge SHA, deployment state, and production domain in Vercel. Preview checks alone do not establish which build serves production. |
| Frontend sends requests to an unexpected API | Check the frontend variable's environment scope and redeploy the frontend. Inspect the actual request host in the browser. |
| API fails at startup | Check backend runtime logs, the required settings in `backend/config.py`, the database name in the pooled URL, and access to pgvector. |
| Upload succeeds but proposal or chat fails | Check the OpenRouter key's credits and access to both model IDs. For a newly uploaded nonempty document, inspect `embeddings_created` in the `process-embeddings` response. The database expects 1536 dimensions. |
