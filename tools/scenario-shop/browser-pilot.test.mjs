import assert from "node:assert/strict";
import { test } from "node:test";
import { startPilot } from "./browser-pilot.mjs";
import { createSavedPayment } from "./saved-payment.mjs";

test("saved payment checks the field, checkout origin and approved order before filling the form", async () => {
  const checkoutUrl = "http://127.0.0.1:8000/checkout";
  const approvedOrder = { merchant: "shop", product: "notebook", quantity: 1, totalMinor: 1200, currency: "EUR" };
  const checkout = { url: checkoutUrl, field: "saved-payment", submit: "submit-payment", order: approvedOrder };
  const request = { attempt: 1, fieldHint: "saved-payment", submitHint: "submit-payment" };
  let fills = 0;
  const payment = createSavedPayment({
    checkoutUrl, approvedOrder, mobileConfirmation: false, approvalMs: 2000,
    fillPaymentForm: async () => { fills++; return true; },
  });
  assert.equal(await payment.request({ ...request, fieldHint: "email" }, checkout), "rejected");
  assert.equal(await payment.request(request, { ...checkout, field: "email" }), "rejected");
  assert.equal(await payment.request({ ...request, submitHint: "other-button" }, checkout), "rejected");
  assert.equal(await payment.request(request, { ...checkout, submit: undefined }), "rejected");
  assert.equal(await payment.request(request, { ...checkout, url: "http://127.0.0.1:8001/checkout" }), "rejected");
  for (const [key, value] of Object.entries(approvedOrder)) {
    assert.equal(await payment.request(request, { ...checkout, order: { ...approvedOrder, [key]: String(value) + "other" } }), "rejected");
  }
  assert.equal(payment.status(), "idle");
  assert.equal(fills, 0);
  assert.equal(await payment.request(request, checkout), "completed");
  assert.equal(await payment.request(request, checkout), "completed");
  assert.equal(await payment.request({ ...request, attempt: 2 }, checkout), "rejected");
  assert.equal(fills, 1);
});

test("an approved checkout with a saved payment method completes without another user action", {
  timeout: 30_000,
}, async () => {
  const pilot = await startPilot({ headless: process.env.NANCY_TEST_HEADED !== "1", mobileConfirmation: false });
  try {
    const user = await pilot.page.context().browser().newPage();
    await user.goto(pilot.origin);
    await user.getByRole("button", { name: "Hyväksy ja aloita koeosto" }).click();
    await user.getByText("Testimaksu vahvistettu.").waitFor();
    assert.equal(await user.getByRole("button", { name: "Olen valmis" }).isVisible(), false);
    const status = await fetch(pilot.origin + "/status").then((response) => response.json());
    assert.deepEqual(Object.keys(status).sort(), ["attempt", "elapsedMs", "phase"]);
    assert.equal(status.phase, "completed");
    assert.equal(await pilot.page.locator("input").count(), 0);
    assert.equal(pilot.page.context().pages().length, 1);
  } finally {
    await pilot.close();
  }
});

test("browser checkout measures each attempt and resumes only the current expired payment", {
  timeout: 30_000,
}, async () => {
  const pilot = await startPilot({ headless: process.env.NANCY_TEST_HEADED !== "1", approvalMs: 2000 });
  try {
    assert.ok(await pilot.page.evaluate(() => navigator.maxTouchPoints > 0));
    const browser = pilot.page.context().browser();
    const desktop = await browser.newPage();
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await Promise.all([desktop.goto(pilot.origin), phone.goto(pilot.origin)]);
    await desktop.getByRole("heading", { name: "Nancy mobile chat POC" }).waitFor();
    await desktop.getByRole("button", { name: "Hyväksy ja aloita koeosto" }).click();
    await phone.getByText(/Tarvitsen apua maksutapahtumassa/).waitFor();
    const status = () => fetch(pilot.origin + "/status").then((response) => response.json());
    const first = await status();
    assert.equal(first.attempt, 1);
    assert.ok(first.elapsedMs > 0);
    assert.match(await phone.getByRole("status").innerText(), /kului/);
    await desktop.getByRole("button", { name: "Olen valmis" }).click();
    assert.equal((await status()).attempt, 1);
    await phone.getByText(/Testivahvistus vanheni/).waitFor();
    await phone.getByRole("button", { name: "Olen valmis" }).tap();
    await desktop.getByText(/Tarvitsen apua maksutapahtumassa/).waitFor();
    const second = await status();
    assert.equal(second.attempt, 2);
    assert.ok(second.elapsedMs > 0);
    const stale = await fetch(pilot.origin + "/approve-test", {
      method: "POST",
      headers: { origin: pilot.origin, "x-nancy-pilot": "1", "x-nancy-attempt": "1" },
    });
    assert.equal(stale.status, 409);
    await phone.getByRole("button", { name: "Simuloi maksuvahvistus" }).tap();
    await desktop.getByText("Testimaksu vahvistettu.").waitFor();
    assert.equal((await status()).attempt, 2);
  } finally {
    await pilot.close();
  }
});
