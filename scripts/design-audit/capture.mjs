import { writeFile } from "node:fs/promises";
import { analyze, app, openDemo, output, screenshot, startBrowser, startStaticServer } from "./browser.mjs";

const phase = process.argv[2];
if (!["before", "after"].includes(phase)) throw new Error("Specify before or after");
const dir = `${output}/${phase}`;
const browser = await startBrowser();
const server = await startStaticServer();
const matrix = [1320, 1000, 880, 820, 700].flatMap((width) =>
  ["dark", "light"].flatMap((theme) => [85, 100, 125].map((scale) => ({ width, theme, scale }))));
const measurements = {};

async function measure(page) {
  return page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    const rgb = (color) => {
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data].map((n) => n / 255);
    };
    const blend = (front, back) => {
      const alpha = front[3] + back[3] * (1 - front[3]);
      if (!alpha) return [0, 0, 0, 0];
      return [...front.slice(0, 3).map((n, i) => (n * front[3] + back[i] * back[3] * (1 - front[3])) / alpha), alpha];
    };
    const lightness = (color) => color.slice(0, 3).map((n) => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4).reduce((total, n, i) => total + n * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (front, back) => {
      const a = lightness(blend(front, back));
      const b = lightness(back);
      return Number(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2));
    };
    const token = (name) => rgb(style.getPropertyValue(`--${name}`).trim());
    const tokens = Object.fromEntries([["text", "bg"], ["text-3", "bg"], ["ink-text", "ink"], ["line-2", "surface"], ["wave-dim", "surface"], ["text-2", "surface-2"]].map(([fg, bg]) => [`${fg}/${bg}`, ratio(token(fg), token(bg))]));
    const elements = [...document.querySelectorAll("button,input,select,a,h1,h2,h3,p,label,small,[role=slider],[role=progressbar],span")].filter((el) => el.getClientRects().length).map((el) => {
      const css = getComputedStyle(el);
      const { width, height } = el.getBoundingClientRect();
      let bg = [0, 0, 0, 0];
      for (let parent = el; parent && bg[3] < 1; parent = parent.parentElement) bg = blend(bg, rgb(getComputedStyle(parent).backgroundColor));
      return { element: el.tagName, class: el.getAttribute("class"), label: (el.getAttribute("aria-label") || el.textContent).trim().slice(0, 65), size: css.fontSize, radius: css.borderRadius, duration: css.transitionDuration, userSelect: css.userSelect, width: Math.round(width), height: Math.round(height), textContrast: ratio(rgb(css.color), bg), borderContrast: css.borderTopWidth === "0px" ? null : ratio(rgb(css.borderTopColor), bg) };
    });
    return { tokens, elements, horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
  });
}

async function desktop({ width, theme, scale }) {
  const height = ({ 1320: 900, 1000: 700, 880: 600, 820: 600, 700: 500 })[width];
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
  const suffix = `${theme}-${width}-${scale}`;
  const shot = async (page, name, evidence = false) => {
    await screenshot(page, `${dir}/${name}-${suffix}.png`);
    if (evidence && width === 1320 && scale === 100) measurements[`${name}-${theme}`] = await measure(page);
  };
  let page = await openDemo(context, app, { theme, scale, analysisDelay: 1300 });
  await shot(page, "downloads-empty", true);
  await page.locator(".url-input input").focus();
  await page.keyboard.press("Tab");
  await page.waitForTimeout(550);
  await shot(page, "keyboard-focus-tooltip", true);
  await page.locator(".side-link").last().click();
  await shot(page, "help");
  await page.keyboard.press("Escape");
  await page.locator(".brand .brand-logo").click({ clickCount: 3 });
  await shot(page, "credits");
  await page.keyboard.press("Escape");
  await page.locator(".nav-item").nth(1).click();
  await shot(page, "history-empty", true);
  await page.locator(".nav-item").nth(2).click();
  await shot(page, "settings", true);
  const settingsCards = await page.locator(".settings-card").all();
  if (width === 1320 && scale === 100) {
    for (const [index, card] of settingsCards.entries()) {
      await card.scrollIntoViewIfNeeded();
      await shot(page, `settings-section-${index + 1}`, true);
    }
  }
  await page.locator(".nav-item").first().click();
  await analyze(page, "loading");
  await shot(page, "analysis-pending", true);
  await page.locator(".video-card:not(.loading)").waitFor();
  await shot(page, "analysis-video", true);
  await page.locator(".preview-toggle").click();
  await page.locator(".media-editor").scrollIntoViewIfNeeded();
  await shot(page, "trim", true);
  await analyze(page, "audio");
  await shot(page, "analysis-audio", true);
  await analyze(page, "error");
  await shot(page, "analysis-error", true);
  await page.close();

  page = await openDemo(context, app, { theme, scale, scenario: "queue" });
  await page.locator(".job-row").first().waitFor();
  await shot(page, "queue", true);
  await page.locator(".job-row.completed .job-actions button").first().click();
  await page.locator(".modal-backdrop").waitFor();
  await shot(page, "player", true);
  await page.keyboard.press("Escape");
  await page.locator(".nav-item").nth(1).click();
  await shot(page, "history-filled", true);
  await page.locator(".queue-search input").fill("XYZ non-matching file");
  await shot(page, "history-no-results");
  await page.close();

  page = await openDemo(context, app, { theme, scale, scenario: "tools-error" });
  await page.locator(".toolchain-banner").waitFor();
  await shot(page, "tools-indeterminate", true);
  await page.waitForTimeout(1750);
  await shot(page, "tools-progress", true);
  await page.locator(".installation-failed").waitFor();
  const manual = page.locator(".toolchain-banner button[aria-expanded]");
  if (await manual.count() && await manual.getAttribute("aria-expanded") === "false") await manual.click();
  await shot(page, "tools-manual", true);
  await page.locator(".side-link").first().click();
  await page.locator(".toast").first().waitFor();
  await shot(page, "toast", true);
  await context.close();
}

async function installer(theme, language) {
  const context = await browser.newContext({ viewport: { width: 760, height: 500 }, deviceScaleFactor: 2 });
  for (const scenario of ["setup", "confirm", "error"]) {
    const page = await openDemo(context, `${server.url}/installer/ui/index.html`, { theme, language, scenario });
    const shot = async (name) => {
      await screenshot(page, `${dir}/installer-${name}-${theme}-${language}.png`);
      measurements[`installer-${name}-${theme}-${language}`] = await measure(page);
    };
    if (scenario !== "error") await shot(scenario);
    if (scenario !== "confirm") {
      await page.locator("#launch").click();
      await page.locator("#install").click();
      if (scenario === "setup") {
        await page.waitForTimeout(1050);
        await shot("progress");
        await page.locator('[data-screen="done"].active').waitFor();
        await shot("done");
      } else {
        await page.locator("#setup-error, #install-error").filter({ visible: true }).first().waitFor();
        await shot("error");
      }
    }
    await page.close();
  }
  await context.close();
}

try {
  const selected = process.env.WD_AUDIT_QUICK ? matrix.filter(({ width, scale }) => width === 1320 && scale === 100) : matrix;
  const failures = [];
  await Promise.all([0, 1, 2, 3].map(async (worker) => {
    for (const item of selected.filter((_, i) => i % 4 === worker)) {
      try { await desktop(item); }
      catch (error) { failures.push(String(error)); console.error(item, String(error)); }
    }
  }));
  await Promise.all(["dark", "light"].flatMap((theme) => ["ru", "en"].map((language) => installer(theme, language))));
  await writeFile(`${dir}/measurements.json`, JSON.stringify(measurements, null, 2) + "\n");
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
