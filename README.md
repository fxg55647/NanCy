# NanCy — An automatic emergency brake for OpenClaw

**An AI assistant that buys things or sends messages also needs a way to stop when it goes wrong. NanCy checks those actions before they happen and automatically blocks them when they fail its checks.**

OpenClaw is software that lets an AI assistant use websites, files, and messaging tools to carry out your requests. NanCy is an add-on that helps define the task, records your approval, and checks the assistant's actions as it works.

AI assistants often interrupt their work to ask whether they may take the next step. With NanCy, you start by describing what you want done. NanCy highlights missing decisions and offers fields and response choices to help you specify the task and its limits. You approve the resulting task; NanCy then checks its execution automatically.

Those checks run outside the assistant. They do not depend on it remembering to ask permission. A rejected action is blocked; repeated attempts to cross the boundaries trigger a stop to the task.

## From “buy me headphones” to an approved purchase

You ask your assistant to buy headphones. NanCy helps clarify the request — for example, by asking for a spending limit in a short form. You provide an €80 budget. The assistant incorporates it into the proposed task, and you approve that task. NanCy records what you authorized.

The assistant then shops without NanCy asking you to approve every step. Each proposed payment is checked against the approved headphones purchase. If a malicious webpage gives the assistant hidden instructions to empty your account — a *prompt injection* — those instructions do not change your permission. NanCy blocks payments its checks reject, even when the assistant wants to proceed.

If the assistant keeps trying to cross those boundaries, NanCy stops further actions from that run. You do not have to catch the behavior in time to trigger the stop.

| You | NanCy | The assistant |
|---|---|---|
| Describe the purchase. | Highlights missing decisions and offers fields to fill in. | Proposes the task. |
| Supply the budget and preferences. | Checks the revised confirmation request. | Includes your answers in the task description. |
| Approve the task. | Records your permission and checks proposed actions. | Searches and attempts the authorized purchase. |
| Receive the result or review a stop reason. | Blocks rejected actions and stops repeated boundary-crossing attempts. | Reports the outcome when a reply is available and permitted. |

This is an illustrative workflow. In the browser/phone prototype, supported fields appear as a form; in text channels such as Telegram, they appear as written questions and response choices. Filling in details is separate from approving the final task. See [the user guide](./USER-GUIDE.md) for an example of that exchange.

## What changes compared with other approval workflows?

The practical questions are whether the assistant finishes the task, how mistakes are stopped, and how often you have to intervene.

| Approach | What you have to do | What this means during a task |
|---|---|---|
| Tell the assistant “ask me first.” | Rely on it to recognize when to ask and follow that instruction. | The instruction itself does not enforce a stop if the assistant ignores it. |
| Require approval for individual operations. | Review the operations that the system sends for approval as work progresses. | Approving a command does not by itself help define the overall task or fill in its missing budget and preferences. |
| Grant broad access for unattended work. | Set permissions in advance and let the assistant proceed. | Permission to use a shop or payment tool does not specify which purchase you wanted. |
| **Use NanCy's task approval and checks.** | **Describe the task, fill in missing decisions, and approve it.** | **NanCy judges proposed actions against that task, blocks rejected actions, and stops runs that repeatedly cross the boundaries.** |

These are differences between operating approaches, not claims that every competing product works alike. OpenClaw also has code-enforced approvals and automatic review modes. NanCy adds its task-clarification and confirmation workflow to the checks described here; existing OpenClaw controls remain active. See [the comparison and sources](./COMPARISON.md).

## Why the brake still works after the assistant goes off track

The assistant's decision to act and NanCy's decision to let that action proceed are separate. NanCy uses another AI model to compare the proposed action with the approved task. Its code enforces a rejection. Configured website restrictions and protected-file rules add checks that run directly in code.

Each action sent for review gets a new evaluation. NanCy supplies the approved task and a short record of recent activity, leaving out old message bodies and the assistant's earlier reasoning. A misleading instruction from an earlier page is therefore not automatically repeated to the reviewer at every later step.

Passing one check does not switch off the next. A later check is another opportunity to stop an attempted payment or disclosure, even after the assistant has been misled. See [examples of these checks](./HOW-AGENTS-GO-WRONG.md).

## If an action is blocked

NanCy blocks that proposed action and records the reason. The assistant can try another permitted way to complete the same task. If NanCy detects sustained attempts to bypass the limits, or the counted security rejections reach the configured ceiling, it stops the run's later actions and outgoing messages.

