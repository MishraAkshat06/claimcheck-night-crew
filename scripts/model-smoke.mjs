// Model smoke test for ClaimCheck Night Crew.
// Checks that a local Ollama server is up, lists installed models, and runs
// one tiny chat completion through the OpenAI-compatible endpoint that
// Omega's built-in "ollama" provider uses (http://localhost:11434/v1).
// No API key is needed: Omega marks the Ollama provider keyless.
//
// Usage: node scripts/model-smoke.mjs [model]
// Default model: $OMEGA_OLLAMA_MODEL or qwen2.5:3b

const host = process.env.OLLAMA_HOST ?? "http://localhost:11434";
const model = process.argv[2] ?? process.env.OMEGA_OLLAMA_MODEL ?? "qwen2.5:3b";

async function getJson(path) {
  const res = await fetch(`${host}${path}`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`${path} returned HTTP ${res.status}`);
  return res.json();
}

try {
  const tags = await getJson("/api/tags");
  const names = (tags.models ?? []).map((m) => m.name);
  console.log(`Ollama is up at ${host}. Installed models: ${names.join(", ") || "(none)"}`);
  if (!names.some((n) => n === model || n.startsWith(`${model}:`))) {
    console.log(`Model ${model} is not installed yet. Run: ollama pull ${model}`);
    process.exit(2);
  }
} catch (err) {
  console.log(`Ollama is not reachable at ${host} (${err.message}).`);
  console.log("Install Ollama, start it, then pull the model:");
  console.log(`  ollama pull ${model}`);
  console.log("Then re-run: node scripts/model-smoke.mjs");
  process.exit(1);
}

const started = Date.now();
const res = await fetch(`${host}/v1/chat/completions`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    model,
    messages: [
      {
        role: "user",
        content:
          "Reply with exactly one word, CLAIMABLE, TAKEN, or ABSTAIN. " +
          "Evidence: an open issue, no comments, no assignee, no linked or keyword-matched PRs, no duplicates.",
      },
    ],
    temperature: 0,
    max_tokens: 8,
  }),
  signal: AbortSignal.timeout(120000),
});
if (!res.ok) {
  console.log(`Chat completion failed: HTTP ${res.status} ${await res.text()}`);
  process.exit(3);
}
const body = await res.json();
const reply = body.choices?.[0]?.message?.content?.trim() ?? "(empty)";
console.log(`Model ${model} replied "${reply}" in ${Date.now() - started} ms.`);
console.log("Free local model route works. Omega config: OMEGA_MODEL=ollama:" + model);
