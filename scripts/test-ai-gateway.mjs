// Standalone Vercel AI Gateway check. Not part of the app.
//
//   node --env-file=.env scripts/test-ai-gateway.mjs                 # picks a cheap model
//   node --env-file=.env scripts/test-ai-gateway.mjs anthropic/claude-haiku-5.5
//
// Needs AI_GATEWAY_API_KEY. Free credit needs a credit card on the Vercel team.

import { runAiRequirementChecks } from "./lib/ai-requirement-checks.mjs";

await runAiRequirementChecks({
  name: "Vercel AI Gateway",
  baseUrl: "https://ai-gateway.vercel.sh/v1",
  keyEnv: "AI_GATEWAY_API_KEY",
  candidates: [/^openai\/gpt-6-luna$/, /^anthropic\/claude-haiku-5[.-]5$/, /^openai\/gpt-5\.4-nano$/],
  invalidKey: "vck_invalid_key_for_testing",
  beforeModels: async (call) => {
    const credits = await call("/credits");
    if (credits.ok) console.log(`  ✔ Credits: ${JSON.stringify(credits.body)}`);
  },
});
