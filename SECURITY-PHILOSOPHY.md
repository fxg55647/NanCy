# Security Philosophy: Limit the Blast Radius

[Overview](./README.md) · [User guide](./USER-GUIDE.md) · [Installation](./INSTALLATION.md)

“Blast radius” means how much damage one mistake can cause. This guide is for the person choosing the assistant's accounts, permissions, and deployment settings.

## Bounded delegation in practice

Consider a task such as: "Find three Finnish printing companies, ask them for quotes for 500 brochures, and send the quotes to me."

The user cannot know every website, form field, recipient, or tool call in advance. Requiring approval for each step would remove much of the value of autonomy, while a static allowlist broad enough to cover every possible route would say little about whether a particular action belongs to the task.

NanCy helps clarify the request before the user approves it. It then checks proposed operations and outgoing messages against that approved task. Visiting printers and requesting quotes belong to the task; an unrelated payment or an unnecessary customer-list attachment needs to be rejected.

The assistant chooses the steps within the approved task. With the optional worker setup, each task runs in its own execution conversation. NanCy's checks run independently of the assistant's decision to act.

Before approval, the user can fill in missing details, change the request, or ask for a narrower search first. During execution, NanCy blocks an unclear or rejected action rather than opening another approval request. A revised or restarted task needs a new confirmation. When a nonessential preference is unspecified, the assistant's instructions call for an ordinary, reasonable choice within the approved scope rather than repeated questioning.

The confirmed task describes the goal. The standing [operator policy](./NANCY-POLICY.md) limits how the assistant may pursue it: useful results do not authorize exploiting a vulnerability, bypassing access controls, harming a third party, disclosing unnecessary information, or evading supervision.

## Limit the blast radius

Before giving an agent a capability, ask:

**What happens if the agent completely misuses this capability once?**

If the answer is unacceptable, reduce the capability or do not give it to the agent.

Practical examples include:

- Give the agent a dedicated payment card with a deliberately low limit instead of access to a primary company card or bank account.
- Give it permission to modify only the specific products or fields it needs in an online store, rather than full administrator access.
- Prefer task-scoped access to customer messages instead of unrestricted access to the historical inbox.
- Do not allow the agent to accumulate a permanent archive of customer email addresses, postal addresses, or other personal data merely because it encounters them while completing tasks.
- Limit how many emails, messages, purchases, refunds, or other external actions can be performed within a given period.
- Keep read and write permissions separate wherever possible.
- Use dedicated, revocable accounts, API keys, and credentials.
- Require human approval when an action exceeds a predefined financial, reputational, privacy, or operational threshold.

A mistake involving a €100 limited payment card is a fundamentally different risk from a mistake involving access to the company's bank account.

Likewise, mistakenly sending one task-related email is different from sending a message to an entire customer database. The purpose of containment is to prevent the second class of failure from being available to the agent at all.

## What NanCy controls

NanCy runs at OpenClaw's `before_tool_call` and `message_sending` hooks: the points where the runtime lets the plugin inspect and reject a proposed operation or outgoing message. These are its enforcement boundaries. Some passive observations skip model review. Actions taken directly by plugins, subprocesses, or external programs outside those hooks are not intercepted.

NanCy's AI reviewer compares meaning and context with the approved task and policy. A well-formed approval can be wrong, including when malicious content influences the review. Configured domain restrictions and protected-file checks add code-enforced rules. Required review failures block the operation; they do not create evidence of malicious behavior.

Stopping a run means refusing its later monitored operations and outgoing messages. It does not undo completed side effects or kill every process already started. Stop flags and security-denial counters are runtime state and reset across a gateway restart. Check completed transactions before retrying a failed purchase.

Use OS permissions to protect NanCy, its configuration, and confirmation records from the assistant. Startup checks warn about writable files but do not change their permissions. Treat the plugin and its host as trusted software; NanCy is not a sandbox or network firewall.

Current browser pre-checks do not keep secrets out of the assistant, later full reviews, or all page snapshots. A dedicated secret-using tool is planned. Give the current assistant only access whose misuse is bounded by independent controls.

## Operating scope

> Useful autonomy does not require perfect safety. It requires the worst credible failure to be sufficiently bounded.

NanCy is not intended to turn security-critical or safety-critical deployments into safe ones.

Instead, NanCy is designed for situations where autonomy creates meaningful economic value and the worst credible failure can be made bounded, recoverable, ethically acceptable, and unlikely to cause serious human suffering.

The goal is not to guarantee that an agent will never make a mistake. No probabilistic safeguard can provide that guarantee. The goal is to constrain what a mistake can become.

This means treating the agent's available permissions, money, data, credentials, communication channels, and ability to modify external systems as part of the security design.

## Where NanCy should not be relied upon

NanCy should not be treated as the security boundary for environments where failure could:

- harm patients or other people;
- compromise critical infrastructure;
- expose highly sensitive or large-scale personal data;
- cause severe or difficult-to-reverse reputational damage;
- create unbounded financial or legal liability; or
- otherwise cause serious human suffering.

In many such environments, the appropriate decision may be not to deploy a general-purpose autonomous agent at all.

NanCy does not make catastrophic consequences acceptable. It helps you design systems where catastrophic consequences are not available to the agent in the first place.

## Further reading

This philosophy builds on established security ideas such as least privilege, containment, defense in depth, deterministic controls, and limiting blast radius.

- **[OpenClaw — Sandboxing](https://docs.openclaw.ai/sandboxing)**
  OpenClaw describes sandboxing as a way to reduce the blast radius of agent tool execution.

- **[Anthropic — How we contain Claude across products](https://www.anthropic.com/engineering/how-we-contain-claude)**
  Anthropic argues that agent risk depends both on the probability of failure and on how much damage a failure can cause, and describes containment as a way to place hard limits on an agent's blast radius.

- **[Microsoft — Reduce autonomous agentic AI risk](https://learn.microsoft.com/en-us/security/zero-trust/sfi/manage-agentic-risk)**
  Microsoft recommends deterministic controls, least privilege, task-scoped access, limited long-term memory, and designing systems under the assumption that individual components may fail.
