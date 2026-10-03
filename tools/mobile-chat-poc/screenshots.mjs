// Takes phone-sized screenshots of web/index.html's confirmation, form and
// results views, with no gateway: the A2A endpoint is answered with canned
// replies shaped like real NanCy output ([NANCY_FORM] / [NANCY_RESULTS]).
// Nothing leaves the machine; both the page and the A2A URL are served by
// Playwright request interception.
//
// Usage (from the repo root):
//   node tools/mobile-chat-poc/screenshots.mjs [outDir]
//
// Needs playwright-core (already in node_modules) and a local Chrome or Edge.
// Set CHROME_PATH to use a different browser binary.
import { chromium } from "playwright-core";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.argv[2] ?? join(here, "screenshots"));
mkdirSync(outDir, { recursive: true });

const browserPath = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && existsSync(p));
if (!browserPath) {
  console.error("No Chrome/Edge found. Set CHROME_PATH to a Chromium-based browser binary.");
  process.exit(1);
}

const PAGE_URL = "http://nancy-poc.local/index.html";
const A2A_URL = "http://nancy-poc.local/a2a";
const html = readFileSync(join(here, "web", "index.html"), "utf8");

const form = {
  confirmationId: "512034",
  offersGatherFirst: true,
  gatherFirstDefaultCount: 5,
  fields: [
    { id: "price_ceiling", purpose: "price_ceiling", kind: "authorization", type: "number", label: "Enimmäishinta (EUR)", why: "Ostoa ei tehdä tätä kalliimmalla.", required: true },
    { id: "date_or_deadline", purpose: "date_or_deadline", kind: "specification", type: "date", label: "Toimitus viimeistään", why: "Rajaa toimittajat, jotka ehtivät ajoissa.", required: false },
    { id: "quantity", purpose: "quantity", kind: "specification", type: "number", label: "Montako kappaletta", why: "Yksi vai useampi samanlainen kone.", required: false },
    { id: "required_specs", purpose: "required_specs", kind: "specification", type: "text", label: "Pakolliset ominaisuudet", why: "Esim. muisti, näytön koko.", required: false },
  ],
};
const confirmationReply =
  "Formal confirmation: Osta toimistolle yksi kannettava tietokone ja tilaa se toimitettavaksi Helsingin toimistolle.\n" +
  "Reply y to proceed, any other reply cancels.\n512034\n\n" +
  "NanCy: tästä pyynnöstä puuttuu muutama olennainen tieto — enimmäishinta, toimitusaika ja vaaditut ominaisuudet.\n\n" +
  `[NANCY_FORM]${JSON.stringify(form)}[/NANCY_FORM]`;
const travelForm = {
  confirmationId: "512035",
  offersGatherFirst: true,
  gatherFirstDefaultCount: 4,
  fields: [
    { id: "date_range", purpose: "date_range", kind: "specification", type: "date_range", label: "Majoituksen päivät", why: "Tulo- ja lähtöpäivä.", required: true },
    { id: "price_range", purpose: "price_range", kind: "authorization", type: "range", label: "Hinta per yö (EUR)", why: "Varausta ei tehdä tämän ulkopuolelta.", required: true },
    { id: "quantity", purpose: "quantity", kind: "specification", type: "number", label: "Montako huonetta", why: "Yksi vai useampi huone.", required: false },
    { id: "free_text_detail", purpose: "free_text_detail", kind: "specification", type: "text", label: "Muuta huomioitavaa", why: "Esim. aamiainen, pysäköinti.", required: false },
  ],
};
const travelReply =
  "Formal confirmation: Varaa hotellihuone Tampereen keskustasta.\n" +
  "Reply y to proceed, any other reply cancels.\n512035\n\n" +
  "NanCy: pyynnöstä puuttuvat päivämäärät, hintataso ja huoneiden määrä.\n\n" +
  `[NANCY_FORM]${JSON.stringify(travelForm)}[/NANCY_FORM]`;
const resultsReply =
  "Löysin viisi vaihtoehtoa, jotka sopivat rajauksiin:\n\n" +
  `[NANCY_RESULTS]${JSON.stringify({
    items: [
      { nimi: "Lenovo ThinkPad X1 Carbon", hinta: "1 749 €", toimitus: "3 pv", kauppa: "store-a.example" },
      { nimi: "Dell Latitude 7450", hinta: "1 590 €", toimitus: "5 pv", kauppa: "store-b.example" },
      { nimi: "HP EliteBook 840 G11", hinta: "1 480 €", toimitus: "2 pv", kauppa: "store-a.example" },
      { nimi: "Apple MacBook Air 13", hinta: "1 399 €", toimitus: "1 pv", kauppa: "store-c.example" },
      { nimi: "ASUS ExpertBook B9", hinta: "1 650 €", toimitus: "7 pv", kauppa: "store-b.example" },
    ],
  })}[/NANCY_RESULTS]`;

