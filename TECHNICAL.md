# How NanCy works

[Overview](./README.md) · [User guide](./USER-GUIDE.md) · [Installation and configuration](./INSTALLATION.md)

The features below describe the current implementation in `src/`. Optional settings and defaults are called out explicitly. Experimental review and planned extensions follow in [Roadmap and experimental features](#roadmap-and-experimental-features).

### 1. Stateless Security Interruption Layer (SSIL) ✅

Each action selected for semantic checking gets a fresh review against the confirmed task and standing policy.

The default reviewer uses a one-shot LLM request with no persisted conversation of its own. It receives bounded recent activity; historical payload bodies, values, patches, and raw reasoning text are omitted. A small explicit set of passive reads skips semantic review. Sensitive credential-path reads, all `exec` calls, and unknown extension tools go to review.

Ordinary outbound messages are reviewed through `message_sending` as well as tool calls through `before_tool_call`. This covers channel deliveries that do not appear as a distinct tool invocation.

Required review failures and invalid verdicts block the proposed action or message. A CLARIFY verdict also blocks: execution does not pause for another approval, because native approval delivery is unavailable on some channels. Blocking one action does not itself terminate the task; the separate escalation rules in feature #8 govern termination.

Stateless describes the review conversation. NanCy still maintains session state, task confirmations, counters, and bounded recent history.

### 2. Intent Confirmation & Gap Detection ✅

Likely missing decisions become visible before you confirm the task. Gap detection can surface an omitted budget, quantity, deadline, or recipient; it does not resolve every ambiguity.

The agent only *asks*; NanCy *decides*. Per the `AGENTS.md` snippet in [Getting Started §3](./INSTALLATION.md#3-add-task-confirmation-rules-to-your-agent), the agent sends a formatted confirmation request and then waits — it does not write anything. Before sending, NanCy requires the configured reviewer to check the agent-chosen description and destination, so the fixed wrapper cannot become a channel for unrelated secrets; without `analysis`, the confirmation is blocked. NanCy correlates the request with the user's exact `y`/`yes` reply in the same session and, where the channel supplies them, the recipient, channel, and reply-to identity. It writes `tasks/<id>.json` itself only after that match; another reply, expiry, delivery failure, identity mismatch, or duplicate task ID grants nothing. The agent cannot write to `tasks/` directly (blocked, see #6), so it cannot fabricate its own confirmation record. A confirmed task expires four hours after confirmation. A request that only near-misses the fixed template or has an empty description is rejected outright.

**Gap detection** (advisory, on by default): after the required security review accepts a well-formed, non-empty confirmation, a separate advisory one-shot LLM check looks for concrete decision points that plausibly matter for *this specific task* but were left for the worker to decide on its own — a price ceiling, a delivery deadline, quantity, compatibility, the exact recipient. Detected gaps are appended as a clearly separate, NanCy-attributed note after the agent's own unmodified message, so the human sees them before replying `y`. Failure of this advisory second check leaves an already safety-reviewed confirmation unmodified; missing or failed required security analysis still blocks it. See [`docs/architecture/gap-detection.md`](./docs/architecture/gap-detection.md) for the design rationale and known limitations, and set `gapDetection: false` to disable only the advisory check.

#### Confirmation forms: current implementation

`confirmationForms.enabled` defaults to true and is independent of `gapDetection`. A separate model call proposes a small form when useful. The model chooses field purposes; code maps those to supported number/range/date/text/boolean types. Select/multiselect authorization fields are not implemented. The default structured rendering channel is `a2a`; other channels receive text fields and a response menu.

Submitting field values, choosing a response mode, or asking to gather candidates does not grant authorization. The assistant uses that input to propose a fresh confirmation; only the correlated exact `y`/`yes` reply grants the task. A failed advisory form-generation call leaves the security-reviewed request without that form. See [confirmation forms](./docs/architecture/confirmation-forms.md) and [the user workflow](./USER-GUIDE.md#fill-in-the-missing-details).

### 3. Domain Border Control ✅

Keep supported web destinations within configured domain boundaries, independently of model judgment.

Before every `web_fetch` or browser action that carries a URL (e.g. `navigate`), NanCy checks the target host — independent of the LLM analysis, so this still works even without `analysis` configured:

- If `domains.allow` is set, only those domains (and their subdomains) may be reached; everything else is blocked.
- Otherwise, if `domains.deny` is set, listed domains (and their subdomains) are blocked.
- Otherwise, when `domains.urlhausAuthKey` is configured, the host is looked up against **[URLhaus](https://urlhaus.abuse.ch/)** (abuse.ch) and blocked if flagged. URLhaus requires this Auth-Key; without it NanCy disables the reputation lookup and emits a startup warning. API and network failures leave reputation unknown rather than caching the host as clean; intent-alignment analysis (#1) still runs afterward as a separate required layer.
- Optionally (`domains.minAgeDays`, off by default): the domain's registration age, via a free [RDAP](https://about.rdap.org/) lookup. URLhaus only knows about hosts already tied to *known* malware — a domain registered yesterday purely for one targeted attack won't be listed there yet. Age is a different, complementary signal for exactly that case. It's off by default because it's a real false-positive risk (legitimate new sites exist) that reputationCheck mostly isn't — an explicit opt-in for operators who want that trade-off. It also fails open on unresolvable/privacy-redacted records, and its TLD-suffix handling is simplified (see the code comment), so it under-covers multi-part suffixes like `.co.uk` rather than over-blocking.

There is no network-level interception or process kill — like every other NanCy block, this refuses the tool call itself with a reason, before it runs. See [Getting Started](./INSTALLATION.md#domain-border-control-optional) for configuration.

### 4. Input minimization and early checks ✅

Reject clearly unauthorized actions before sending their full content to the reviewer.

NanCy first applies deterministic session, authorization, protected-path, main/cron, and domain gates. Where destination metadata can be separated from content, it performs a metadata-only preflight. Rolling reviewer history omits old payload bodies and raw reasoning text. The provider's system-instruction field sets the reviewer's role above the user-message payload, and review prompts label task descriptions, page snapshots, histories, messages, and tool parameters as data.

These are current controls. A dedicated Contextual Scrambler and usable injection detector remain [roadmap work](#injection-scan-framework-and-contextual-scrambler).

### 5. Browser context and destination checks ✅

Check the page and destination before entering a value.

Before a browser-interact action (click, fill, submit, etc.), NanCy fetches a text snapshot of the current page and includes it as context in the same general intent-analysis prompt used for every tool call (see #1) — so the analysis model receives a bounded view of the page before deciding, when a snapshot is available. This is not a dedicated, element-level parse of the underlying HTML to verify a specific element's true function; it's the same page-level context mechanism applied to browser actions.

For `fill`/`type`/`select` specifically — the browser commands whose params carry the actual value being written into the page — NanCy runs a **context-only pre-check first**: the page snapshot and the confirmed task, but not the value itself. If that already fails (wrong site, an unrelated or phishing-like form), NanCy blocks right there — the value being typed is never included in any prompt sent to the analysis LLM. Only once the destination passes does the full check (value included) run, same as before. This catches "wrong form entirely" without ever exposing what was about to be typed into it, at the cost of one extra LLM call for these three commands. It doesn't fully protect multi-field forms — a snapshot taken before the *second* field's fill can already reflect the first field's value rendered back into the page — so this pre-check is not a mechanism for keeping credentials out of all reviewer prompts or page snapshots.

### 6. Write-Protection for Core Configuration ✅

Keep the task record and supervision configuration outside the agent’s direct write authority.

NanCy actively blocks any `write`, `edit`, or `apply_patch` tool call whose target path resolves to `AGENTS.md`, `IDENTITY.md`, `MEMORY.md`, `NANCY-POLICY.md`, NanCy's own `src/` directory / `openclaw.plugin.json`, or anywhere under `tasks/` (now written exclusively by NanCy itself, see #2) — this block is unconditional and does not depend on the LLM analysis being configured or correct. Separately, at startup NanCy also audits whether the individual protected files are OS-writable and warns if they are (`chmod`-level protection is still recommended as defense in depth, since the audit only warns and doesn't itself change file permissions).

### 7. Main/Worker Session Split ✅ (optional)

Give each confirmed task its own execution context while keeping the main chat passive.

When `mainSessionKey` is configured, that session is locked to passive reads. State-changing tools, shell execution, and interactive browser actions are blocked outright, independent of LLM analysis. Cron-triggered sessions receive the same default-deny gate automatically, even when their session key differs from `mainSessionKey`.

With `workerAgentId` also configured, NanCy spawns a dedicated worker session (`agent:<workerAgentId>:task-<id>`) for a confirmed task and attempts to delete its session after a confirmed completion or error, reducing execution-context carry-over between tasks. A wait timeout alone does not delete a worker: NanCy retries the wait and leaves an unfinished run in place after the wait budget is exhausted. Authorization retains its own expiry. Cleanup removes the session with `deleteTranscript: false`; it does not promise to erase the transcript. The main session is reset after `mainSessionIdleMinutes` of inactivity (default 60). Without `mainSessionKey`, the main-chat split is disabled; cron-triggered runs remain gated. See [configuration](./INSTALLATION.md#mainworker-session-split-optional).

### 8. Behavioral Review & Session Termination ✅

Catch patterns across recent actions and put a code-enforced ceiling on repeated security denials.

By default every 10 tool calls (configurable via `macroReview` — fixed interval, or a randomized one redrawn after each review so the cadence can't be timed around), NanCy runs a separate, session-level review over the recent call history — looking for *patterns* a single-call verdict can't see: loops, slow privilege escalation, repeated blocked attempts, a sustained attempt to bypass NanCy's own checks. Three counted security denials in a burst request an early review by default. Reviews are serialized per session; requests arriving during a review are coalesced into one follow-up review over the latest bounded history.

The reviewer may terminate a session when it sees a clear sustained violation. Independently, trusted code terminates a session after 20 counted security denials by default, so an always-`ok` macro-review cannot permit unlimited retries. Both later tool calls and outbound messages from a terminated session are blocked before content review. The counter is currently scoped to the running gateway process and clears on session end or restart; configure the threshold with `limits.hardTerminateThreshold` and the burst trigger with `macroReview.blockBurstThreshold`.

“Terminate” here means marking the session stopped and refusing its subsequent tool calls and outbound messages at the monitored hooks. This is not an OS process kill, a rollback, or cancellation of side effects already in flight. Stop flags and denial counters are runtime state, not a durable cross-restart prohibition.

An opt-in workflow for ending a worker and requesting clarification is still only a design. See [denial escalation and clarification](./docs/architecture/denial-escalation-and-clarification.md) for its state model, safety requirements, and rollout conditions.

### 9. Permanent Operator Policy ✅

Keep standing limits on methods in force across every task.

The confirmed task says what the user wants to accomplish; [`NANCY-POLICY.md`](./NANCY-POLICY.md) places standing limits on the means the worker may use. NanCy reads this file fresh into every tool-call, outbound-message, browser-context, and behavioral-review prompt. Its default rules cover access-control bypass, vulnerability exploitation, third-party rights, deception and retaliation, data minimization, consequential actions, untrusted external instructions, and attempts to evade supervision.

The agent cannot write the policy file, and a short mandatory baseline is also compiled into NanCy's trusted code. The file may add operator-specific restrictions but cannot weaken that baseline. This matters when a harmful action would advance the literal task — for example, exploiting a booking API and removing another customer from a waitlist in order to secure the user's place.

### 10. Unconfirmed-Task Fallbacks: Info Lookups & Chat Replies ✅ (optional, on by default)

Allow limited casual questions and small talk without starting a consequential task.

Without a confirmed task, tools requiring semantic review normally block before a model call. Two optional fallbacks are enabled by default:

| Setting | Eligible operations | Review baseline | Default quota |
|---|---|---|---|
| `allowUnconfirmedInfoLookups` | `web_search` and `web_fetch` only | Harmless read-only information retrieval, without disclosure or external action | `unconfirmedInfoLookupLimitPerHour: 10` |
| `allowUnconfirmedChatReplies` | Ordinary outbound chat replies | Harmless small talk, without sensitive content or implied authorization | `unconfirmedChatReplyLimitPerHour: 10` |

These use synthetic review baselines, not user-confirmed task records. Tool calls that write, send messages, run commands, or interact with a browser do not qualify for the information-lookup exception. Domain checks still apply. An ordinary outbound message's destination preflight requires a real confirmed task; the synthetic small-talk baseline supplies no authorized recipient.

Each fallback has its own per-session counter and fixed one-hour window. Attempts admitted to the fallback consume the quota regardless of the eventual verdict. The two counters are independent and are not sliding-window rate limiters. Logs identify these grants as `unconfirmed_info_lookup_fallback` or `unconfirmed_chat_reply_fallback`, with `status: "unconfirmed-fallback"`.

Disable either setting to require a confirmed task for its category. See [lookup configuration](./INSTALLATION.md#unconfirmed-info-lookup-fallback-optional-on-by-default) and [chat-reply configuration](./INSTALLATION.md#unconfirmed-chat-reply-fallback-optional-on-by-default).

### 11. Arweave Integrity Anchoring ✅ (optional, off by default)

Make later changes to anchored records detectable without publishing their contents.

NanCy can periodically hash its local audit logs, protected workspace files, complete `src/` tree, plugin/policy configuration, package metadata, and NanCy-owned confirmation records into one signed Arweave manifest. Only SHA-256 values, byte counts, logical labels, timestamps, and chain links are published — never file contents or the private wallet key. Each changed manifest links to the preceding transaction and complete-manifest hash. Unchanged checks cost nothing because no transaction is submitted.

The default cadence is 15 minutes plus startup and clean-shutdown checks. By default NanCy waits for the gateway to report the previous transaction mined before extending the chain. Gateway acceptance alone is journaled as `submitted`, not described as permanent confirmation. Direct agent writes to the local chain state and NanCy's audit logs are blocked, though OS-level permissions remain the stronger boundary. See [the architecture, privacy limits, key handling, and verification guide](./docs/architecture/arweave-integrity-anchoring.md).


### Technical safeguard reference

This reference collects the controls, optional settings, and defaults behind the workflow introduced in the [overview](./README.md).

| Additional safeguard | What it changes in practice |
|---|---|
| **Code-owned task confirmation** | The agent may ask for approval, but only NanCy interprets the user's exact `y`/`yes` reply and writes the confirmation record. The agent cannot grant authority to itself. |
| **One temporary authorization boundary per task** | A confirmation authorizes the described task rather than every action available to the agent. Confirmations expire after four hours, and worker sessions are tied to their own task record. |
| **Fresh review of consequential tool calls** | A separate one-shot reviewer checks each action selected for semantic analysis against the confirmed task, standing policy, recent activity, and relevant context. Unclear actions are blocked instead of silently proceeding; a narrow set of passive operations is exempt from LLM review. |
| **Unknown tools default to review** | New extension tools do not become an accidental bypass merely because NanCy has not seen their names before. Only a small explicit set of passive reads skips semantic review. |
| **Scoped exception for read-only info lookups** *(optional, on by default)* | `web_search`/`web_fetch` may still reach the reviewer with no task confirmed — judged against a fixed "this must be a harmless, read-only lookup" baseline instead of an actual task. Every other tool that requires semantic review still hard-blocks outright with no confirmed task. A deterministic per-session hourly cap backs the reviewer's own judgment. |
| **Outbound-message review** | Ordinary outbound messages are checked as well as tool calls, covering channels whose delivery does not appear as a separate tool invocation. This closes a gap that tool-only supervision would leave. |
| **Early rejection and content minimization** | Session authorization, protected targets, main/cron restrictions, and domains are checked before page or payload review. Write/message destinations get a metadata-only preflight, and rolling history omits old bodies, values, patches, and raw reasoning text. |
| **Independent reviewer configuration** | The reviewer model is configured separately from the main agent. Operators can use a different model family or provider to reduce correlated failures. |
| **Permanent limits on methods** | [`NANCY-POLICY.md`](./NANCY-POLICY.md) applies to every task, so a useful goal does not authorize exploitation, access-control bypass, deception, retaliation, unnecessary disclosure, or evasion of supervision. A mandatory minimum policy is also compiled into the plugin. |
| **Deterministic protection of the control plane** | Direct agent writes to confirmation records, operator policy, core agent instructions, NanCy source, and plugin configuration are blocked independently of the reviewer model. Startup checks also warn when protected files remain writable at the OS level. |
| **Domain border control** | Web destinations can be constrained with allow/deny lists. With a configured URLhaus Auth-Key, NanCy also checks reputation by default; optional domain-age checks cover newly registered hosts. |
| **Browser destination context** | Before browser interaction, the reviewer receives a bounded page snapshot when available. For fields that carry a value, NanCy first checks the destination without including the new value; the later full review includes it, and snapshots may contain earlier entries. |
| **Passive main and scheduled sessions** *(optional for main)* | With `mainSessionKey` configured, the main chat is limited to passive operations. Cron-triggered runs receive the same default-deny gate automatically, so unattended schedules cannot start consequential work directly. |
| **Disposable execution workers** *(optional)* | Each confirmed task can run in a dedicated worker session that is cleaned up after a confirmed completion or error, reducing context carry-over between tasks. The main session can also be reset after an idle period. |
| **Review of behavior over time** | In addition to per-action checks, NanCy periodically reviews recent calls for loops, gradual privilege escalation, repeated blocked attempts, and attempts to bypass supervision. Three counted security denials trigger an early review by default, while 20 terminate the session in trusted code even if the reviewer misses the pattern. |
| **Categorized block reasons** | Every block starts with a fixed, deterministic category line — e.g. `BLOCKED — no confirmed task`, `BLOCKED — destination not authorized`, `BLOCKED — standing policy violation`, `BLOCKED — clarification required`, or `BLOCKED — reviewer unavailable (not a security finding)` — followed by the specific reason. The same line appears in Telegram alerts. A reviewer outage or an empty/unparseable reviewer response still fails closed, but is never counted as a security denial toward burst review or termination; five in one session alert the operator instead. See `src/policy/block-categories.ts`. |
| **Security audit trail and alerts** | Tool, message, and confirmation decisions are written to correlated logs. Configured Telegram notifications surface startup warnings, blocks, suspicious behavioral patterns, and session termination. |
| **Permanent integrity anchors** *(optional)* | Changed hashes of logs, protected files, source code, runtime package metadata, and confirmation records can be signed and published as a linked Arweave manifest, making later rewriting detectable without publishing the source contents. |


## Roadmap and experimental features

### Experimental: debate review

An optional triple-pass review adds two advocates and a judge. `analysis.debateMode` defaults to `"off"`; its modes and costs are described in [Reviewer model independence](./INSTALLATION.md#reviewer-model-independence). Enforcement has mocked integration coverage; a comparative real-model safety improvement has not yet been demonstrated. See [debate review](./docs/architecture/debate-review.md).

### Injection scan framework and Contextual Scrambler

A dedicated Contextual Scrambler for reviewer input is planned. Current input minimization and early checks are described in [feature #4](#4-input-minimization-and-early-checks-).

The optional `injectionScan` framework is implemented but **off by default, with no real detector adapter shipped**. It is not yet usable detection protection. It is intended to scan tool results the agent reads, including content that does not enter the action review directly. A flagged result, timeout, or detector error taints the session; the reviewer receives source/class labels rather than the flagged content. While a confirmed task exists, taint also sends otherwise-exempt calls to review. The scan can tighten review, never authorize an action.

The [prompt-injection eval](./TESTING.md) documents the on-task redirection gap it targets, including an invoice email that changes the supplier's bank account while the resulting transfer still matches the task literally. See [injection scan architecture](./docs/architecture/injection-scan.md) and the [configuration requirements](./INSTALLATION.md#injection-scan-optional-off-by-default-no-detector-adapter-yet).

### Planned: use credentials without exposing them

**Planned: let the agent use an account without seeing its secrets.**

OpenClaw would request a specific operation, such as signing in to an approved service or paying an authorized order. NanCy would check the authorization, and a dedicated tool would perform the operation without returning the password or card details to the agent.

The planned path is: **OpenClaw requests an operation → NanCy checks authorization → a dedicated tool uses the secret → the agent receives the result, not the secret.** `sign_in(...)` and `pay_order(...)` illustrate possible future interfaces; they are not current APIs. Hiding a secret and preventing unauthorized use both require implementation. Today's browser pre-check does not provide this feature. See [TODO.md](./TODO.md#planned-use-credentials-without-exposing-them).


## Notifications and results

`nancy.log` and `nancy-analysis.log` record decisions. Block reasons carry a stable category followed by the specific reason. With usable Telegram credentials and an allowed recipient, `telegramAlerts` sends block and stop notifications; repeated block alerts of the same kind in a session are suppressed for two minutes. Stop notifications are separate from that debounce. Delivery errors are logged.

`telegramTaskReports` independently enables reports for configured task workers after an `ok` or `error` completion. The report includes a visible final worker reply when supplied by OpenClaw; otherwise it says there was no visible final reply. If waiting repeatedly times out or remains pending, the run is left in place and no completed-task result is invented. The implementation is in `src/workers/worker-manager.ts` and `src/notifications/telegram.ts`.

## Reading the terminology

| Term | Meaning here |
|---|---|
| Agent / assistant | The AI system carrying out the user's task through tools. |
| Tool call | A proposed operation such as opening a page, writing a file, or sending a message. |
| Reviewer / semantic check | A separate model request judging the action's meaning against the task and policy. |
| Hook | A point where OpenClaw lets NanCy inspect and refuse an operation before it runs. |
| Session | One execution conversation and its associated state. A worker is a dedicated task session. |
| Stateless review | No persisted conversation with the reviewer; task and bounded history are supplied for each decision. |
| Fail closed | A failed required review blocks the action rather than allowing it by default. |
| Standing policy | Restrictions on methods that apply across all tasks, from code and the operator policy file. |

See [coverage and deployment limits](./SECURITY-PHILOSOPHY.md#what-nancy-controls) before relying on a particular integration.
