import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { analyze, app, openDemo, revision, screenshot, startBrowser, startStaticServer } from "./browser.mjs";

process.env.WD_DEMO_STATIC ??= "1";
const browser = await startBrowser();
const server = await startStaticServer();

try {
  const desktop = await browser.newContext({ viewport: { width: 880, height: 600 } });
  await desktop.addInitScript(() => {
    if (!localStorage.getItem("wd-legal-accepted")) {
      localStorage.setItem("wd-legal-accepted", "2026-11-29.2");
      localStorage.setItem("wd-preferences", JSON.stringify({ metadata: false }));
    }
  });
  const consent = await openDemo(desktop, app, { consent: false });
  await consent.locator(".legal-scroll").waitFor();
  assert.equal(await consent.locator(".nav-item").count(), 0);
  assert.match(await consent.locator(".legal-header p").textContent(), /Документы обновились/);
  assert.equal(await consent.locator(".legal-footer button").isDisabled(), true);
  assert.match(await consent.locator(".legal-scroll").textContent(), /Независимые форки и сборки/);
  await consent.locator(".legal-scroll").evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await consent.locator(".legal-footer input").check();
  await consent.locator(".legal-footer button").click();
  await consent.locator(".nav-item").first().waitFor();
  assert.equal(await consent.locator(".brand .wordmark").textContent(), "Downloader");
  assert.equal(await consent.evaluate(() => localStorage.getItem("wd-legal-accepted")), revision);
  assert.equal(await consent.evaluate(() => JSON.parse(localStorage.getItem("wd-preferences")).metadata), false);
  await consent.reload();
  await consent.locator(".nav-item").first().waitFor();
  assert.equal(await consent.locator(".legal-scroll").count(), 0);
  const devOnly = /function installDemo|demo-workshop\.webm/.test(await readFile("dist/index.html", "utf8"));
  assert.equal(devOnly, false);
  await desktop.close();
  console.log("Consent and retention verified");

  for (const theme of ["dark", "light"]) {
    const phone = await browser.newContext({
      viewport: { width: 380, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
      userAgent: "Mozilla/5.0 (Linux; Android 12; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",
    });
    const page = await openDemo(phone, app, { theme, scenario: "queue", motion: false });
    await page.locator(".mobile-wordmark .logo-mark").waitFor();
    assert.equal(await page.locator(".mobile-wordmark .wordmark").textContent(), "Downloader");
    assert.equal(await page.locator(".window-titlebar").isHidden(), true);
    assert.equal(await page.locator(".mobile-wordmark img").getAttribute("src"), "/favicon.svg");
    const rail = await page.locator(".sidebar").boundingBox();
    assert.ok(rail.y > 650 && rail.width >= 370);
    await page.locator(".job-row").first().waitFor();
    await screenshot(page, "docs/design-audit/after/android-queue-" + theme + "-380.png");
    await analyze(page);
    await screenshot(page, "docs/design-audit/after/android-video-" + theme + "-380.png");
    await page.locator(".nav-item").nth(2).click();
    await screenshot(page, "docs/design-audit/after/android-settings-" + theme + "-380.png");
    assert.equal(await page.locator(".ytdlp-updater").count(), 0);
    await page.getByRole("button", { name: "125%", exact: true }).click();
    assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue("--browser-zoom")), "1.25");
    const inside = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    assert.equal(inside, true);

    await page.setViewportSize({ width: 360, height: 800 });
    const language = page.locator(".topbar .language-switch");
    const ru = language.getByRole("button", { name: "RU", exact: true });
    const en = language.getByRole("button", { name: "EN", exact: true });
    const before = [await ru.boundingBox(), await en.boundingBox()];
    assert.equal(before[0].y, before[1].y);
    assert.ok(Math.abs(before[0].width - before[1].width) < 1);
    await en.tap();
    assert.equal(await en.getAttribute("aria-pressed"), "true");
    assert.deepEqual([await ru.boundingBox(), await en.boundingBox()], before);
    await ru.tap();

    const logo = page.locator(".mobile-wordmark .brand-logo");
    const bounds = await logo.boundingBox();
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    for (let count = 0; count < 3; count++) await page.touchscreen.tap(x, y);
    await page.locator(".credits-modal").waitFor();
    await page.locator(".credits-modal button[data-initial-focus]").tap();
    await page.locator(".credits-modal").waitFor({ state: "detached" });
    await page.locator(".nav-item").first().tap();
    await page.locator(".preview-toggle").tap();
    await page.locator(".trim-switch").tap();
    await page.getByRole("button", { name: "Увеличить масштаб шкалы" }).tap();
    assert.equal(await page.locator(".editor-body").evaluate((element) => element.scrollWidth <= element.clientWidth), true);
    if (theme === "dark") {
      const signIn = await openDemo(phone, app, { scenario: "youtube-sign-in" });
      const url = "https://youtu.be/jNQXAC9IVRw";
      await signIn.locator(".url-input input").fill(url);
      await signIn.locator(".analyze-button").click();
      await signIn.evaluate(() => {
        window.addEventListener("demo-youtube-open", (event) => { window.openedYouTube = event.detail; }, { once: true });
      });
      await signIn.getByRole("button", { name: "Открыть в приложении YouTube" }).click();
      assert.equal(await signIn.evaluate(() => window.openedYouTube), url);
      await signIn.getByRole("button", { name: "Импортировать сессию YouTube" }).click();
      await signIn.locator(".video-card:not(.loading)").waitFor();
      assert.equal(await signIn.locator(".inline-error").count(), 0);
    }
    await phone.close();
  }
  console.log("Android layout, language switch, credits and trim editor verified at 125%; YouTube action verified");

  const test = await browser.newContext({ viewport: { width: 880, height: 600 }, reducedMotion: "reduce" });
  const page = await openDemo(test, app, { scale: 85 });
  const devtools = await test.newCDPSession(page);
  await devtools.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const data = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.setData("text/uri-list", "https://youtu.be/demo-video");
    return transfer;
  });
  await page.locator(".app-shell").dispatchEvent("drop", { dataTransfer: data });
  assert.equal(await page.locator(".url-input input").inputValue(), "https://youtu.be/demo-video");
  await page.locator(".analyze-button").click();
  await page.locator(".video-card:not(.loading)").waitFor();
  await page.locator(".preview-toggle").click();
  await page.locator(".trim-switch").click();
  await page.locator(".trim-handle.start").focus();
  await page.keyboard.press("ArrowRight");
  const handle = await page.locator(".trim-handle.start").boundingBox();
  assert.ok(handle.width >= 24 && handle.height >= 24);
  assert.ok(Number(await page.locator(".trim-handle.start").getAttribute("aria-valuenow")) > 0);
  assert.ok(await page.locator(".trim-handle.start").evaluate((element) =>
    element.matches(":focus-visible") && Number.parseFloat(getComputedStyle(element).outlineWidth) >= 1));
  const animation = await page.locator(".trim-handle.start").evaluate((element) => Number.parseFloat(getComputedStyle(element).animationDuration));
  assert.ok(animation < 0.001);
  const ticks = page.locator(".timeline-ticks span");
  assert.equal(await ticks.last().textContent(), "01:36.0");
  const zoomIn = page.getByRole("button", { name: "Увеличить масштаб шкалы" });
  await zoomIn.click();
  assert.equal(await ticks.last().textContent(), "00:48.0");
  await page.getByRole("slider", { name: "Сдвинуть видимую часть шкалы" }).press("End");
  assert.equal(await ticks.first().textContent(), "00:48.0");
  const track = await page.locator(".waveform-timeline").boundingBox();
  await page.mouse.click(track.x + track.width / 2, track.y + track.height / 2);
  assert.ok(Math.abs(Number(await page.locator(".playhead").getAttribute("aria-valuenow")) - 72) < 0.5);
  await page.getByRole("button", { name: "Уменьшить масштаб шкалы" }).click();
  assert.equal(await ticks.first().textContent(), "00:00.0");
  assert.equal(await ticks.last().textContent(), "01:36.0");
  await test.close();
  console.log("Drop, keyboard trim, timeline zoom and pointer mapping verified with 4× CPU throttling and reduced motion");
} finally {
  await browser.close();
  server.close();
}
