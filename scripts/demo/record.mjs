import { spawn } from "node:child_process";
import { access, mkdir, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { app, openDemo, startBrowser, startStaticServer } from "../design-audit/browser.mjs";

const target = "docs/assets/demo";
process.env.WD_DEMO_STATIC ??= "1";
const cache = ".tools-cache";
const limit = 3_000_000;
const ffmpeg = process.env.WD_FFMPEG || (process.platform === "win32" && await access("tools/ffmpeg.exe").then(() => true, () => false)
  ? resolve("tools/ffmpeg.exe") : "ffmpeg");
const pause = (page, duration = 500) => page.waitForTimeout(duration);
const toolFile = cache + "/demo-workshop.webm";
await mkdir(cache, { recursive: true });
await mkdir(target, { recursive: true });

async function encode(args) {
  await new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
    child.on("error", reject);
    child.on("exit", (status) => status === 0 ? resolve() : reject(new Error("FFmpeg exited with " + status)));
  });
}

if (await access(toolFile).then(() => false, () => true)) {
  await encode(["-f", "lavfi", "-i", "color=c=0x27282d:s=640x360:r=12:d=96",
    "-f", "lavfi", "-i", "sine=frequency=196:sample_rate=48000:duration=96",
    "-vf", "drawbox=x=64:y=72:w=512:h=216:t=fill:c=0x484654,drawbox=x=92:y=136:w=456:h=88:t=fill:c=0xdb7857",
    "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "36", "-c:a", "libopus", "-b:a", "36k", toolFile]);
}

async function press(page, selector) {
  const control = page.locator(selector).first();
  await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();
  if (!box) throw new Error("Missing control " + selector);
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 12 });
  await pause(page, 96);
  await control.click();
}

async function result(page) {
  await page.locator(".url-input input").pressSequentially("https://youtu.be/demo-video", { delay: 18 });
  await pause(page, 220);
  await press(page, ".analyze-button");
  await page.locator(".video-card:not(.loading)").waitFor();
  await pause(page, 550);
}

const scenes = {
  async hero(page, poster) {
    await result(page);
    await poster();
    await press(page, ".download-button");
    await page.locator(".job-row.completed").waitFor();
    await page.locator(".job-row.completed").scrollIntoViewIfNeeded();
  },
  async trim(page, poster) {
    await result(page);
    await press(page, ".preview-toggle");
    await press(page, ".preview-play");
    await page.locator(".video-stage.loaded").waitFor();
    await press(page, ".trim-switch");
    await page.locator(".trim-handle.end").scrollIntoViewIfNeeded();
    const start = await page.locator(".trim-handle.start").boundingBox();
    const end = await page.locator(".trim-handle.end").boundingBox();
    const y = start.y + start.height * 0.5;
    await page.mouse.move(start.x + start.width / 2, y, { steps: 10 });
    await page.mouse.down();
    await page.mouse.move(start.x + (end.x - start.x) * .26, y, { steps: 30 });
    await page.mouse.up();
    await page.locator(".time-field input").last().fill("01:12.0");
    await page.locator(".time-field input").last().press("Enter");
    await pause(page, 380);
    await poster();
    await press(page, ".download-button");
  },
  async queue(page, poster) {
    await page.locator(".job-row.failed").waitFor();
    await poster();
    await press(page, ".job-row.downloading .job-actions button:first-child");
    await pause(page, 500);
    await press(page, ".job-row.failed .job-actions button:first-child");
    await pause(page, 2100);
  },
  async themes(page, poster) {
    await press(page, ".theme-flip");
    await pause(page, 650);
    await press(page, ".nav-item:nth-child(3)");
    await page.getByRole("button", { name: "85%", exact: true }).click();
    await pause(page, 520);
    await poster();
    await page.getByRole("button", { name: "125%", exact: true }).click();
    await pause(page, 500);
    await press(page, ".theme-flip");
  },
  async "first-run"(page, poster) {
    await page.locator(".installation-failed").waitFor();
    await poster();
    await press(page, ".manual-toggle");
    await pause(page, 500);
    await press(page, ".manual-install button.button");
  },
  async installer(page, poster) {
    await poster();
    await press(page, "#launch");
    await press(page, "#install");
    await page.locator('[data-screen="done"].active').waitFor();
    await pause(page, 2200);
  },
  async player(page, poster) {
    await press(page, ".job-row.completed .job-actions button:first-child");
    await page.locator(".playback-modal .video-stage.loaded").waitFor();
    await press(page, ".playback-modal .player-play");
    await press(page, ".playback-modal .speed-select [role=combobox]");
    await page.getByRole("option", { name: /1[.,]5/ }).click();
    await press(page, ".playback-modal .loop-button");
    await poster();
    await pause(page, 1700);
  },
};

