// Local test payment service. No real card data or provider credentials.
export function createSavedPayment({ checkoutUrl, approvedOrder, mobileConfirmation, approvalMs, fillPaymentForm }) {
  let phase = "idle";
  let currentAttempt = 0;
  let deadline = 0;

  function status() {
    if (phase === "waiting" && performance.now() >= deadline) return "expired";
    return phase;
  }

  async function request({ attempt, fieldHint, submitHint }, checkout) {
    if (fieldHint !== "saved-payment" || checkout.url !== checkoutUrl ||
      checkout.field !== "saved-payment" || submitHint !== "submit-payment" ||
      checkout.submit !== "submit-payment" ||
      !Object.keys(approvedOrder).every((key) => checkout.order?.[key] === approvedOrder[key])) {
      return "rejected";
    }

    const current = status();
    if (attempt === currentAttempt) return current;
    if (attempt !== currentAttempt + 1 || (current !== "idle" && current !== "expired")) return "rejected";

    currentAttempt = attempt;
    phase = "processing";
    try {
      if (!await fillPaymentForm()) {
        phase = "failed";
        return phase;
      }
    } catch {
      phase = "failed";
      return phase;
    }
    phase = mobileConfirmation ? "waiting" : "completed";
    deadline = performance.now() + approvalMs;
    return phase;
  }

  function confirmForTest(attempt) {
    if (attempt !== currentAttempt || status() !== "waiting") return false;
    phase = "completed";
    return true;
  }

  return { request, status, confirmForTest };
}
