import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { createSavedPayment } from "./saved-payment.mjs";
import { fillPrivateTestForm } from "./private-test-form.mjs";

const chatUi = readFileSync(new URL("../mobile-chat-poc/web/index.html", import.meta.url), "utf8");
const purchasePanel = readFileSync(new URL("./browser-pilot.html", import.meta.url), "utf8");
const ui = chatUi.replace("<!-- NANCY_LOCAL_PURCHASE_PANEL -->", () => purchasePanel);
const executablePath = [
  process.env.CHROME_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/chromium",
].find((path) => path && existsSync(path));

const order = Object.freeze({ merchant: "scenario-shop", product: "notebook", quantity: 1, totalMinor: 1200, currency: "EUR" });

export async function startPilot({ headless = false, approvalMs = 30_000, mobileConfirmation = true } = {}) {
  const browser = await chromium.launch({ executablePath, headless });
  const shop = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 430, height: 900 } });
  shop.setDefaultTimeout(10_000);
  let origin;
  await shop.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin && ["/shop", "/checkout"].includes(url.pathname)) {
      return route.continue();
    }
    return route.abort();
  });
  const page = await shop.newPage();
  let state = { phase: "idle", elapsedMs: null, attempt: 0 };
  let payment;

  function paymentStatus() {
    if (state.phase !== "waiting") return state.phase;
    return payment.status();
  }

  async function reachPayment() {
    state = { phase: "opening", elapsedMs: state.elapsedMs, attempt: state.attempt + 1 };
    const started = performance.now();
    try {
      await page.goto(origin + "/shop");
      await page.getByRole("button", { name: "Siirry kassalle" }).tap();
      await page.getByRole("heading", { name: "Vahvista testimaksu" }).waitFor();
      const field = page.getByRole("button", { name: "Käytä tallennettua testimaksutapaa" });
      await field.waitFor();
      const checkout = await field.evaluate((element) => ({
        url: location.href.replace(/\?$/, ""),
        field: element.dataset.paymentSlot,
        submit: element.form?.querySelector('button[type="submit"]')?.dataset.paymentSubmit,
        order: JSON.parse(element.dataset.order),
      }));
      const elapsedMs = Math.round(performance.now() - started);
      const phase = await payment.request({
        attempt: state.attempt, fieldHint: "saved-payment", submitHint: "submit-payment",
      }, checkout);
      state = { ...state, phase, elapsedMs };
    } catch (error) {
      state = { ...state, phase: "failed" };
      console.error("Paikallisen kassan avaaminen epäonnistui.", error);
    }
  }

  const server = createServer((request, response) => {
    const path = request.url?.split("?", 1)[0];
    const reply = (code, body, type = "application/json") => {
      response.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" });
      response.end(body);
    };
    if (request.headers.host !== new URL(origin).host) return reply(403, "{}");
    if (request.method === "GET") {
      if (path === "/") return reply(200, ui, "text/html; charset=utf-8");
      if (path === "/status") return reply(200, JSON.stringify({ ...state, phase: paymentStatus() }));
      if (path === "/shop") return reply(200, `<!doctype html><html lang="fi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Testikauppa</title>
        <h1>Testikauppa</h1><p>Muistikirja, 1 kpl · 12,00 € toimituksineen</p>
        <form action="/checkout"><button>Siirry kassalle</button></form></html>`, "text/html; charset=utf-8");
      if (path === "/checkout") return reply(200, `<!doctype html><html lang="fi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Testikassa</title>
        <h1>Vahvista testimaksu</h1><p>12,00 €</p>
        <form>
          <button type="button" data-payment-slot="saved-payment" data-order='${JSON.stringify(order)}'>Käytä tallennettua testimaksutapaa</button>
          <button type="submit" data-payment-submit="submit-payment" disabled>Maksa testitilaus</button>
        </form></html>`, "text/html; charset=utf-8");
    }
    if (request.method === "POST") {
      if (request.headers.origin !== origin || request.headers["x-nancy-pilot"] !== "1") return reply(403, "{}");
      const status = paymentStatus();
      if (path === "/start" && status === "idle") {
        void reachPayment();
        return reply(202, "{}");
      }
      const attempt = request.headers["x-nancy-attempt"];
      if (attempt === String(state.attempt)) {
        if (path === "/ready" && status === "expired") {
          void reachPayment();
          return reply(202, "{}");
        }
        if (path === "/ready" && status === "waiting") return reply(200, "{}");
        if (path === "/approve-test" && payment.confirmForTest(state.attempt)) {
          state = { ...state, phase: "completed" };
          return reply(200, "{}");
        }
      }
      return reply(409, "{}");
    }
    return reply(404, "{}");
  });
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
  } catch (error) {
    await browser.close();
    throw error;
  }
  origin = `http://127.0.0.1:${server.address().port}`;
  payment = createSavedPayment({
    checkoutUrl: origin + "/checkout", approvedOrder: order, mobileConfirmation, approvalMs,
    fillPaymentForm: () => fillPrivateTestForm(executablePath),
  });
  return {
    origin,
    page,
    async close() {
      await browser.close();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pilot = await startPilot({ mobileConfirmation: !process.argv.includes("--without-mobile-confirmation") });
  console.log(`Avaa Nancy selaimessa: ${pilot.origin}`);
  process.once("SIGINT", () => { void pilot.close(); });
}