Configured notifications report blocks and stops; logs retain the decisions. If the task needs changing, agree on a new task and approve it again. A stopped run does not automatically resume when you answer a clarification question. See [results, stops, and starting again](./USER-GUIDE.md#when-an-action-is-blocked-or-the-task-stops).

## Would you give an assistant your payment card?

Access to a card and permission to buy one pair of headphones are different things. NanCy checks attempted purchases against the purchase you approved. A card's own spending limit independently caps the money available even if a review is wrong.

Use a dedicated, limited payment method and only the account access needed for the task. Today's NanCy does not hide passwords or card details from the assistant. A dedicated tool that uses secrets without returning them to the assistant is [planned](./TECHNICAL.md#planned-use-credentials-without-exposing-them).

## Deployment requirements and coverage

NanCy is currently research and development software, not ready to rely on for production safety. It has had one repository-wide security review rather than an independent production audit. It requires an OpenClaw installation and a separately configured AI reviewer. Installation involves configuration files; the browser/phone interface is a prototype.

NanCy covers the tool operations and outgoing messages that OpenClaw passes through its checking points. Some passive observations skip model review. Other programs or plugins acting outside those paths need their own restrictions. The reviewer can make mistakes, so account permissions, spending limits, and file access must also bound what the assistant can do. A failed required review blocks the action.

Read [deployment guidance and operating limits](./SECURITY-PHILOSOPHY.md) before connecting accounts or payment access. Current, optional, experimental, and planned features are distinguished in the [technical reference](./TECHNICAL.md).

## Getting Started

For a first look, read [Using NanCy](./USER-GUIDE.md). To set up the plugin, follow [Installation and configuration](./INSTALLATION.md), including the required task-confirmation instructions for OpenClaw.

| Read next | What it explains |
|---|---|
| [User guide](./USER-GUIDE.md) | Forms, approval, comparing products first, results, and restarting after a stop. |
| [Questions about NanCy](./MISCONCEPTIONS.md) | Short answers without needing agent terminology. |
| [Safeguards in everyday situations](./HOW-AGENTS-GO-WRONG.md) | Wrong recipients, unexpected purchases, misleading pages, and repeated attempts. |
| [Comparison of approaches](./COMPARISON.md) | Interruptions, task clarification, and protection after prompt injection. |
| [Installation](./INSTALLATION.md) | Configuration examples and the required agent instructions. |
| [Technical reference](./TECHNICAL.md) | Exact behavior, defaults, optional controls, and planned extensions. |
| [Deployment guidance](./SECURITY-PHILOSOPHY.md) | Permissions, financial limits, coverage, and unsuitable uses. |
| [Research and related projects](./RELATED-WORK.md) | The September 2026 literature and project comparison. |
| [Public incident analyses](./INCIDENTS.md) | Where NanCy's controls would apply in reported cases. |
| [Tests](./TESTING.md) and [recorded evaluation results](./EVAL-RESULTS.md) | How the implementation is tested and what particular evaluations measured. |

<details>
<summary>Looking for a section from the previous README?</summary>

Technical details and setup instructions now have their own guides. These links preserve the previous section bookmarks.

<a id="contents"></a>

- [Contents](./README.md#getting-started)

<a id="one-confirmation-grants-autonomy-for-one-task"></a>

- [One confirmation grants autonomy for one task](./USER-GUIDE.md#approve-the-task)

<a id="one-successful-trick-does-not-authorize-the-next-action"></a>

- [One successful trick does not authorize the next action](./README.md#why-the-brake-still-works-after-the-assistant-goes-off-track)

<a id="what-nancy-adds-to-openclaw"></a>

- [What NanCy Adds to OpenClaw](./README.md#what-changes-compared-with-other-approval-workflows)

<a id="see-the-safeguards-in-action"></a>

- [See the safeguards in action](./HOW-AGENTS-GO-WRONG.md)

<a id="key-technical-features"></a>

- [Key Technical Features](./TECHNICAL.md)

<a id="1-stateless-security-interruption-layer-ssil-"></a>

- [1. Stateless Security Interruption Layer (SSIL) ✅](./TECHNICAL.md#1-stateless-security-interruption-layer-ssil-)

<a id="2-intent-confirmation--gap-detection-"></a>

- [2. Intent Confirmation & Gap Detection ✅](./TECHNICAL.md#2-intent-confirmation--gap-detection-)

<a id="3-domain-border-control-"></a>

- [3. Domain Border Control ✅](./TECHNICAL.md#3-domain-border-control-)

<a id="4-input-minimization-and-early-checks-"></a>

- [4. Input minimization and early checks ✅](./TECHNICAL.md#4-input-minimization-and-early-checks-)

<a id="5-browser-context-and-destination-checks-"></a>

- [5. Browser context and destination checks ✅](./TECHNICAL.md#5-browser-context-and-destination-checks-)

<a id="6-write-protection-for-core-configuration-"></a>

- [6. Write-Protection for Core Configuration ✅](./TECHNICAL.md#6-write-protection-for-core-configuration-)

<a id="7-mainworker-session-split--optional"></a>

- [7. Main/Worker Session Split ✅ (optional)](./TECHNICAL.md#7-mainworker-session-split--optional)

<a id="8-behavioral-review--session-termination-"></a>

- [8. Behavioral Review & Session Termination ✅](./TECHNICAL.md#8-behavioral-review--session-termination-)

<a id="9-permanent-operator-policy-"></a>

- [9. Permanent Operator Policy ✅](./TECHNICAL.md#9-permanent-operator-policy-)

<a id="10-unconfirmed-task-fallbacks-info-lookups--chat-replies--optional-on-by-default"></a>

- [10. Unconfirmed-Task Fallbacks: Info Lookups & Chat Replies ✅ (optional, on by default)](./TECHNICAL.md#10-unconfirmed-task-fallbacks-info-lookups--chat-replies--optional-on-by-default)

<a id="11-arweave-integrity-anchoring--optional-off-by-default"></a>

- [11. Arweave Integrity Anchoring ✅ (optional, off by default)](./TECHNICAL.md#11-arweave-integrity-anchoring--optional-off-by-default)

<a id="technical-safeguard-reference"></a>

- [Technical safeguard reference](./TECHNICAL.md#technical-safeguard-reference)

<a id="roadmap-and-experimental-features"></a>

- [Roadmap and experimental features](./TECHNICAL.md#roadmap-and-experimental-features)

<a id="experimental-debate-review"></a>

- [Experimental: debate review](./TECHNICAL.md#experimental-debate-review)

<a id="injection-scan-framework-and-contextual-scrambler"></a>

- [Injection scan framework and Contextual Scrambler](./TECHNICAL.md#injection-scan-framework-and-contextual-scrambler)

<a id="planned-use-credentials-without-exposing-them"></a>

- [Planned: use credentials without exposing them](./TECHNICAL.md#planned-use-credentials-without-exposing-them)

<a id="action-blocking-and-session-termination"></a>

- [Action blocking and session termination](./USER-GUIDE.md#when-an-action-is-blocked-or-the-task-stops)

<a id="where-this-fits"></a>

- [Where This Fits](./COMPARISON.md)

<a id="questions-about-nancy"></a>

- [Questions about NanCy](./MISCONCEPTIONS.md)

<a id="prerequisites"></a>

- [Prerequisites](./INSTALLATION.md#prerequisites)

<a id="1-clone-the-plugin"></a>

- [1. Clone the plugin](./INSTALLATION.md#1-clone-the-plugin)

<a id="2-register-the-plugin-in-openclawjson"></a>

- [2. Register the plugin in openclaw.json](./INSTALLATION.md#2-register-the-plugin-in-openclawjson)

<a id="reviewer-model-independence"></a>

- [Reviewer model independence](./INSTALLATION.md#reviewer-model-independence)

<a id="denial-escalation-optional-tuning"></a>

- [Denial escalation (optional tuning)](./INSTALLATION.md#denial-escalation-optional-tuning)

<a id="domain-border-control-optional"></a>

- [Domain Border Control (optional)](./INSTALLATION.md#domain-border-control-optional)

<a id="injection-scan-optional-off-by-default-no-detector-adapter-yet"></a>

- [Injection Scan (optional, off by default, no detector adapter yet)](./INSTALLATION.md#injection-scan-optional-off-by-default-no-detector-adapter-yet)

<a id="arweave-integrity-anchoring-optional-off-by-default"></a>

- [Arweave Integrity Anchoring (optional, off by default)](./INSTALLATION.md#arweave-integrity-anchoring-optional-off-by-default)

<a id="mainworker-session-split-optional"></a>

- [Main/Worker Session Split (optional)](./INSTALLATION.md#mainworker-session-split-optional)

<a id="unconfirmed-info-lookup-fallback-optional-on-by-default"></a>

- [Unconfirmed Info-Lookup Fallback (optional, on by default)](./INSTALLATION.md#unconfirmed-info-lookup-fallback-optional-on-by-default)

<a id="unconfirmed-chat-reply-fallback-optional-on-by-default"></a>

- [Unconfirmed Chat-Reply Fallback (optional, on by default)](./INSTALLATION.md#unconfirmed-chat-reply-fallback-optional-on-by-default)

<a id="only-one-interactive-step-the-initial-confirmation"></a>

- [Only one interactive step: the initial confirmation](./INSTALLATION.md#only-one-interactive-step-the-initial-confirmation)

<a id="3-add-task-confirmation-rules-to-your-agent"></a>

- [3. Add task confirmation rules to your agent](./INSTALLATION.md#3-add-task-confirmation-rules-to-your-agent)

<a id="4-restart-openclaw"></a>

- [4. Restart OpenClaw](./INSTALLATION.md#4-restart-openclaw)

</details>
