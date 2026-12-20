# Medieval Kingdom Simulator

Stage 1 foundation for a local, persistent medieval kingdom simulator. The API uses Express.js and plain JavaScript; the game-core package remains typed TypeScript for deterministic domain logic.

## Run locally

1. Install Node.js 20+ and run `npm install`.
2. Copy `.env.example` to `.env` if you want to customise ports or the database URL.
3. Optional PostgreSQL: install Docker Desktop, then run `npm run db:up`, `npm run db:migrate`, and `npm run db:seed`.
4. Start the services in two terminals: run `npm run dev:api` in one and `npm run dev:web` in the other.
5. Open http://localhost:5173. The API is at http://localhost:4000 and health-checks at `/api/v1/health`.

When PostgreSQL/Docker is unavailable, the API uses a deterministic in-memory campaign store so the dashboard remains playable. Database schema and migration-ready Prisma models are included for the next persistence pass.

## Verification

`npm test` runs deterministic game-core tests. `npm run build` checks the JavaScript API and builds all workspaces.

## Gemini API

Copy `.env.example` to `.env` and set `GEMINI_API_KEY` in the backend environment. The API uses Gemini automatically when the key is present, and uses the mock provider when it is absent. Test the backend integration with:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/v1/ai/test -ContentType 'application/json' -Body '{"message":"Give me a one-sentence report on the kingdom."}'
```

The key is never read by the React application or exposed through a `VITE_*` variable.

The backend also supports Groq and Ollama. Set `AI_PROVIDER` to `gemini`, `groq`, `ollama`, or `mock`. With `AI_PROVIDER=auto`, the backend chooses Gemini first, then Groq, then Ollama when the corresponding environment variables are configured.

```env
GROQ_API_KEY=your_groq_key_here
GROQ_MODEL=openai/gpt-oss-20b
OLLAMA_MODEL=your-installed-ollama-model
OLLAMA_BASE_URL=http://localhost:11434
```

Groq uses its OpenAI-compatible chat completions endpoint; Ollama uses its local `/api/chat` endpoint. citeturn2search1turn2search4turn3view0
