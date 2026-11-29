import { access, mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve, sep } from "node:path";
import { installDemo } from "../demo/fixtures.mjs";

export let app = process.env.WD_DEMO_URL || "http://127.0.0.1:1420/";
export const revision = process.env.WD_LEGAL_REVISION || (await readFile("legal/revision.txt", "utf8")).trim();
export const output = "docs/design-audit";

export async function startBrowser() {
  const { chromium } = await import("playwright").catch(() => import("../../.tools-cache/design-audit/node_modules/playwright/index.mjs"));
  let executablePath = process.env.WD_BROWSER;
  if (!executablePath && process.platform === "win32") {
    const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
    executablePath = await access(chrome).then(() => chrome, () => undefined);
  }
  return chromium.launch({ executablePath, args: ["--disable-dev-shm-usage"] });
}

export async function startStaticServer() {
  const root = resolve(".");
  const baseline = process.env.WD_AUDIT_BASELINE;
  const appBuild = baseline ? `${baseline}/dist` : process.env.WD_DEMO_STATIC ? "/dist" : null;
  const types = { html: "text/html", css: "text/css", js: "text/javascript", mjs: "text/javascript", svg: "image/svg+xml", png: "image/png", woff2: "font/woff2", webm: "video/webm" };
  const server = createServer(async (req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const isPublicAsset = /^\/(?:installer\/ui\/|design\/banner\/|docs\/assets\/|public\/favicon\.svg$|\.tools-cache\/demo-workshop\.webm$)/.test(pathname);
    if (pathname.includes("\\") || pathname.split("/").includes("..") ||
        (!isPublicAsset && !(appBuild && (pathname === "/" || /^\/(?:_astro\/|theme-init\.js$|favicon\.svg$)/.test(pathname))))) {
      return res.writeHead(404).end();
    }
    const shared = !baseline && pathname.match(/^\/installer\/ui\/(tokens|shared-controls|shared-credits)\.css$/);
    const source = shared ? `/src/styles/${shared[1]}.css`
      : baseline && pathname.startsWith("/installer/") ? `${baseline}${pathname}`
      : appBuild && (pathname === "/" || /^\/(?:_astro\/|theme-init\.js$|favicon\.svg$)/.test(pathname)) ? `${appBuild}${pathname === "/" ? "/index.html" : pathname}` : pathname;
    const path = resolve(root, `.${source}`);
    if (!path.startsWith(root + sep)) return res.writeHead(403).end();
    try {
      const data = await readFile(path);
      res.writeHead(200, { "Content-Type": types[path.split(".").at(-1)] || "application/octet-stream" }).end(data);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve, reject) => server.listen(0, "127.0.0.1", resolve).once("error", reject));
  const url = `http://127.0.0.1:${server.address().port}`;
  if (appBuild) app = `${url}/`;
  return { url, close: () => server.close() };
}

export async function openDemo(context, url, options = {}) {
  const page = await context.newPage();
  const staticAssets = process.env.WD_AUDIT_BASELINE || process.env.WD_DEMO_STATIC;
  await page.addInitScript(installDemo, { revision, mediaPath: resolve(".tools-cache/demo-workshop.webm").replaceAll("\\", "/"), ...(staticAssets ? { mediaUrl: "/.tools-cache/demo-workshop.webm" } : {}), ...options });
  await page.goto(`${url}?demo=1`);
  if (url.includes("installer")) await page.locator(".screen.active").waitFor();
  else if (options.consent !== false) await page.locator(".nav-item").first().waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return page;
}

export async function screenshot(page, path, extra = {}) {
  await mkdir(resolve(path, ".."), { recursive: true });
  await page.screenshot({ path, timeout: 30000, ...extra });
}

export async function analyze(page, target = "video") {
  await page.locator(".url-input input").fill(`https://youtu.be/demo-${target}`);
  await page.locator(".url-form button[type=submit]").click();
  if (target === "error") await page.locator(".inline-error").waitFor();
  else if (target !== "loading") await page.locator(".video-card:not(.loading)").waitFor();
}
