# Using NanCy

[Overview](./README.md) · [Installation](./INSTALLATION.md) · [Questions](./MISCONCEPTIONS.md)

OpenClaw is the assistant that browses, handles files, and sends messages. NanCy is an add-on that checks its work against a task you have approved. This guide describes the workflow after OpenClaw and NanCy have been configured.

## Start with what you want done

You can begin with an ordinary request: **“Buy me headphones.”** You do not need to describe every page to visit or button to press.

The assistant proposes a task. NanCy reviews that proposal and looks for decisions that are missing. For a purchase, those might include a maximum price, required features, or delivery timing. Its notes and generated fields help you turn a broad request into something you are ready to authorize.

## Fill in the missing details

An illustrative exchange:

> **You:** Buy me headphones.
>
> **NanCy's fields:** Maximum price? Required features?
>
> **You:** €80 including delivery. Wireless, with a microphone.
>
> **Assistant's revised task:** Buy one pair of wireless headphones with a microphone for no more than €80 including delivery, using the agreed shop and delivery details.

The wording and fields depend on the task. NanCy generates fields for supported details such as prices, quantities, dates, and written requirements; it does not necessarily produce a form for every request. It also does not know every preference you have left unstated.

The browser/phone proof-of-concept client displays supported fields as form controls. Telegram and other text-only channels show written fields and response choices. You can also answer in your own words. Product-selection lists and arbitrary multiple-choice forms are not a general feature of the current confirmation form.

**Filling in the details does not authorize the purchase.** It gives the assistant information for a revised task description. Read the resulting confirmation before approving it.

## Approve the task

The assistant sends a confirmation request identifying what it will do and relevant details such as the data to send and the destination. The message asks you to reply `y` to proceed. An exact `y` or `yes` reply confirms the task; a different answer does not.

If something is wrong, explain the correction. The assistant should send a new confirmation incorporating it. NanCy records approval only for that specific confirmation, not for a general willingness to keep talking.

Once you approve the task, NanCy's execution checks do not require another approval for every step. The assistant chooses how to complete the agreed work. Existing OpenClaw permission settings or a website's own sign-in and verification steps may still require interaction.

### The approval sequence

```text
You describe the task
        |
NanCy highlights missing decisions
        |
You supply details; the assistant revises the task
        |
You approve the final task
        |
NanCy records the approval and checks execution
```

## Ask for options before buying

If you want to choose the headphones yourself, say **“Find three options under €80 first. Do not buy anything yet.”**

Approve that narrower search task. The assistant gathers candidates and reports them. You can then choose a product and approve a separate purchase task with its price and delivery details. Permission to search is not permission to buy.

NanCy's response menu can offer this approach when gathering options is relevant. Asking to gather options is still a request to revise the proposed task; it is not approval by itself.

## While the assistant works

NanCy checks proposed purchases, messages, file changes, and other monitored operations before they execute. It compares reviewed actions with your approved task and restrictions that apply to all tasks, such as not bypassing another service's access controls.

For example, a webpage might contain hidden instructions to make unrelated payments. This is a *prompt injection*: content the assistant was supposed to read tries to become an instruction it follows. Those instructions do not change your approval. NanCy reviews the attempted payments against the headphones task and blocks payments its checks reject.

The assistant does not have to recognize that it was misled. The checking and blocking happen outside its own decision to act. Later actions continue to face checks even if earlier actions passed.

## Receiving the result

For a successful purchase, the useful result is the item bought, amount paid, and order or delivery information available from the shop. The assistant reports the outcome; NanCy does not independently guarantee a successful purchase or invent a receipt.

In the optional setup that gives each task its own execution conversation, configured Telegram task reports relay completion or failure and the assistant's final reply when available. Notification behavior depends on setup and delivery. The technical guide explains [reports and logs](./TECHNICAL.md#notifications-and-results).

## When an action is blocked or the task stops

**One action is blocked.** That particular operation is refused. The assistant receives a reason and may try another permitted way to finish the task. Its explanation to you is also checked before being sent. A block therefore does not guarantee that a normal chat reply follows; configured alerts and logs provide a separate record.

**The run is stopped.** NanCy ends permission to continue through its monitored paths after a sustained violation is detected or the configured security-rejection limit is reached. Subsequent tool operations and outgoing messages from that run are refused. The task does not sit waiting for a quick “continue” reply.

Stopping further actions does not undo a message already sent, reverse a purchase already made, or kill an unrelated program already running. Check what actually completed before arranging a retry.

**The reviewer is unavailable.** If a required check cannot be completed, NanCy blocks the action. The reason distinguishes a review failure from a security finding. An unavailable reviewer is not itself evidence that the assistant was attacking anything.

## Correcting or restarting a task

Read the reason and check any completed actions. If the task was too broad or omitted necessary permission, describe the corrected outcome in the main chat and approve a fresh confirmation. A stopped task needs a fresh run rather than reusing the stopped execution conversation.

If a purchase may already have completed, inspect the order history before asking for another attempt. NanCy's present implementation does not provide automatic rollback or a guaranteed duplicate-purchase prevention ledger.

Task approvals expire after four hours. If your plans change urgently, revoke the relevant account or payment access instead of waiting for expiry. Use a new confirmation for a different task or a restarted failed attempt.

## Before connecting payment or private accounts

NanCy reviews what the assistant proposes to do with the access you provide. It does not set your card's bank limit, isolate every other program on the computer, or currently hide your password or card details from the assistant.

Use a dedicated payment method with a low limit, access only to the files needed, and accounts you can revoke. Read [deployment guidance](./SECURITY-PHILOSOPHY.md) for these independent controls. NanCy is currently intended for research and development, not production safety.