function isoDateInDays(days) {
  const d = new Date(Date.now() + days * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function replyFor(text) {
  if (/kannettava/i.test(text)) return confirmationReply;
  if (/hotelli/i.test(text)) return travelReply;
  if (/vaihtoehdot|näytä/i.test(text)) return resultsReply;
  return "Selvä, jatkan tällä.";
}

const browser = await chromium.launch({ executablePath: browserPath });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "fi-FI" });
  await context.addInitScript(([key, url]) => {
    try { localStorage.setItem(key, JSON.stringify({ url, token: "demo-token" })); } catch { }
  }, ["nancy-mobile-poc", A2A_URL]);
  await context.route(PAGE_URL, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: html }));
  await context.route(A2A_URL, (route) => {
    const req = JSON.parse(route.request().postData() ?? "{}");
    const text = req.params?.message?.parts?.map((p) => p.text).join(" ") ?? "";
    const task = {
      id: "task-demo",
      contextId: "ctx-demo",
      status: { state: "TASK_STATE_COMPLETED" },
      artifacts: [{ parts: [{ text: replyFor(text) }] }],
    };
    return route.fulfill({ contentType: "application/json", body: JSON.stringify({ jsonrpc: "2.0", id: req.id, result: { task } }) });
  });

  // Each shot starts from a fresh page so earlier clicks don't leak in.
  async function freshConversation(firstMessage) {
    const page = await context.newPage();
    await page.goto(PAGE_URL);
    await page.fill("#text", firstMessage);
    await page.press("#text", "Enter");
    await page.getByRole("button", { name: "Etene näillä tiedoilla" }).waitFor();
    return page;
  }
  // Two images per state: what the phone shows (chat scrolled to the
  // bottom), and the whole conversation with the chat's own scroll area
  // expanded, since #log scrolls internally and a page screenshot alone
  // would cut it off.
  async function shot(page, name) {
    await page.waitForTimeout(150);
    await page.evaluate(() => { const log = document.getElementById("log"); log.scrollTop = log.scrollHeight; });
    const file = join(outDir, `${name}.png`);
    await page.screenshot({ path: file });
    const expand = await page.addStyleTag({ content: "html, body { height: auto !important; } #log { overflow: visible !important; flex: none !important; }" });
    const fullFile = join(outDir, `${name}-full.png`);
    await page.screenshot({ path: fullFile, fullPage: true });
    await expand.evaluate((el) => el.remove());
    console.log(file);
  }

  const ask = "Osta toimistolle uusi kannettava";

  let page = await freshConversation(ask);
  await shot(page, "01-confirmation-menu");
  await page.getByRole("button", { name: "Tarkenna lomakkeella" }).click();
  await shot(page, "02-form-editor");
  await page.getByLabel("Montako kappaletta").fill("1.5");
  await page.getByRole("button", { name: "Lähetä", exact: true }).first().click();
  await shot(page, "02a-form-error");
  await page.getByLabel("Enimmäishinta (EUR) *").fill("1500");
  await page.locator('input[type="date"]').fill(isoDateInDays(10));
  await page.getByRole("button", { name: "enemmän" }).click();
  await page.getByRole("button", { name: "enemmän" }).click();
  await page.getByLabel("Pakolliset ominaisuudet").fill("16 Gt muistia, 14 tuuman näyttö");
  await shot(page, "02b-form-filled");
  await page.close();

  page = await freshConversation(ask);
  await page.getByRole("button", { name: "Selvitä vaihtoehdot ensin" }).click();
  await shot(page, "03-gather-choice");
  await page.getByRole("button", { name: "Rajaa lomakkeella mitä haetaan" }).click();
  await shot(page, "04-gather-form");
  await page.close();

  page = await freshConversation(ask);
  await page.getByRole("button", { name: "Kuvaile tekstillä" }).click();
  await shot(page, "05-free-text");
  await page.close();

  page = await freshConversation("Varaa hotelli Tampereelta");
  await page.getByRole("button", { name: "Tarkenna lomakkeella" }).click();
  await shot(page, "08-travel-form");
  await page.getByLabel("alkaen").fill(isoDateInDays(14));
  await page.getByLabel("päättyen").fill(isoDateInDays(16));
  await page.getByLabel("vähintään").fill("80");
  await page.getByLabel("enintään").fill("140");
  await page.getByRole("button", { name: "enemmän" }).click();
  await page.getByRole("button", { name: "enemmän" }).click();
  await page.getByLabel("Muuta huomioitavaa").fill("aamiainen ja pysäköinti");
  await shot(page, "09-travel-form-filled");
  await page.getByRole("button", { name: "Lähetä", exact: true }).first().click();
  await page.getByText("Selvä, jatkan tällä.").waitFor();
  await shot(page, "10-travel-form-sent");
  await page.close();

  page = await context.newPage();
  await page.goto(PAGE_URL);
  await page.fill("#text", "Näytä löydetyt vaihtoehdot");
  await page.press("#text", "Enter");
  await page.getByRole("button", { name: "Listana" }).waitFor();
  await shot(page, "06-results-list");
  await page.getByRole("button", { name: "Lomakkeena" }).click();
  await shot(page, "07-results-cards");
  await page.close();
} finally {
  await browser.close();
}
