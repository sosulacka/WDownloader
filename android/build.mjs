import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, resolve } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const generated = join(root, "src-tauri", "gen", "android");
const cli = join(root, "node_modules", "@tauri-apps", "cli", "tauri.js");
const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: process.env.ASTRO_TELEMETRY_DISABLED ?? "1" };

function tauri(...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: root, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function patch(path, original, replacement, sentinel) {
  const file = join(generated, path);
  const text = readFileSync(file, "utf8");
  if (text.includes(sentinel)) return;
  if (!text.includes(original)) throw new Error("Tauri template changed: " + path);
  writeFileSync(file, text.replace(original, replacement));
}

if (!existsSync(join(generated, "gradlew"))) {
  tauri("android", "init", "--ci", "--skip-targets-install");
}
const manifest = "app/src/main/AndroidManifest.xml";
patch(manifest, 'android:icon="@mipmap/ic_launcher"',
  'android:allowBackup="false"\n        android:icon="@mipmap/ic_launcher"\n        android:roundIcon="@mipmap/ic_launcher_round"',
  'android:allowBackup="false"');
patch(manifest, 'android:exported="true">', 'android:exported="true"\n            android:windowSoftInputMode="adjustResize">', "adjustResize");
patch(manifest, '        </activity>', [
  '            <intent-filter>',
  '                <action android:name="android.intent.action.SEND" />',
  '                <category android:name="android.intent.category.DEFAULT" />',
  '                <data android:mimeType="text/plain" />',
  '            </intent-filter>',
  '        </activity>',
].join("\n"), 'android.intent.action.SEND');
patch("app/build.gradle.kts", "    compileSdk = 37", "    compileSdk = 36\n    packaging { jniLibs.useLegacyPackaging = true }", "useLegacyPackaging");
patch("app/build.gradle.kts", "    targetSdk = 37", "    targetSdk = 36", "targetSdk = 36");
patch("app/build.gradle.kts", "dependencies {", [
  "dependencies {",
  '    implementation("io.github.junkfood02.youtubedl-android:library:0.18.1")',
  '    implementation("io.github.junkfood02.youtubedl-android:ffmpeg:0.18.1")',
].join("\n"), "io.github.junkfood02.youtubedl-android:");
const packageDir = join(generated, "app", "src", "main", "java", "com", "wdownloader", "android");
for (const source of ["MainActivity.kt", "WdownloaderBridge.kt"]) {
  copyFileSync(join(root, "android", "native", source), join(packageDir, source));
}

const generatedIcons = join(root, ".tools-cache", "android-brand");
mkdirSync(generatedIcons, { recursive: true });
tauri("icon", join(root, "src-tauri", "icons", "icon.png"), "-o", generatedIcons);
const resources = join(generated, "app", "src", "main", "res");
cpSync(join(generatedIcons, "android"), resources, { recursive: true });
patch("app/src/main/res/values/ic_launcher_background.xml", "#FFFFFF", "#AD5039", "#AD5039");

const requested = process.argv.slice(2);
if (!requested.includes("--init-only")) {
  const defaultArgs = ["--debug", "--target", "aarch64"];
  const args = requested.length ? requested : defaultArgs;
  if (process.platform !== "win32" || args.join(" ") !== defaultArgs.join(" ")) {
    tauri("android", "build", "--apk", "--ci", ...args);
  } else {
    let stderr = "";
    const code = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [cli, "android", "build", "--apk", "--ci", ...args], {
        cwd: root, env, stdio: ["inherit", "inherit", "pipe"],
      });
      child.stderr.setEncoding("utf8");
      child.stderr.on("data", (chunk) => {
        process.stderr.write(chunk);
        stderr = (stderr + chunk).slice(-16000);
      });
      child.on("error", reject);
      child.on("close", resolve);
    });
    if (code !== 0) {
      if (!stderr.includes("Creation symbolic link is not allowed for this system")) process.exit(code ?? 1);
      packageArm64Debug();
    }
  }
}

function packageArm64Debug() {
  const abi = join(generated, "app", "src", "main", "jniLibs", "arm64-v8a");
  const library = join("aarch64-linux-android", "debug", "libwdownloader_lib.so");
  const target = env.CARGO_TARGET_DIR ? resolve(root, "src-tauri", env.CARGO_TARGET_DIR) : join(root, "src-tauri", "target");
  const destination = join(abi, "libwdownloader_lib.so");
  mkdirSync(abi, { recursive: true });
  copyFileSync(join(target, library), destination);
  if (env.NDK_HOME) {
    const strip = join(env.NDK_HOME, "toolchains", "llvm", "prebuilt", "windows-x86_64", "bin", "llvm-strip.exe");
    if (existsSync(strip)) spawnSync(strip, ["--strip-debug", destination], { stdio: "inherit" });
  }

  console.log("Packaging the compiled ARM64 library by copying it into Gradle.");
  const result = spawnSync(env.ComSpec || "cmd.exe", [
    "/d", "/c", "gradlew.bat", "--console=plain", ":app:assembleArm64Debug",
    "-x", ":app:rustBuildArm64Debug", "-PabiList=arm64-v8a", "-ParchList=arm64", "-PtargetList=aarch64",
  ], { cwd: generated, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
  console.log("APK directory:", join(generated, "app", "build", "outputs", "apk", "arm64", "debug"));
}
