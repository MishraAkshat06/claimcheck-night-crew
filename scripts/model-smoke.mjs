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

// Neutralize externally-supplied values before they reach the log (Sonar
// rule jssecurity:S5145, "Log Injection"). Converts the value to a string,
// replaces CR, LF and every other control character (U+0000-U+001F, U+007F)
// with a space so attacker-controlled input cannot forge log lines, and caps
// very long values.
const MAX_LOG_LEN = 500;
function sanitizeForLog(value) {
  let str;
  try {
    str = String(value);
  } catch {
    return "[unstringifiable]";
  }
  str = str.replace(/[\u0000-\u001f\u007f]/g, " ");
  if (str.length > MAX_LOG_LEN) {
    str = `${str.slice(0, MAX_LOG_LEN - 3)}...`;
  }
  return str;
}

async function getJson(path) {
  const res = await fetch(`${host}${path}`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`${path} returned HTTP ${res.status}`);
  return res.json();
}

try {
  const tags = await getJson("/api/tags");
  const names = (tags.models ?? []).map((m) => m.name);
  console.log(`Ollama is up at ${sanitizeForLog(host)}. Installed models: ${sanitizeForLog(names.join(", ") || "(none)")}`);
  if (!names.some((n) => n === model || n.startsWith(`${model}:`))) {
    console.log(`Model ${sanitizeForLog(model)} is not installed yet. Run: ollama pull ${sanitizeForLog(model)}`);
    process.exit(2);
  }
} catch (err) {
  console.log(`Ollama is not reachable at ${sanitizeForLog(host)} (${sanitizeForLog(err.message)}).`);
  console.log("Install Ollama, start it, then pull the model:");
  console.log(`  ollama pull ${sanitizeForLog(model)}`);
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
  console.log(`Chat completion failed: HTTP ${sanitizeForLog(res.status)} ${sanitizeForLog(await res.text())}`);
  process.exit(3);
}
const body = await res.json();
const reply = body.choices?.[0]?.message?.content?.trim() ?? "(empty)";
console.log(`Model ${sanitizeForLog(model)} replied "${sanitizeForLog(reply)}" in ${Date.now() - started} ms.`);
console.log("Free local model route works. Omega config: OMEGA_MODEL=ollama:" + sanitizeForLog(model));
