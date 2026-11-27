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

async function loadFonts() {
  const [soraBold, manropeRegular, jetbrainsMono] = await Promise.all([
    readFile(require.resolve('@fontsource/sora/files/sora-latin-700-normal.woff')),
    readFile(require.resolve('@fontsource/manrope/files/manrope-latin-400-normal.woff')),
    readFile(
      require.resolve('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff')
    ),
  ]);

  return [
    { name: 'Sora', data: soraBold, weight: 700, style: 'normal' },
    { name: 'Manrope', data: manropeRegular, weight: 400, style: 'normal' },
    { name: 'JetBrains Mono', data: jetbrainsMono, weight: 400, style: 'normal' },
  ];
}

async function renderCard({ title, subtitle, category, stack = [] }, fonts, outPath) {
  const badges = stack.slice(0, 5).map((tech) => ({
    type: 'span',
    props: {
      style: {
        padding: '6px 14px',
        border: '1px solid #2c253a',
        borderRadius: '6px',
        backgroundColor: '#171420',
        color: '#a298b2',
        fontFamily: 'JetBrains Mono',
        fontSize: '19px',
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
        backgroundColor: '#0f0d14',
        color: '#f2edf7',
        fontFamily: 'Manrope',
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
                    fontFamily: 'JetBrains Mono',
                    color: '#C9A0DC',
                    fontSize: '22px',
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
                    fontFamily: 'JetBrains Mono',
                    color: '#C9A0DC',
                    fontSize: '20px',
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
                    fontFamily: 'Sora',
                    fontWeight: 700,
                    fontSize: '56px',
                    lineHeight: 1.12,
                    letterSpacing: '-0.025em',
                    color: '#f2edf7',
                  },
                  children: String(title),
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    fontFamily: 'Manrope',
                    fontWeight: 400,
                    fontSize: '27px',
                    lineHeight: 1.45,
                    color: '#a298b2',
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
    fonts,
  });

  await sharp(Buffer.from(svg)).png().toFile(outPath);
}

async function main() {
  const fonts = await loadFonts();
  await mkdir(OUT_DIR, { recursive: true });

  await renderCard(
    {
      title: 'Zach Peterson',
      subtitle: 'Software Engineer — C++ Systems, Graphics & Full-Stack Web',
      category: 'Portfolio',
      stack: ['C++20', 'Vulkan 1.3', 'Java / Spring', 'Django', 'Flutter'],
    },
    fonts,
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
      fonts,
      outPath
    );
    console.log(`Generated public/og/${slug}.png`);
  }
}

main().catch((err) => {
  console.error('OG generation failed:', err);
  process.exit(1);
});