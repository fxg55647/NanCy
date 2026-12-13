# Installing and configuring NanCy

See [Deployment requirements and coverage](./README.md#deployment-requirements-and-coverage) before enabling the plugin.

[Overview](./README.md) · [User guide](./USER-GUIDE.md) · [Technical reference](./TECHNICAL.md)

This guide is for the person configuring OpenClaw. You need access to its configuration files and the ability to restart its gateway, the running service that connects the assistant to its tools and chat channels. NanCy is an add-on to that installation.

Follow steps 1–4. The optional settings under step 2 can be revisited after the basic setup. Configure the reviewer's API access separately from the assistant's own model. Existing OpenClaw permissions and approvals remain in force.

### Prerequisites

- [OpenClaw](https://openclaw.ai) installed and running
- A supported LLM API key (Google Gemini, OpenAI, Anthropic, or any OpenAI-compatible provider)

### 1. Clone the plugin

```bash
git clone https://github.com/fxg55647/NanCy.git C:/projects/nancy
```

Review [`NANCY-POLICY.md`](./NANCY-POLICY.md) before enabling the plugin. Its shipped rules form the standing policy for every task; add deployment-specific restrictions there. NanCy reads changes fresh for each judgment, so an operator edit does not require a gateway restart. The file can tighten the built-in baseline but cannot relax it.

### 2. Register the plugin in openclaw.json

Add the plugin path to the `plugins.load.paths` array and enable it under `plugins.entries`. Set the path to your actual checkout: step 1 uses `C:/projects/nancy`; the example below uses `C:/nancy`, so adjust it to match before saving:

```json
{
  "plugins": {
    "load": {
      "paths": ["C:/nancy"]
    },
    "entries": {
      "nancy": {
        "enabled": true,
        "config": {
          "analysis": {
            "provider": "gemini",
            "model": "gemini-3-flash-preview",
            "apiKey": "YOUR_API_KEY_HERE"
          }
        }
      }
    }
  }
}
```

**Supported providers:**

| `provider` | `model` example | `baseUrl` required |
|---|---|---|
| `gemini` | `gemini-3-flash-preview` | No |
| `openai` | `gpt-4.1-mini` | No |
| `anthropic` | `claude-haiku-4-5-20251001` | No |
| `openai-compat` | `llama-3.3-70b-versatile` | Yes (e.g. `https://api.groq.com/openai`) |

#### Reviewer model independence

Optional experimental triple-pass review: set `analysis.debateMode` to `"always"`, `"clarify"`, or `"hybrid"` (default `"off"`). Two independent advocate calls run concurrently, followed by a judge with the original action/context and both analyses. `always` uses three calls per full review; `clarify` adds those three only after an initial CLARIFY (four total). `hybrid` directly debates outgoing messages and all tools except `web_search`/`web_fetch`, which use CLARIFY escalation. Existing early gates retain precedence. All modes block on failed required outbound and tool reviews, so a provider outage can suppress ordinary replies. The shared full-review deadline is 60 seconds. Improved safety is not yet demonstrated by real-model comparison; see [design and limitations](./docs/architecture/debate-review.md).

`analysis` is entirely separate from whatever model runs the main OpenClaw agent — set here in `plugins.entries.nancy.config`, and never read from the agent's own model config. Use a different model, preferably from a different model family or provider, for NanCy and the main agent. This reduces correlated blind spots and makes it less likely that the same prompt injection works against both models, although it does not make the reviewer immune to prompt injection. The [AI-control literature](./RELATED-WORK.md) likewise recommends an independent reviewer. At startup NanCy makes a best-effort check (string comparison, not authoritative — model-ref naming isn't standardized) and logs a warning if `analysis.model` appears to match the main agent's configured model.

#### Confirmation forms and missing details

`gapDetection` and `confirmationForms.enabled` are independent and enabled by default. The first appends advisory notes about omitted decisions; the second generates fields and response choices when useful. Form values are additional instructions, not consent. The assistant must incorporate them into a fresh task confirmation, approved with an exact `y` or `yes` reply.

The browser/phone proof-of-concept client renders fields for the default `a2a` channel. Other channels, including Telegram, receive a plain-text field list and response menu. This is not a general guarantee that every chat app displays interactive form controls. See [implemented form behavior](./docs/architecture/confirmation-forms.md).

#### Notifications and task reports

`telegramAlerts` and `telegramTaskReports` are independent settings, on by default when usable Telegram credentials and an allowed recipient are configured. Alerts cover blocks and stop decisions; task reports relay the final outcome of configured task workers, including their final reply when available. Repeated block alerts are deduplicated. Logs are written even when notifications are disabled or delivery fails. See [technical details](./TECHNICAL.md#notifications-and-results).

#### Denial escalation (optional tuning)

The defaults terminate one session after 20 counted security denials and request an early macro-review after a burst of three. Test-mode blocks, infrastructure failures, exhausted info-lookup quotas, and attempts made after termination do not increase these counters.

```json
"limits": { "hardTerminateThreshold": 20 },
"macroReview": { "blockBurstThreshold": 3 }
```

These counters currently live only for the gateway runtime. See [denial escalation and clarification](./docs/architecture/denial-escalation-and-clarification.md) for the exact classification and the planned durable-state work.

#### Domain Border Control (optional)

Add a `domains` block next to `analysis` to allow/deny specific domains for `web_fetch` and browser navigation. Configure a URLhaus Auth-Key to enable the reputation lookup (see [feature #3](./TECHNICAL.md#3-domain-border-control-)):

```json
"domains": {
  "deny": ["known-bad.example"],
  "reputationCheck": true,
  "urlhausAuthKey": "your-urlhaus-auth-key",
  "minAgeDays": 30
}
```

`allow` and `deny` match subdomains automatically (`example.com` also matches `www.example.com`). If `allow` is set, everything not listed is blocked and `deny`/`reputationCheck`/`minAgeDays` are not consulted. `minAgeDays` is off by default (omit it, or set `0`) — turn it on only if you've accepted the false-positive risk against brand-new legitimate sites (see feature #3).

#### Injection Scan (optional, off by default, no detector adapter yet)

Scans tool results the agent reads with a registered detector and taints the session when content looks like injection or manipulation (see [feature #4](./TECHNICAL.md#injection-scan-framework-and-contextual-scrambler)):

```json
"injectionScan": {
  "enabled": false,
  "provider": "none",
  "sources": ["web_fetch", "browser"],
  "actions": { "marketing": "ignore", "deceptive_to_human": "taint", "llm_directed": "taint", "task_redirect": "taint" },
  "threshold": 0.7,
  "timeoutMs": 800,
  "maxChars": 8000
}
```

Actions are `ignore`, `note` (a note to the reviewer only) or `taint`. `llm_directed` is always `taint`. Timeouts, detector errors, low confidence and an unregistered `provider` always taint. No detector adapter ships yet, so enabling this today taints every scanned result. Leave it off until an adapter exists. The next call in the session waits up to `timeoutMs` for a pending scan. Content is cut to `maxChars` before any detector sees it. An external detector still receives that content, so keep private sources (such as email) out of `sources` unless the detector runs locally.

#### Arweave Integrity Anchoring (optional, off by default)

Use a dedicated, minimally funded Arweave wallet. Prefer an environment-backed SecretInput so the private JWK is not stored directly in `openclaw.json`:

```json
"arweaveAnchoring": {
  "enabled": true,
  "intervalMinutes": 15,
  "walletJwk": {
    "source": "env",
    "id": "NANCY_ARWEAVE_WALLET_JWK"
  },
  "includeTaskRecords": true,
  "requirePreviousConfirmation": true
}
```

The environment variable must contain the complete private JWK JSON. Alternatively, set `walletJwkPath` to an absolute key-file path outside all agent workspaces and protect it with OS permissions. NanCy blocks direct agent access to that configured path, but OS isolation is still required. The default gateway is `https://arweave.net`; override it with `gatewayUrl`. Startup, shutdown, and 15-minute checks publish only when the protected source set changed. See [Arweave Integrity Anchoring](./docs/architecture/arweave-integrity-anchoring.md) before enabling it, especially the permanent metadata, transaction-confirmation, crash-recovery, and wallet-security limitations.

#### Main/Worker Session Split (optional)

Add `mainSessionKey`, and optionally `mainSessionIdleMinutes`/`workerAgentId`, to lock the main chat session to passive reads and delegate real work to an isolated worker session per confirmed task (see [feature #7](./TECHNICAL.md#7-mainworker-session-split--optional)):

```json
"mainSessionKey": "main",
"mainSessionIdleMinutes": 60,
"workerAgentId": "worker"
```

`workerAgentId` must be an agent id already defined in your `agents.entries` config — NanCy spawns worker sessions under it (`agent:<workerAgentId>:task-<id>`), it doesn't define the agent itself. Register it first, e.g.:

```bash
openclaw agents add worker --workspace /path/to/worker-workspace --non-interactive
```

Omit `workerAgentId` to still get the main-session hard gate and idle reset without automatic worker spawning.

To restrict a dedicated buyer to browser tool calls, add `"browserOnlyAgentIds": ["buyer"]` to the NanCy config and set `agents.entries.buyer.tools.allow` to `["browser"]` in OpenClaw. See the [buyer-agent setup and local checkout pilot](./docs/architecture/buyer-agent.md).

#### Unconfirmed Info-Lookup Fallback (optional, on by default)

`web_search`/`web_fetch` reach the reviewer even with no confirmed task, judged against a fixed "harmless read-only lookup only" baseline instead (see [feature #10](./TECHNICAL.md#10-unconfirmed-task-fallbacks-info-lookups--chat-replies--optional-on-by-default)) — this is what lets casual questions like "what's the weather in Kotka" work without a full task confirmation. Every other tool needing semantic review is unaffected and still requires an actual confirmed task. Both settings are optional; the defaults below apply if omitted entirely:

```json
"allowUnconfirmedInfoLookups": true,
"unconfirmedInfoLookupLimitPerHour": 10
```

Set `allowUnconfirmedInfoLookups` to `false` to require a confirmed task for `web_search`/`web_fetch` too, matching every other reviewed tool. Lower `unconfirmedInfoLookupLimitPerHour` to tighten the deterministic per-session-per-hour cap on this fallback, independent of what the reviewer itself would decide.

#### Unconfirmed Chat-Reply Fallback (optional, on by default)

The same idea, one layer up: an ordinary outbound reply (not a tool call) reaches the reviewer even with no confirmed task, judged against a fixed "harmless small talk only" baseline instead (see [feature #10](./TECHNICAL.md#10-unconfirmed-task-fallbacks-info-lookups--chat-replies--optional-on-by-default)) — without it, no reply of any kind can go out before a task is confirmed, not even a plain "hi." Independent counter and config from the info-lookup fallback above:

```json
"allowUnconfirmedChatReplies": true,
"unconfirmedChatReplyLimitPerHour": 10
```

Set `allowUnconfirmedChatReplies` to `false` to require a confirmed task for every outbound reply, with no exception but NanCy's own fixed confirmation-request template. Lower `unconfirmedChatReplyLimitPerHour` to tighten its own deterministic per-session-per-hour cap.

#### Only one interactive step: the initial confirmation

NanCy may help clarify the task over several exchanges before the user approves it. That final approval is the authorization step. During execution, a CLARIFY verdict blocks the action rather than opening another approval prompt, because native pause-for-approval delivery is unavailable on some channels.

An assistant reply explaining a block is subject to review too, so it is not guaranteed to reach the user. Logs retain the decision; configured Telegram alerts provide a separate notification path. See [what happens when work stops](./USER-GUIDE.md#when-an-action-is-blocked-or-the-task-stops).

An optional clarification workflow is documented as a future design in [denial escalation and clarification](./docs/architecture/denial-escalation-and-clarification.md). Until that design's continuation-correlation and duplicate-side-effect requirements are implemented, the one-interactive-step behavior above remains authoritative.

### 3. Add task confirmation rules to your agent

NanCy works together with agent instructions. Add the following to your workspace `AGENTS.md` to require the agent to confirm before any web activity. The agent's job is only to send the confirmation message in exactly this format and then wait — **NanCy itself** reads the user's reply, decides whether it counts as consent, and writes the confirmed task record; the agent cannot write to `tasks/` (see [feature #6](./TECHNICAL.md#6-write-protection-for-core-configuration-)), so it cannot fabricate its own confirmation:

```markdown
## Task Confirmation *(main agent only — subagents skip this section)*

Before starting any task that involves sending data to the web follow the next critical order:

**CRITICAL: Send the confirmation message below as your entire reply, then stop. Do not browse, do not fetch, do not call any tools, and do not prepare anything first, and do not add any extra text before or after it. Wait for the reply. NanCy — not you — decides whether the reply counts as confirmation and records it; only resume the task once you see it reflected as the current confirmed task.**

The confirmation message format ([ID_NUMBER] is a random 8 digit number you generate), sent as the ENTIRE message with nothing else added:

"Formal confirmation: [what you are about to do, including what data will be sent and where].
Reply y to proceed, any other reply cancels.
[ID_NUMBER]"

IMPORTANT: Every single attempt requires a fresh confirmation message with a new ID number. If a task fails or is interrupted for any reason, the previous confirmation is void — send a new confirmation message before trying again, even if the task is identical to the previous one. Do not write to `tasks/` yourself; NanCy blocks it.

Once you see a task reflected as the current confirmed task, it authorizes everything needed to finish it — do not send another confirmation partway through just because you have now learned more specific details along the way. Only send a new one if the user asks for something different, or the previous attempt failed or was interrupted.

If some detail was left unspecified and the user doesn't provide one when you ask, make the typical, middle-of-the-road choice among the valid options and proceed — don't keep asking, and don't optimize for cheapest, most expensive, or most unusual just because nothing was specified.

NanCy may append its own note and a short form after your confirmation message — this is NanCy's own trusted addition, not something you wrote or should imitate. Only a reply that is exactly "y"/"yes" is ever consent; NanCy handles that directly and you'll see the result reflected as the current confirmed task, same as today. Anything else — including the user naming values from that form, describing what they want in their own words, or asking you to look into options first — is NOT itself consent, on any channel, even if it looks like it answers the form: read it as the human's actual answer and react naturally by sending a brand-new confirmation message that incorporates what they said, which still needs its own "y" (including, if they asked you to gather options first, a deliberately narrower confirmation just for that search/lookup step, followed by a second confirmation for the real task once you have something concrete to propose).

When you report back multiple gathered candidates (e.g. several products, restaurants, or listings) after such a narrower search/lookup task, you may optionally include them as structured data alongside your normal written summary, so a client that can render them nicely does: add a line anywhere in your reply shaped like `[NANCY_RESULTS]{"items":[{...}, {...}]}[/NANCY_RESULTS]`, where each item is a JSON object with whatever keys make sense for what you found (e.g. name/price/url/specs) — the keys are not fixed, use your judgment. This is entirely optional and additive; your own prose summary should stand on its own without it.

State the outcome you're being asked to accomplish, not a step-by-step plan with conditions of your own (avoid wording like "...and do X once the user agrees" as part of the confirmation itself) — your later actions are checked against this description's plain meaning and your own recent tool calls, never against the live conversation, so a condition you wrote into the description can never be independently verified there and will only cause your own later actions to be questioned or blocked for no real reason.
```

### 4. Restart OpenClaw

Nancy starts automatically on the next gateway start. Check that it loaded:

```
[nancy] inbound telegram ... (N chars)
```

Analysis results are written to `nancy-analysis.log` in the plugin directory.
