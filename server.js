import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static("public"));

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function buildPrompt(payload) {
  const {
    tasks,
    today,
    dayOfWeek,
    timeWindow,
    focusMinutes,
    breakMinutes,
    mode
  } = payload;

  return `You are a prioritization assistant for ADHD support.\n\nToday is ${today} (${dayOfWeek}).\nThe user prefers focus blocks of ${focusMinutes} minutes with ${breakMinutes} minute breaks, scheduled within ${timeWindow.start}–${timeWindow.end}.\n\nYour job:\n1) Estimate duration (in minutes) for each task.\n2) Prioritize tasks based on urgency, importance, dependencies, energy match, and quick wins.\n3) Create a realistic schedule for today only, using focus blocks and breaks.\n4) Provide one clear “next action” for the top task (a small first step).\n\nUser tasks (JSON):\n${JSON.stringify(tasks, null, 2)}\n\nReturn only the JSON schema requested.`;
}

app.post("/api/prioritize", async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: "Missing OPENAI_API_KEY" });
    }

    const payload = req.body;
    if (!payload || !Array.isArray(payload.tasks) || payload.tasks.length === 0) {
      return res.status(400).json({ error: "No tasks provided" });
    }

    const prompt = buildPrompt(payload);

    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      input: [
        { role: "system", content: "You produce accurate, practical scheduling advice and strictly follow the JSON schema." },
        { role: "user", content: prompt }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "prioritization",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              ranked: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    id: { type: "string" },
                    title: { type: "string" },
                    estimate_minutes: { type: "number" },
                    priority_score: { type: "number" },
                    reason: { type: "string" }
                  },
                  required: ["id", "title", "estimate_minutes", "priority_score", "reason"]
                }
              },
              schedule: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    start: { type: "string" },
                    end: { type: "string" },
                    title: { type: "string" }
                  },
                  required: ["start", "end", "title"]
                }
              },
              one_thing: {
                type: "object",
                additionalProperties: false,
                properties: {
                  id: { type: "string" },
                  title: { type: "string" },
                  first_step: { type: "string" }
                },
                required: ["id", "title", "first_step"]
              }
            },
            required: ["ranked", "schedule", "one_thing"]
          }
        }
      }
    });

    const text = response.output_text?.trim();
    if (!text) {
      return res.status(500).json({ error: "No output from model" });
    }

    const data = JSON.parse(text);

    if (payload.mode === "one") {
      return res.json({ one_thing: data.one_thing });
    }

    res.json(data);
  } catch (err) {
    const message = err?.message || "Unknown error";
    res.status(500).json({ error: message });
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
