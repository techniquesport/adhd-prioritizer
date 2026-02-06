# ADHD Prioritizer

Web app that uses OpenAI to rank tasks, estimate time, create a today-only schedule, and provide a "One Thing Now" next step.

## Run locally

```bash
npm install
cp .env.example .env
# add OPENAI_API_KEY in .env
npm run dev
```

Open http://localhost:3000

## Deploy on Render

1. Create a new Web Service in Render.
2. Connect this GitHub repo.
3. Render will detect `render.yaml` and set it up.
4. Add `OPENAI_API_KEY` in Render environment variables.

That is it.
