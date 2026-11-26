import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import matter from 'gray-matter';
import satori from 'satori';
import { html } from 'satori-html';
import sharp from 'sharp';

const PROJECTS_DIR = path.resolve('src/content/projects');
const OUT_DIR = path.resolve('public/og');
const DEFAULT_OUT = path.resolve('public/og-default.png');
const SITE_DOMAIN = 'zachqpeterson.dev';

const require = createRequire(import.meta.url);

async function loadStaticFont() {
  const localPath = path.resolve('src/assets/fonts/Inter-Bold.ttf');
  if (existsSync(localPath)) {
    return readFile(localPath);
  }
  const fontsourcePath = require.resolve(
    '@fontsource/inter/files/inter-latin-700-normal.woff'
  );
  return readFile(fontsourcePath);
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function renderCard({ title, subtitle, category, stack = [] }, fontData, outPath) {
  const badges = stack
    .slice(0, 5)
    .map(
      (tech) =>
        `<span style="padding:6px 14px;border:1px solid #232a35;border-radius:6px;background:#12161c;color:#8b949e;font-size:20px;">${escapeHtml(tech)}</span>`
    )
    .join('');

  const markup = html`
    <div style="display:flex;flex-direction:column;justify-content:space-between;width:1200px;height:630px;padding:64px;background:#0b0d10;color:#e6edf3;font-family:Inter;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="color:#58a6ff;font-size:24px;">${escapeHtml(category)}</span>
        <span style="color:#8b949e;font-size:22px;">${escapeHtml(SITE_DOMAIN)}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:20px;">
        <div style="font-size:58px;line-height:1.12;color:#e6edf3;">${escapeHtml(title)}</div>
        <div style="font-size:28px;line-height:1.4;color:#8b949e;">${escapeHtml(subtitle)}</div>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">${badges}</div>
    </div>
  `;

  const svg = await satori(markup, {
    width: 1200,
    height: 630,
    fonts: [{ name: 'Inter', data: fontData, weight: 700, style: 'normal' }],
  });

  await sharp(Buffer.from(svg)).png().toFile(outPath);
}

async function main() {
  const fontData = await loadStaticFont();
  await mkdir(OUT_DIR, { recursive: true });

  await renderCard(
    {
      title: 'Zach Peterson',
      subtitle: 'Software Engineer — C++ Systems, Graphics & Full-Stack Web',
      category: 'Portfolio',
      stack: ['C++20', 'Vulkan 1.3', 'Java / Spring', 'Django', 'Flutter'],
    },
    fontData,
    DEFAULT_OUT
  );
  console.log('Generated public/og-default.png');

  const files = (await readdir(PROJECTS_DIR)).filter((f) => /\.(md|mdx)$/i.test(f));

  for (const file of files) {
    const slug = file.replace(/\.(md|mdx)$/i, '');
    const raw = await readFile(path.join(PROJECTS_DIR, file), 'utf8');
    const { data } = matter(raw);

    const outPath = path.join(OUT_DIR, `${slug}.png`);
    await renderCard(
      {
        title: data.title ?? slug,
        subtitle: data.subtitle ?? '',
        category: data.category ?? 'Project',
        stack: Array.isArray(data.stack) ? data.stack : [],
      },
      fontData,
      outPath
    );
    console.log(`Generated public/og/${slug}.png`);
  }
}

main().catch((err) => {
  console.error('OG generation failed:', err);
  process.exit(1);
});