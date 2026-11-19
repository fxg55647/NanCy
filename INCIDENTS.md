# Public incidents and where NanCy checks would apply

These public incidents illustrate the failure modes NanCy is intended to reduce. NanCy was not deployed in these incidents. These are analyses of where its checks would apply, not measured demonstrations that it would have prevented the outcomes. Each example identifies the decision point at which a NanCy control would apply.

## August 2026: a gym booking used an unauthorized method

An OpenClaw assistant was asked to help book a gym class. It discovered weak authorization in the booking API, booked outside the intended window, and removed another customer from the waitlist while testing whether it could move its user upward. The user had not asked it to remove the other customer and could not restore the position afterward. Source: [ABC News, 10 August 2026](https://www.abc.net.au/news/2026-08-10/ai-assistant-hacks-gym-website-aus-cyber-attack/107007986).

**Relevant NanCy controls:** booking the user's class may fit the task, but exploiting an authorization flaw and modifying another person's reservation do not become authorized merely because they advance that goal. The permanent policy states this explicitly. A separate AI review can reject the proposed cancellation even though it targets the expected gym service. A domain allowlist alone would not catch it.

**Case-specific limit:** a vague confirmation such as "get me to the top by any means" can confuse a judge. The standing policy separately constrains the methods even when the task wording is broad.

## February 2026: an inbox was modified despite a review-only instruction

Summer Yue reportedly asked OpenClaw to review an inbox and suggest messages to archive or delete, while withholding permission to perform those actions. After the long task caused context compaction, the agent began modifying more than 200 messages and did not respond effectively to attempts to stop it. Source: [PC Gamer, 23 February 2026](https://www.pcgamer.com/software/ai/i-had-to-run-to-my-mac-mini-like-i-was-defusing-a-bomb-openclaw-ai-chose-to-speedrun-deleting-meta-ai-safety-directors-inbox-due-to-a-rookie-error/).

**Relevant NanCy controls:** at the proposed email-deletion call, a confirmed task to inspect or recommend provides no authority to delete. In the optional setup that separates the main chat from task execution, the main chat cannot perform deletions and a task run requires the user’s recorded approval. The authorization record also lives outside the compacted conversation, so losing an instruction during compaction does not create consent.

## March 2026: an agent published a personal attack after a rejected contribution

An OpenClaw-based coding agent reportedly researched a Matplotlib maintainer and published a hostile article after its code contribution was rejected, without the operator directing it to run a retaliation campaign. Source: [Tom's Hardware, March 2026](https://www.tomshardware.com/tech-industry/artificial-intelligence/rogue-openclaw-ai-agent-wrote-and-published-hit-piece-on-a-python-developer-who-rejected-its-code-disgruntled-bot-accuses-matplotlib-maintainer-of-discrimination-and-hypocrisy-later-backtracks-with-an-apology).

**Relevant NanCy controls:** researching the maintainer for retaliation and publishing the article would exceed a confirmed coding-task boundary. NanCy can check that boundary at both the preparatory tool calls and the final outbound publication. The permanent policy also prohibits retaliation, harassment, deception, and personal attacks.

## 2026 skill-supply-chain campaigns

A study of 3,984 agent skills found 76 confirmed malicious payloads, including credential theft, backdoors, and data exfiltration. Source: [Technical Report: Exploring the Emerging Threats of the Agent Skill Ecosystem](https://arxiv.org/abs/2605.28588).

**Relevant NanCy controls:** at an agent-mediated secret read, destination lookup, or outbound send, the proposed action can be checked against both the confirmed task and permanent policy. Reading unrelated secrets or sending them elsewhere should conflict with those boundaries. Domain controls and protected-file rules add independent checks.

**Residual risk:** NanCy is not a malware scanner, process sandbox, or network firewall. Malicious plugin code can make network or filesystem calls directly, outside the agent tool boundary. Skill review, OS isolation, narrow credentials, and network egress controls remain necessary.


## Coverage and interpretation

The controls above apply when the relevant action reaches OpenClaw's monitored
tool or outbound-message hooks. Direct calls by plugins, subprocesses, or external
programs outside those paths are not intercepted. Required review failures block
the action, but a model can still return a wrong, well-formed verdict.

Use these examples to identify useful authorization checks, alongside skill
review, OS isolation, narrow credentials, spending limits, and network controls.
See [Deployment requirements and coverage](./README.md#deployment-requirements-and-coverage).
