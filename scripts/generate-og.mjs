import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import matter from 'gray-matter';
import satori from 'satori';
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

async function renderCard({ title, subtitle, category, stack = [] }, fontData, outPath) {
  const badges = stack.slice(0, 5).map((tech) => ({
    type: 'span',
    props: {
      style: {
        padding: '6px 14px',
        border: '1px solid #232a35',
        borderRadius: '6px',
        backgroundColor: '#12161c',
        color: '#8b949e',
        fontSize: '20px',
      },
      children: String(tech),
    },
  }));

  const card = {
    type: 'div',
    props: {
      style: {
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        padding: '64px',
        backgroundColor: '#0b0d10',
        color: '#e6edf3',
        fontFamily: 'Inter',
      },
      children: [
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              width: '100%',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '24px',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    color: '#58a6ff',
                    fontSize: '24px',
                  },
                  children: String(category),
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    flexShrink: 0,
                    color: '#8b949e',
                    fontSize: '22px',
                  },
                  children: SITE_DOMAIN,
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: '58px',
                    lineHeight: 1.12,
                    color: '#e6edf3',
                  },
                  children: String(title),
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: '28px',
                    lineHeight: 1.4,
                    color: '#8b949e',
                  },
                  children: String(subtitle),
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              gap: '12px',
              flexWrap: 'wrap',
            },
            children: badges,
          },
        },
      ],
    },
  };

  const svg = await satori(card, {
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