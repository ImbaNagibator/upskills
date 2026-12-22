import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const OUT_DIR = path.join(process.cwd(), "public", "icons");

function logoSvg({ rounded = true, padding = 0 }: { rounded?: boolean; padding?: number }) {
  const size = 512;
  const inner = size - padding * 2;
  const scale = inner / size;
  const offset = padding;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${rounded ? 112 : 0}" fill="#1c1f1a"/>
  <g transform="translate(${offset} ${offset}) scale(${scale})">
    <path d="M132 158v108c0 58 38 92 94 92 34 0 62-13 81-37v21h56V158h-60v105c0 34-19 55-49 55s-49-21-49-55V158z" fill="#f7f3ea"/>
    <circle cx="404" cy="118" r="30" fill="#ff6b3d"/>
  </g>
</svg>`;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const iconSvg = logoSvg({ rounded: true });
  const maskableSvg = logoSvg({ rounded: false, padding: 44 });
  await writeFile(path.join(OUT_DIR, "icon.svg"), iconSvg, "utf8");

  const jobs: Array<[string, string, number]> = [
    ["icon-192.png", iconSvg, 192],
    ["icon-512.png", iconSvg, 512],
    ["icon-maskable-512.png", maskableSvg, 512],
    ["apple-touch-icon.png", maskableSvg, 180],
  ];
  for (const [name, svg, size] of jobs) {
    await sharp(Buffer.from(svg)).resize(size, size).png().toFile(path.join(OUT_DIR, name));
  }
  await writeFile(path.join(process.cwd(), "public", "favicon.svg"), iconSvg, "utf8");
  console.log("Icons generated in public/icons");
}

void main();
