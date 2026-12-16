import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {renderPreview, resolvePreview, siteOrigin} from '../server/share-preview.ts';

let shell: Promise<string> | undefined;
export async function GET(request: Request) {
 const incoming = new URL(request.url);
 const url = new URL(siteOrigin);
 // Rewrites pass the pathname explicitly; never trust a supplied host or URL.
 url.pathname = incoming.searchParams.get('path') || incoming.pathname;
 const comment = incoming.searchParams.get('comment');
 if (comment) url.searchParams.set('comment', comment);
 try {
  shell ||= readFile(join(process.cwd(), 'dist', 'index.html'), 'utf8');
  const [html, preview] = await Promise.all([shell, resolvePreview(url)]);
  return new Response(renderPreview(html, preview), {headers: {
   'Content-Type': 'text/html; charset=utf-8',
   'Cache-Control': 'public, max-age=0, s-maxage=60',
   'X-Content-Type-Options': 'nosniff',
  }});
 } catch {
  shell = undefined;
  console.error('share-preview: app shell unavailable');
  return Response.redirect(siteOrigin + '/', 302);
 }
}
