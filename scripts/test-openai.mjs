// Standalone OpenAI connectivity check. Not part of the app: no packages, plain fetch.
//
//   node --env-file=.env scripts/test-openai.mjs            # uses gpt-6-luna
//   node --env-file=.env scripts/test-openai.mjs gpt-5.4-nano
//
// 1. Lists models (free call): is the key valid, and which models can it use?
// 2. Sends one tiny Responses API request (a few tokens) and prints the reply and usage.
// The API key is never printed.

const API = "https://api.openai.com/v1";
const MODEL = process.argv[2] ?? process.env.OPENAI_MODEL?.trim() ?? "gpt-6-luna";
const CANDIDATES = ["gpt-6-luna", "gpt-5.4-nano", "gpt-5.4-mini", "gpt-5-nano"];

const apiKey = process.env.OPENAI_API_KEY?.trim().replace(/^"|"$/g, "");
if (!apiKey) {
  console.error("✖ OPENAI_API_KEY is not set. Run with: node --env-file=.env scripts/test-openai.mjs");
  process.exit(1);
}

const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };

/** Plain-language hint for common OpenAI error responses. */
function explain(status, code) {
  if (status === 401) return "The API key is invalid or revoked.";
  if (status === 403) return "The key's project isn't allowed to use this model or endpoint.";
  if (status === 404) return "The model doesn't exist or this account can't access it.";
  if (status === 429 && (code === "insufficient_quota" || code === "credit_balance_exhausted")) {
    return "No credit/quota on this account. Free-tier accounts can't call these models: add billing credit.";
  }
  if (status === 429) return "Rate limited. Wait a moment and try again.";
  if (status >= 500) return "OpenAI server error or overload. Try again later.";
  return "";
}

async function call(path, init) {
  const response = await fetch(`${API}${path}`, { headers, ...init });
  const requestId = response.headers.get("x-request-id");
  const body = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, requestId, body };
}

function printError(label, { status, requestId, body }) {
  const error = body.error ?? {};
  console.log(`✖ ${label} failed: HTTP ${status}${error.code ? ` (${error.code})` : ""}`);
  if (error.message) console.log(`  OpenAI says: ${error.message}`);
  const hint = explain(status, error.code);
  if (hint) console.log(`  Meaning: ${hint}`);
  if (requestId) console.log(`  Request id: ${requestId}`);
}

async function checkModels() {
  console.log("1. Checking the key (GET /v1/models)…");
  const result = await call("/models");
  if (!result.ok) {
    printError("Listing models", result);
    return false;
  }
  const ids = new Set((result.body.data ?? []).map((model) => model.id));
  console.log(`✔ Key works. ${ids.size} models visible.`);
  for (const id of CANDIDATES) console.log(`  ${ids.has(id) ? "✔" : "·"} ${id}`);
  return true;
}

async function sendRequest(withReasoning) {
  return call("/responses", {
    method: "POST",
    body: JSON.stringify({
      model: MODEL,
      input: "Reply with exactly the word: pong",
      max_output_tokens: 64,
      store: false,
      ...(withReasoning && { reasoning: { effort: "none" } }),
    }),
  });
}

async function checkResponse() {
  console.log(`\n2. Sending a tiny request to ${MODEL} (POST /v1/responses)…`);
  let result = await sendRequest(true);
  // Older models may not accept effort "none": retry once without the reasoning setting.
  if (!result.ok && result.status === 400 && /reasoning|effort/i.test(result.body.error?.message ?? "")) {
    console.log("  (model rejected reasoning effort \"none\", retrying without it)");
    result = await sendRequest(false);
  }
  if (!result.ok) {
    printError("Request", result);
    return false;
  }

  const { body } = result;
  const text = (body.output ?? [])
    .flatMap((item) => item.content ?? [])
    .filter((part) => part.type === "output_text")
    .map((part) => part.text)
    .join("")
    .trim();

  console.log(`✔ Got a response (status: ${body.status}, model: ${body.model})`);
  console.log(`  Reply: ${text ? JSON.stringify(text) : "(no visible text)"}`);
  if (body.status === "incomplete") console.log(`  Incomplete: ${body.incomplete_details?.reason}`);
  if (body.usage) {
    const { input_tokens, output_tokens, output_tokens_details } = body.usage;
    const reasoning = output_tokens_details?.reasoning_tokens ?? 0;
    console.log(`  Usage: ${input_tokens} input, ${output_tokens} output (${reasoning} reasoning) tokens`);
  }
  return true;
}

const keyOk = await checkModels();
const responseOk = keyOk && (await checkResponse());
console.log(responseOk ? "\nAll good: the app can talk to OpenAI." : "\nNot working yet: see the messages above.");
process.exit(responseOk ? 0 : 1);
