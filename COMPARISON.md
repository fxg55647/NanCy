# Fewer interruptions, with checks on the agreed task

[Overview](./README.md) · [User guide](./USER-GUIDE.md) · [Research and related projects](./RELATED-WORK.md)

An assistant should finish the job, avoid costly mistakes, and spare you a stream of permission questions. Those goals pull in different directions: asking about every operation creates work for the user, while broad permission leaves more decisions to the assistant.

NanCy combines help defining the task, explicit approval of that task, automatic checks during execution, and stopping further actions when repeated violations cross its limits. This page compares that workflow with common security approaches. It does not rank products by measured safety or claim that these features are unique to NanCy.

## Who has to notice that permission is needed?

| Approach | How permission is enforced | Consequence for the user |
|---|---|---|
| An instruction to the assistant: “Ask before doing anything important.” | The assistant must interpret the instruction and choose to ask. | A question is possible, but the instruction alone is not a mechanical barrier if it is ignored. |
| A mandatory approval gate for an operation | The runtime prevents the covered operation until its approval requirement is satisfied. | The user may need to review several requests while a task progresses. This gate does not rely on the assistant remembering. |
| Broad permissions or an allowlist | Configured operations or destinations run without a new human decision. | Fewer interruptions, but the allowed capability may cover more than the particular task requires. |
| NanCy's task workflow | Code records explicit task approval, then checks proposed actions against it. | The user resolves important details at the start. NanCy's execution reviews block rather than repeatedly asking the user to approve operations. |

OpenClaw's current documentation includes both human-approval and automatic-review modes, as well as restrictive and broad-access settings. Calling all other systems “ask every time” or saying all approvals depend on remembering would misdescribe those controls. NanCy runs alongside the configured OpenClaw controls. [OpenClaw permission modes](https://docs.openclaw.ai/tools/permission-modes), [exec approvals](https://docs.openclaw.ai/tools/exec-approvals).

## Does the task become clear before work starts?

A prompt asking whether a particular command may run is not the same interaction as settling the purchase budget, delivery requirements, or intended recipient. An operation-approval mechanism does not by itself provide a task-clarification workflow.

NanCy separately examines the proposed task for missing decisions and generates notes or fields where useful. For a headphones purchase, that means the user can supply a budget and required features before approving a revised task. Form answers are not approval; NanCy records the user's affirmative reply to the resulting confirmation.

Other assistants can ask clarifying questions too. The distinction described here is that NanCy has an explicit pre-confirmation gap-check and form-generation stage, rather than leaving clarification solely to the working assistant's conversational choices. Those advisory checks can miss details or fail, so the user still reviews the task. See [forms and approval](./USER-GUIDE.md#fill-in-the-missing-details).

## What happens if a malicious instruction gets through?

A webpage, email, or document may contain instructions intended to redirect the assistant. A filter checks that content for signs of an attack. If an attack slips past a filter, that particular filtering step has not stopped it. Whether the resulting action proceeds depends on the controls that follow.

NanCy checks the attempted action against the approved task even after the assistant has followed the misleading instruction. It does not first need a successful diagnosis of the original attack text. Later reviews use new evaluation requests and leave old message bodies and reasoning out of their short history. A rejection at a necessary later step can break the sequence.

This is an architectural difference from relying only on input filtering. It is not a claim that competitors stop at filtering: Meta's LlamaFirewall explicitly combines content detection with checks for divergence from the user's goal. Its AlignmentCheck documents reasoning over the full execution trace; NanCy deliberately limits and minimizes the history sent to each action review. [LlamaFirewall workflow](https://meta-llama.github.io/PurpleLlama/LlamaFirewall/docs/documentation/llamafirewall-architecture/workflow-and-detection-components), [AlignmentCheck](https://meta-llama.github.io/PurpleLlama/LlamaFirewall/docs/documentation/scanners/alignment-check).

NanCy's current reviewer can also be misled by content included in a check. The dedicated injection-detector framework has no real adapter shipped. A false approval remains possible; the architecture alone does not establish a comparative attack-prevention rate. See [technical behavior](./TECHNICAL.md#4-input-minimization-and-early-checks-) and [recorded evaluations](./EVAL-RESULTS.md).

## Would you hand over a payment card?

Consider the difference between **“the assistant can use this card”** and **“the assistant may buy one pair of headphones for up to €80.”**

- A card limit caps what the payment provider will permit. It does not identify the item you wanted.
- A per-payment approval asks you to inspect a proposed payment yourself.
- NanCy compares attempted payments with the purchase you approved and blocks payments its checks reject. Repeated security violations stop further actions from that run.

NanCy does not automatically make an unrestricted card appropriate. Keep a provider-enforced limit and narrow account access as independent controls. Its planned secret-using tool would also separate using a card from revealing its details; that feature is not implemented today.

## What this comparison establishes

NanCy makes a concrete workflow choice: clarify the task before approval, retain that approval as the reference, review proposed actions during work, and stop continued violations. It is designed to reduce NanCy's own mid-task approval interruptions without handing the assistant general authority.

It does not demonstrate that NanCy completes more tasks, prevents more attacks, or costs less than a named competitor. Those outcomes require comparative tests. Other products combine several of the approaches above, so product comparisons must identify the version and configuration being compared.

The operating-approach sources on this page were checked on 15 November 2026. The separate [September 2026 research review](./RELATED-WORK.md) retains its original date and is not presented as a newly verified market survey.
