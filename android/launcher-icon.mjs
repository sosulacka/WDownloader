import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const androidNamespace = "http://schemas.android.com/apk/res/android";

export function writeLauncherIcon(source, resources) {
  const svg = readFileSync(source, "utf8");
  const tile = svg.match(/<rect\b[^>]*>/)?.[0];
  const mark = svg.match(/<path\b[^>]*>/)?.[0];
  const background = tile?.match(/\sfill="(#[\da-f]{6})"/i)?.[1];
  const stroke = mark?.match(/\sstroke="(#[\da-f]{6})"/i)?.[1];
  const width = mark?.match(/\sstroke-width="(\d+(?:\.\d+)?)"/)?.[1];
  const path = mark?.match(/\sd="([\d\s.,A-Za-z+-]+)"/)?.[1];
  if (!svg.includes('viewBox="0 0 32 32"') || !background || !stroke || !width || !path) {
    throw new Error("Expected a 32×32 Wdownloader SVG with a background and a stroked path.");
  }

  function write(resource, xml) {
    const file = join(resources, resource);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, xml);
  }

  // Лаунчер показывает центральные 72 dp из слоя 108 dp.
  write("drawable/wdownloader_launcher_mark.xml", `<vector xmlns:android="${androidNamespace}"
    android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
  <group android:scaleX="2.25" android:scaleY="2.25" android:translateX="18" android:translateY="18">
    <path android:pathData="${path}" android:strokeColor="${stroke}" android:strokeWidth="${width}"
        android:strokeLineCap="round" android:strokeLineJoin="round" />
  </group>
</vector>
`);
  write("values/ic_launcher_background.xml", `<resources>
  <color name="ic_launcher_background">${background}</color>
</resources>
`);
  const foreground = "@drawable/wdownloader_launcher_mark";
  for (const sdk of [26, 33]) {
    const monochrome = sdk >= 33 ? `\n  <monochrome android:drawable="${foreground}" />` : "";
    write(`mipmap-anydpi-v${sdk}/ic_launcher.xml`, `<adaptive-icon xmlns:android="${androidNamespace}">
  <background android:drawable="@color/ic_launcher_background" />
  <foreground android:drawable="${foreground}" />${monochrome}
</adaptive-icon>
`);
  }
}
