// Standalone Gemini API check (free tier, OpenAI-compatible endpoint). Not part of the app.
//
//   node --env-file=.env scripts/test-gemini.mjs                       # picks a free Flash model
//   node --env-file=.env scripts/test-gemini.mjs gemini-3.5-flash-lite
//
// Needs GEMINI_API_KEY (aistudio.google.com → Get API key). Free tier: no billing, but
// Google may review and use the content, so only test data is sent here.

import { runAiRequirementChecks } from "./lib/ai-requirement-checks.mjs";

await runAiRequirementChecks({
  name: "Gemini API",
  baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
  keyEnv: "GEMINI_API_KEY",
  candidates: [/^gemini-3\.8-flash$/, /^gemini-3\.5-flash-lite$/, /^gemini-3\.6-flash$/, /^gemini-helium$/],
  invalidKey: "AIzaInvalidKeyForTestingOnly000000000000",
  // Light thinking for these short tasks; dropped automatically if a model rejects it.
  extraBody: { reasoning_effort: "low" },
  // The models list returns ids like "models/gemini-3.8-flash".
  normalizeModelId: (id) => id.replace(/^models\//, ""),
});
