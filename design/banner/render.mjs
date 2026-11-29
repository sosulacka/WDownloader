import { writeFile } from "node:fs/promises";
import { analyze, app, openDemo, screenshot, startBrowser, startStaticServer } from "../../scripts/design-audit/browser.mjs";

process.env.WD_DEMO_STATIC ??= "1";
const banner = "docs/assets/banner";
const screens = "docs/assets/screens";
const server = await startStaticServer();
const browser = await startBrowser();
const copy = {
  ru: "Видео и аудио с YouTube, VK Видео, Twitch, TikTok и SoundCloud. С обрезкой до скачивания.",
  en: "Download video and audio from YouTube, VK Video, Twitch, TikTok and SoundCloud. Trim before saving.",
};
const measurements = {};

async function capture(theme, language) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 740 }, deviceScaleFactor: 2 });
  try {
    const page = await openDemo(context, app, { theme, language, motion: false, analysisDelay: 90 });
    await analyze(page);
    await screenshot(page, screens + "/downloads-" + theme + "-" + language + ".png");
    await page.locator(".preview-toggle").click();
    await page.locator(".preview-play").click();
    await page.locator(".video-stage.loaded").waitFor();
    await page.locator(".trim-switch").click();
    await page.locator(".trim-fields").scrollIntoViewIfNeeded();
    await screenshot(page, screens + "/trim-" + theme + "-" + language + ".png");
    const queue = await openDemo(context, app, { theme, language, scenario: "queue", motion: false });
    await queue.locator(".job-row").first().waitFor();
    await screenshot(queue, screens + "/queue-" + theme + "-" + language + ".png");
    await queue.locator(".nav-item").nth(2).click();
    await screenshot(queue, screens + "/settings-" + theme + "-" + language + ".png");
  } finally {
    await context.close();
  }
}

async function render(name, theme, language, height) {
  const page = await browser.newPage({ viewport: { width: 2560, height }, deviceScaleFactor: 1 });
  try {
    await page.goto(server.url + "/design/banner/index.html");
    const proof = await page.evaluate(async ({ name, theme, language, message }) => {
      const root = document.documentElement;
      root.dataset.theme = theme;
      root.dataset.layout = name;
      root.lang = language;
      document.querySelector("#promise").textContent = message;
      const image = document.querySelector("#screen");
      image.src = "/docs/assets/screens/downloads-" + theme + "-" + language + ".png";
      await Promise.all([image.decode(), document.fonts.ready]);
      return ["h1", "p"].map((selector) => {
        const node = document.querySelector(selector);
        const box = node.getBoundingClientRect();
        return { selector, x: box.x, y: box.y, width: box.width, height: box.height,
          color: getComputedStyle(node).color, background: getComputedStyle(document.body).backgroundColor };
      });
    }, { name, theme, language, message: copy[language] });
    const path = banner + "/banner-" + name + "-" + language + ".png";
    await screenshot(page, path);
    measurements[name + "-" + language] = await page.evaluate(async ({ proof, path }) => {
      const src = new Image();
      src.src = "/" + path;
      await src.decode();
      const canvas = document.createElement("canvas");
      canvas.width = src.width;
      canvas.height = src.height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(src, 0, 0);
      function luma(pixel) {
        return [0.2126, 0.7152, 0.0722].reduce((sum, weight, channel) => {
          const value = pixel[channel] / 255;
          return sum + weight * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
        }, 0);
      }
      return proof.map(({ selector, x, y, width, height, color }) => {
        const glyph = color.match(/\d+/g).map(Number);
        const bg = ctx.getImageData(x - 8, y, 1, 1).data;
        const pixels = ctx.getImageData(x, y, width, height).data;
        let count = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i] === glyph[0] && pixels[i + 1] === glyph[1] && pixels[i + 2] === glyph[2]) count++;
        }
        const a = luma(glyph);
        const b = luma(bg);
        const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
        if (!count || ratio < 4.5) throw new Error("Banner contrast below 4.5:1 for " + selector);
        return { selector, glyphPixels: count, contrast: Number(ratio.toFixed(2)) };
      });
    }, { proof, path });
  } finally {
    await page.close();
  }
}

try {
  for (const language of ["ru", "en"]) {
    for (const theme of ["dark", "light"]) await capture(theme, language);
    for (const variant of ["dark", "light", "social"]) {
      await render(variant, variant === "light" ? "light" : "dark", language, variant === "social" ? 1280 : 800);
    }
  }
  await writeFile(banner + "/contrast.json", JSON.stringify(measurements, null, 2) + "\n");
} finally {
  await browser.close();
  server.close();
}

