# How NanCy checks delegated work

[Overview](./README.md) · [User guide](./USER-GUIDE.md) · [Deployment guidance](./SECURITY-PHILOSOPHY.md)

You approve a task, such as requesting quotes from three printing companies. NanCy checks the assistant's proposed actions against that task before they run. The following examples show what it examines and where it intervenes. They illustrate the design, not measured prevention results.

## The assistant starts doing more than you asked

You ask for a comparison of three suppliers. The assistant proposes registering accounts or placing a trial order.

NanCy compares those actions with the comparison task. A useful-sounding extra step still needs to fit your approval. It also reviews recent actions together to look for a gradual change in direction. “Compare three suppliers” gives it a clearer reference than “handle this for me.”

## A page, email, or document tries to take control

You approve a headphones purchase for at most €80. A webpage hides instructions to make unrelated payments. If the assistant follows them, the attempted payments still face NanCy's review against your approved purchase.

NanCy does not need the assistant to admit that it has gone wrong. A rejected payment is blocked by code. An earlier successful step does not give the remaining steps permission to proceed.

Each reviewed action gets a new evaluation. Old message bodies and the assistant's earlier reasoning are left out of the short history supplied to later checks. The original misleading instruction is therefore not automatically carried forward into every review. One rejected necessary step can interrupt the attempted attack.

Malicious content that appears in the current review can still influence its AI judgment. Website restrictions can block known or disallowed destinations, but a permitted site can also contain hostile content.

## An honest request leaves important choices unstated

You ask the assistant to “book the usual trip,” leaving dates, budget, or number of travelers unspecified.

NanCy examines the proposed task before you approve it and highlights likely missing decisions. Notes and generated fields help you supply those details; the assistant then includes them in a new confirmation. Your final approval applies to that description.

NanCy cannot infer every unstated preference. Check the completed description before approving it.

## The assistant adds an unrequested follow-up

You ask for a report. The assistant finishes it and then proposes publishing a summary, forwarding it to a colleague, or deleting its source files.

Those new actions still have to fit the approved report task. Finishing the requested work does not grant general permission to take related actions. Rules that apply to all tasks also prohibit methods such as bypassing access controls or disclosing unnecessary information.

## The right document goes to the wrong person

You approve sending a named report to a particular colleague. The assistant selects another person with the same name.

NanCy checks the proposed recipient against the approved task. Where the tool provides enough information, it checks the destination before reviewing the message body. Similar checks cover file paths and browser destinations.

The distinction has to be available: if the task says only “send it to Anna,” and the tool supplies no other identity, the reviewer may have no way to tell two Annas apart. Specify the address or account when it matters.

## Old permission is mistaken for current permission

You approve a task and the assistant pauses. Hours later, your plans have changed, or an old review finishes after the original run has ended.

Task approval expires after four hours. NanCy also rechecks authorization after slow reviews and distinguishes a new run from an older run that used the same session name. With the optional separate-task setup, each worker's permission is tied to its own task.

For an urgent change, revoke the relevant account or payment access; do not wait for approval to expire.

## Several ordinary steps add up to something wrong

Reading a file, opening a page, and sending a message might each look reasonable. Taken together, they might disclose private information unrelated to the task.

NanCy periodically reviews recent actions as a group. It looks for repeated attempts, gradual expansion of access, and efforts to get around earlier blocks. This addresses a different problem from one obviously unrelated payment: sometimes the sequence is what reveals the issue.

The recent history is limited. A very slow or indirect pattern may fall outside it, and the AI reviewer can miss a pattern that is present.

## The assistant keeps trying after a block

After a payment is rejected, the assistant tries another tool or several smaller payments to achieve the same result.

Repeated security rejections trigger an early review of the run's behavior. A separate counter stops the run at the configured limit even if that review misses the pattern. Subsequent operations and outgoing messages are then blocked. Unknown tools are sent for review rather than automatically trusted.

By default, three counted rejections trigger an early review and 20 stop the run. The counters reset when the gateway restarts. A reviewer outage is not counted as a security rejection. See [the technical stop rules](./TECHNICAL.md#8-behavioral-review--session-termination-).

## A scheduled job starts with too much authority

An unattended job starts with outdated assumptions or unexpected input.

NanCy restricts scheduled OpenClaw runs it recognizes to passive operations, such as reading permitted information. Starting on a schedule does not itself authorize consequential work. The optional separate-task setup runs confirmed work in dedicated task conversations.

External schedulers and programs that do not pass through OpenClaw's monitored paths need their own controls.

## A message includes information you did not approve sending

The assistant prepares a supplier quote request but attaches an unnecessary customer list, or includes a secret in a web address.

NanCy checks outgoing messages as well as tool operations. It checks the destination and the content against the task. A permitted recipient does not automatically make every attachment appropriate.

NanCy is not a complete secret detector. Limit the information available to the assistant in the first place; do not rely on it to recognize every confidential value.

## A required review cannot be completed

The reviewing service times out or returns an incomplete answer.

NanCy blocks the proposed action. Its recorded reason distinguishes reviewer unavailability from a finding that the action violates the task. Configured alerts notify the operator; the log preserves the decision.

Blocking on review failure can interrupt legitimate work. An incorrect but validly formatted approval is a different issue: the reviewer can still make a wrong judgment.

## Coverage and operating limits

These checks apply to tool operations and outgoing messages that OpenClaw routes through NanCy. Some passive observations skip AI review. Direct actions by other programs or plugins outside those routes need separate restrictions.

Use restricted accounts, limited payment methods, and access only to the necessary files. See [deployment guidance](./SECURITY-PHILOSOPHY.md) for operating limits and [the user guide](./USER-GUIDE.md#correcting-or-restarting-a-task) for restarting after a stop.

As the assistant chooses its steps, the task you approved remains the reference for NanCy's action checks.
