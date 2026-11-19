# Questions about NanCy

[Overview](./README.md) · [User guide](./USER-GUIDE.md) · [Technical reference](./TECHNICAL.md)

## What is an AI agent, and is NanCy one?

An AI agent is an assistant that carries out steps using software tools: it might open a website, write a file, or send an email. OpenClaw runs that assistant. NanCy is an add-on that helps clarify the task, records your approval, and checks proposed actions before they happen.

NanCy's AI reviewer evaluates actions; it does not go shopping or send the messages it reviews. Other parts of the plugin manage confirmations, task execution, logs, and notifications.

## Do I have to approve every action?

You approve a task after its important details have been settled. The assistant then chooses the steps within it, and NanCy checks them automatically. NanCy does not ask you to approve each page visit or tool operation during that task.

OpenClaw's own configured approval rules and a website's sign-in or verification requirements still apply. A new or changed task requires a new confirmation.

## Does NanCy help me decide what to authorize?

Yes. It looks for missing decisions in the proposed task and generates notes or fields where useful. For “buy headphones,” it might ask for a maximum price or required features. You can provide those details, revise the request, or ask the assistant to find options first.

NanCy helps expose gaps; you still check that the final description says what you want. See [the shopping walkthrough](./USER-GUIDE.md#fill-in-the-missing-details).

## Does submitting the form approve the task?

No. It supplies details for a revised confirmation. The assistant presents the resulting task, and an exact `y` or `yes` reply approves it. That separation lets you inspect the task after your answers have been incorporated.

The browser/phone prototype displays supported fields as a form. Text channels such as Telegram present written fields and response choices.

## Can I choose the product before authorizing a purchase?

Yes. First approve a search-only task, such as finding three headphones under €80. After reviewing the results, approve a separate purchase for your chosen item. The search approval does not authorize payment.

## What if the assistant forgets to ask permission?

NanCy's checks do not depend on the assistant remembering to ask. Actions that require a confirmed task are blocked when no valid task has been approved. NanCy's code processes the user's reply; the assistant cannot write its own approval record.

Limited casual chat and read-only information lookups have separately reviewed, rate-limited exceptions enabled by default. They do not create permission to buy, write files, or send task-related messages. Operators can disable those exceptions.

## What if the assistant has already been manipulated?

It still faces NanCy's checks. An instruction hidden in a webpage does not change the task you approved. If the assistant attempts an unrelated payment, NanCy reviews it against that task and blocks it when the check rejects it.

Later checks start new evaluations and do not automatically replay earlier message bodies or the assistant's reasoning. An attack that passed an earlier step still has to get through the checks needed for its next action.

## Does a blocked action end the whole task?

Not on its own. NanCy refuses that operation, and the assistant can try another permitted approach. Sustained attempts to cross the boundaries or reaching the configured limit on security rejections stop further actions from that run.

Once stopped, it cannot simply resume on a “continue” reply. See [what happens next](./USER-GUIDE.md#when-an-action-is-blocked-or-the-task-stops).

## How will I know why something stopped?

NanCy records the reason and provides it to the assistant when blocking an action. Configured Telegram alerts report blocks and stops separately. The assistant's own explanation must pass review, too, so a chat reply is not guaranteed after a block or reviewer outage.

The record distinguishes a rejected action from a failure to obtain a review. Notification delivery depends on configuration and the messaging service; logs retain the decisions.

## Can NanCy itself make a mistake?

Yes. A separate AI model judges whether reviewed actions fit the task. It can misunderstand an action or be influenced by malicious content in the current review. Code enforces its decision, but a mistaken approval is still possible.

Use account restrictions, payment limits, and file permissions as independent boundaries. If a required review fails or returns an unusable answer, NanCy blocks the action. [Deployment guidance](./SECURITY-PHILOSOPHY.md) explains where to use it and where not to rely on it.

## Does “stateless” mean NanCy forgets the task?

No. It supplies the approved task and a short recent history to each new review. “Stateless” means the reviewing model has no ongoing conversation of its own. NanCy still keeps approvals, recent activity, and counters that support its checks.

## Does NanCy hide my password or payment card from the assistant?

Not currently. That is a planned extension: a dedicated tool would sign in or pay without returning the secret to the assistant, and would check that the operation matches the approved service and purchase.

Today's browser checks are different. They can reject a page before reviewing a newly entered value, but a later full review contains the value and later page views can include earlier entries. See [the planned credential workflow](./TECHNICAL.md#planned-use-credentials-without-exposing-them).

## Is NanCy ready to protect a production account?

It is currently research and development software. You need an existing OpenClaw setup, separate reviewer configuration, and account permissions that keep mistakes bounded. Read [requirements and coverage](./README.md#deployment-requirements-and-coverage) before connecting important accounts.
