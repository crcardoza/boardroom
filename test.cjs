const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 850 },
    });
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    const has = (text) =>
      page.getByText(text, { exact: false }).first().waitFor();
    const fill = (id, value) => page.fill("#" + id, value);
    async function peer(text) {
      const other = await browser.newPage();
      try {
        await other.goto(page.url());
        await other.getByText(text).first().waitFor({ timeout: 6000 });
      } finally {
        await other.close();
      }
    }
    const response = await page.goto(
      process.env.URL_TEST || "http://127.0.0.1:8090/",
    );
    assert.equal(response.status(), 200);
    assert.equal(await page.title(), "Boardroom");
    await page.getByText("Ink color",{exact:true}).first().waitFor();
    const box = await page.locator("canvas").boundingBox();
    await page.mouse.move(box.x + 35, box.y + 30);
    await page.mouse.down();
    await page.mouse.move(box.x + 95, box.y + 100, { steps: 8 });
    await page.mouse.up();
    await has("1 stroke");
    await peer("1 stroke");
    await click("Undo");
    await has("0 strokes");
    await click("Español");
    assert.equal(await page.locator("html").getAttribute("lang"), "es");
    await page.setViewportSize({ width: 360, height: 800 });
    await page.reload();
    await page.getByRole("button", { name: "English" }).waitFor();
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    await click("English");
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.deepEqual(errors, []);
    console.log("PASS Boardroom");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