async function record(browser, server, name, theme) {
  const installer = name === "installer";
  const orientation = installer ? { width: 760, height: 500 } : { width: 1100, height: 700 };
  const context = await browser.newContext({ viewport: orientation, deviceScaleFactor: 2 });
  const address = installer ? server.url + "/installer/ui/index.html" : app;
  const scenario = name === "queue" || name === "player" ? "queue" : name === "first-run" ? "tools-error" : "empty";
  const filename = name + (theme === "light" ? "-light" : "");
  const path = target + "/" + filename;
  const directory = join(cache, "demo-frames", filename);
  await mkdir(directory, { recursive: true });
  try {
    const page = await openDemo(context, address, { theme, scenario, analysisDelay: 640 });
    await page.evaluate(() => {
      const pointer = document.createElement("div");
      pointer.style.cssText = "display:none;position:fixed;z-index:1000;width:14px;height:14px;border-radius:50%;background:#edab91;border:2px solid #29170f;pointer-events:none;transform:translate(-50%,-50%)";
      document.body.append(pointer);
      window.addEventListener("pointermove", ({ clientX, clientY }) => {
        const zoom = Number(getComputedStyle(document.documentElement).zoom) || 1;
        pointer.style.display = "block";
        pointer.style.left = clientX / zoom + "px";
        pointer.style.top = clientY / zoom + "px";
      });
      window.addEventListener("pointerdown", () => pointer.animate([
        { boxShadow: "0 0 0 2px #edab91" }, { boxShadow: "0 0 0 14px #edab9100" },
      ], 320));
    });
    const cdp = await context.newCDPSession(page);
    const frames = [];
    cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
      void cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
      frames.push({ data, time: metadata.timestamp || Date.now() / 1000 });
    });
    await cdp.send("Page.startScreencast", { format: "png", maxWidth: 1100, maxHeight: 800, everyNthFrame: 1 });
    await pause(page, 440);
    await scenes[name](page, async () => { await pause(page, 130); await writeFile(path + ".png", Buffer.from(frames.at(-1).data, "base64")); });
    await pause(page, 750);
    await cdp.send("Page.stopScreencast");
    const recording = frames.slice();
    if (recording.length < 2) throw new Error("Incomplete recording " + filename);
    const duration = recording.at(-1).time - recording[0].time + 0.7;
    const elapsed = Math.min(11.9, duration);
    const frameFiles = recording.map((_, i) => "frame-" + String(i).padStart(4, "0") + ".png");
    await Promise.all(recording.map(({ data }, index) => writeFile(join(directory, frameFiles[index]), Buffer.from(data, "base64"))));
    const script = recording.flatMap(({ time }, index) => [
      "file '" + frameFiles[index] + "'",
      "duration " + Math.max(.016, recording[index + 1] ? recording[index + 1].time - time : 0.7).toFixed(4),
    ]);
    script.push("file '" + frameFiles.at(-1) + "'");
    await writeFile(join(directory, "frames.txt"), ["ffconcat version 1.0", ...script].join("\n"));
    const input = ["-f", "concat", "-safe", "0", "-i", join(directory, "frames.txt")];
    const filter = "setpts=" + (elapsed / duration).toFixed(6) + "*PTS,fps=24,scale=1100:-2:flags=lanczos,fade=in:0:6,fade=out:st=" + Math.max(0, elapsed - .3).toFixed(2) + ":d=0.28";
    const palette = join(directory, "palette.png");
    for (const colors of [112, 80, 56, 32]) {
      await encode([...input, "-t", elapsed.toFixed(2), "-vf", filter + ",palettegen=max_colors=" + colors + ":stats_mode=diff", "-frames:v", "1", "-update", "1", palette]);
      await encode([...input, "-i", palette, "-t", elapsed.toFixed(2), "-filter_complex", "[0:v]" + filter + "[screen];[screen][1:v]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle", "-loop", "0", path + ".gif"]);
      if ((await stat(path + ".gif")).size <= limit) break;
    }
    if ((await stat(path + ".gif")).size > limit) throw new Error("GIF exceeds 3 MB " + filename);
    await encode([...input, "-t", elapsed.toFixed(2), "-vf", filter, "-c:v", "libvpx-vp9", "-pix_fmt", "yuv420p", "-crf", "34", "-b:v", "0", path + ".webm"]);
    console.log(filename, (await stat(path + ".gif")).size + " bytes", elapsed.toFixed(2) + " s");
  } finally {
    await context.close();
  }
}

const server = await startStaticServer();
const browser = await startBrowser();
try {
  const requested = process.argv.slice(2);
  const selections = Object.keys(scenes).filter((name) => !requested.length || requested.includes(name)).map((name) => [name, "dark"]);
  if (!requested.length || requested.includes("hero")) selections.push(["hero", "light"]);
  for (const selection of selections) await record(browser, server, ...selection);
} finally {
  await browser.close();
  server.close();
}
