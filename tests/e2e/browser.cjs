const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { chromium } = require("playwright");
const axe = require.resolve("axe-core/axe.min.js");

const origin = new URL(process.env.QA_BASE_URL || "http://localhost:3017");
if (!["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)) {
  throw new Error("The browser test creates learners. Use a disposable loopback instance.");
}
const problem = "/problems/checkpoint-counter";
const email = "browser-" + randomUUID() + "@example.test";
const password = randomUUID() + "Xa9!";
const code = "// Saved Java draft " + randomUUID();
const note = "I will trace each counter change " + randomUUID();

async function checkAccessibility(page, label) {
  await page.addScriptTag({ path: axe });
  const violations = await page.evaluate(async () => {
    const report = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
    return report.violations.filter(v => v.impact === "critical" || v.impact === "serious")
      .map(v => ({ id: v.id, selectors: v.nodes.map(n => n.target) }));
  });
  assert.deepEqual(violations, [], label + " has serious accessibility issues");
}

async function save(page, button) {
  const response = page.waitForResponse(r => r.request().method() === "POST" &&
    new URL(r.url()).pathname === problem);
  await page.getByRole("button", { name: button, exact: true }).click();
  assert.equal((await response).status(), 200, button);
}

async function main() {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ baseURL: origin.origin, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto("/dashboard");
    assert.equal(new URL(page.url()).pathname, "/login");
    await page.goto("/register");
    await page.locator('input[name="name"]').fill("Browser Learner");
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="password"]').fill(password);
    await page.locator('form button[type="submit"], form button:not([type])').first().click();
    await page.waitForURL("**/dashboard");
    await checkAccessibility(page, "Desktop dashboard");
    assert.equal(await page.locator(".stat-card").filter({ hasText: /^Problems solved/ }).locator("strong").innerText(), "0");
    await page.goto("/roadmaps");
    await page.locator('a[href="/roadmaps/striver-a2z"]').first().click();
    await page.locator('a[href="' + problem + '"]').first().click();
    const editor = page.getByLabel("Code editor", { exact: true });
    await editor.fill(code);
    await save(page, "Save draft");
    await page.getByLabel("Practice note", { exact: true }).fill(note);
    await save(page, "Save note");
    await page.getByLabel("Progress", { exact: true }).selectOption("solved");
    await save(page, "Save progress");
    await page.reload();
    assert.equal(await editor.inputValue(), code);
    assert.equal(await page.getByLabel("Practice note", { exact: true }).inputValue(), note);
    assert.equal(await page.getByLabel("Progress", { exact: true }).inputValue(), "solved");
    await page.goto("/analytics");
    assert.equal(await page.locator(".stat-card").filter({ hasText: /^Problems solved/ }).locator("strong").innerText(), "1");
    await page.goto("/notes");
    assert.match(await page.locator("main").innerText(), new RegExp(note));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dashboard");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "Mobile dashboard overflows");
    await checkAccessibility(page, "Mobile dashboard");
    await page.goto(problem);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "Mobile workspace overflows");
    await page.getByRole("button", { name: "Editor", exact: true }).click();
    assert.equal(await editor.inputValue(), code);
    await context.close();

    const fresh = await browser.newContext({ baseURL: origin.origin });
    const signin = await fresh.newPage();
    await signin.goto("/login");
    await signin.locator('input[name="email"]').fill(email);
    await signin.locator('input[name="password"]').fill(password);
    await signin.locator('form button[type="submit"], form button:not([type])').first().click();
    await signin.waitForURL("**/dashboard");
    assert.equal(await signin.locator(".stat-card").filter({ hasText: /^Problems solved/ }).locator("strong").innerText(), "1");
    await fresh.close();
    assert.deepEqual(pageErrors, []);
    console.log("PASS browser: sign-up, roadmap, editor, note, progress, analytics, new session, desktop/mobile checks and axe");
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
