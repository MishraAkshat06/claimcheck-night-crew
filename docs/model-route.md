# Model route: free open-source model for ClaimCheck

Prepared 18 Dec 2026 (overnight), after Ankit asked whether an open-source
model can be used. Short answer: yes, and the configuration is now wired so
the only remaining step is installing Ollama wherever the crew will run.

## What was verified

- The hackathon provides no API keys or models. Tirion is free in beta,
  Omega is open source, SonarQube Cloud is free for public projects, and
  model usage is the participant's own: an API key, a ChatGPT or GitHub
  Copilot sign-in, or a free local model through Ollama.
  Source: https://www.wemakedevs.org/hackathons/nightshift
- WeMakeDevs' own Night Shift walkthrough runs both of its Omega agents on
  Qwen 2.5 3B via Ollama (`ollama pull qwen2.5:3b`,
  `NIGHT_MODEL=ollama:qwen2.5:3b`).
  Source: https://www.wemakedevs.org/blogs/how-to-build-agents-that-pick-up-after-a-crash
- The installed Omega 1.5.0 packages already contain a built-in Ollama
  provider: id `ollama`, base URL `http://localhost:11434/v1`, marked
  keyless (no API key), model override env `OMEGA_OLLAMA_MODEL`. Verified in
  `node_modules/@future-agi/omega-core/dist/model-registry/builtin-providers.js`.
  So Omega needs no extra code to use a local model, only
  `OMEGA_MODEL=ollama:qwen2.5:3b`.

## Why this machine is not the obvious host

Checked 18 Dec 2026, about 2:10 AM IST: this VM has 4 CPUs and about
7.8 GB RAM with only about 0.8 GB available at check time, and no GPU.
Ollama's Linux download alone is about 1.76 GB, and Qwen 2.5 3B adds about
1.9 GB. It would probably run, slowly, but a 6-hour unattended run on a
box with under 1 GB of free RAM risks swapping or an out-of-memory kill
mid-run, which is exactly the failure the pull-the-plug test is meant to
survive gracefully, not invite. Nothing was installed overnight; that
choice is Ankit's.

## Options, in order of preference

1. **Omega crew on local Qwen 2.5 3B, Tirion on an existing sign-in.**
   The night crew's heavy work is deterministic code (evidence checks and
   verdict rules); the model only summarises and explains, so 3B is enough
   and the 6-hour run costs nothing. Tirion writing code benefits from a
   stronger model, covered by a ChatGPT or Copilot sign-in if Ankit has
   one, with no new spend.
2. **Everything local.** Free end to end, but Tirion building the whole
   project on a 3B model will be slow and error-prone. Mitigate with tiny,
   well-tested tasks.
3. **Own API key with a small budget cap.** Fastest and most reliable,
   but real spend, and a key to manage. Only if the free routes block us.

Where Ollama runs (this VM vs Ankit's laptop) matters for the 6-hour run:
the machine must stay on and awake. Decide before build day, 20 Dec.

## Ready to run

- `.env.example` now carries `OMEGA_MODEL=ollama:qwen2.5:3b`,
  `OMEGA_OLLAMA_MODEL=qwen2.5:3b`, and `OLLAMA_HOST`.
- `node scripts/model-smoke.mjs` checks Ollama is up, confirms the model
  is pulled, and runs one tiny verdict-style completion through the same
  endpoint Omega uses, printing latency. Tested 18 Dec 2026: it correctly
  reports Ollama not installed yet and prints the exact next commands.
