import { readFile } from 'node:fs/promises';
import { getCollection } from 'astro:content';
import type { APIRoute, GetStaticPaths } from 'astro';
import { satoriAstroOG } from 'satori-astro';
import { html } from 'satori-html';

const fontData = await readFile('./src/assets/fonts/Inter-Bold.ttf');

export const getStaticPaths = (async () => {
  const projects = await getCollection('projects');
  return projects.map((project) => ({
    params: { slug: project.id },
    props: {
      title: project.data.title,
      subtitle: project.data.subtitle,
      category: project.data.category,
      stack: project.data.stack.slice(0, 5),
    },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const badges = (props.stack as string[])
    .map(
      (t) =>
        `<span style="padding:6px 14px;border:1px solid #232a35;border-radius:6px;background:#12161c;color:#8b949e;font-size:20px;">${t}</span>`
    )
    .join('');

  const template = html`
    <div style="display:flex;flex-direction:column;justify-content:space-between;width:1200px;height:630px;padding:64px;background:#0b0d10;color:#e6edf3;font-family:Inter;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="color:#58a6ff;font-size:24px;">${props.category}</span>
        <span style="color:#8b949e;font-size:22px;">zachqpeterson.dev</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:20px;">
        <div style="font-size:58px;line-height:1.12;color:#e6edf3;">${props.title}</div>
        <div style="font-size:28px;line-height:1.4;color:#8b949e;">${props.subtitle}</div>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">${badges}</div>
    </div>
  `;

  return await satoriAstroOG({ template, width: 1200, height: 630 }).toResponse({
    satori: {
      fonts: [{ name: 'Inter', data: fontData, weight: 700, style: 'normal' }],
    },
  });
};