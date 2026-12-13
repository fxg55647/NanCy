import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const card = JSON.parse(readFileSync(new URL("./test-card.json", import.meta.url), "utf8"));

export async function fillPrivateTestForm(executablePath) {
  // Keep the mock provider form in a separate process with no network route.
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const context = await browser.newContext({ offline: true });
    const page = await context.newPage();
    await page.setContent(`<!doctype html><title>Simuloitu maksupalvelu</title>
      <form>
        <label>Korttinumero <input name="number"></label>
        <label>Voimassaolo <input name="expiry"></label>
        <label>Turvakoodi <input name="cvc"></label>
        <button type="submit">Lähetä testimaksu</button>
      </form>
      <output></output>`);
    await page.locator("form").evaluate((form, expected) => {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const valid = [...data].length === 3 && Object.entries(expected).every(([name, value]) => data.get(name) === value);
        document.querySelector("output").textContent = valid ? "accepted" : "rejected";
        form.reset();
      }, { once: true });
    }, card);
    await page.getByLabel("Korttinumero").fill(card.number);
    await page.getByLabel("Voimassaolo").fill(card.expiry);
    await page.getByLabel("Turvakoodi").fill(card.cvc);
    await page.getByRole("button", { name: "Lähetä testimaksu" }).click();
    return await page.locator("output").textContent() === "accepted";
  } finally {
    await browser.close();
  }
}
