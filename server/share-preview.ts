import {readShareRoute, profilePath, storyPath} from '../src/share-links.ts';
import {seed} from '../src/starter-stories.ts';
import {starterAuthor} from '../src/starter-authors.ts';

export const siteOrigin = 'https://heartbreakhotel.vercel.app';
const fallback = {
 title: 'Heartbreak Hotel — Bad at love? Great company.',
 description: 'A little messy. A lot of heart. Share your story, find your people, and check into Heartbreak Hotel.',
 url: siteOrigin + '/', type: 'website',
};
type PublicDocument = Record<string, string>;
type ReadPublic = (collection: 'stories'|'comments'|'publicProfiles', id: string) => Promise<PublicDocument | null>;
const clean = (value: string | undefined, limit: number) => (value || '').replace(/\s+/g, ' ').trim().slice(0, limit);
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));

// Anonymous REST reads obey the same public-read rules as the website.
export const readPublicDocument: ReadPublic = async (collection, id) => {
 try {
  const response = await fetch(`https://firestore.googleapis.com/v1/projects/heartbreakhotel-hbh/databases/(default)/documents/${collection}/${encodeURIComponent(id)}`, {signal: AbortSignal.timeout(2500)});
  if (!response.ok) {
   if (response.status !== 404) console.warn('share-preview: public read unavailable', response.status);
   return null;
  }
  const document = await response.json();
  return Object.fromEntries(Object.entries(document.fields || {}).flatMap(([key, value]) => {
   const stringValue = (value as {stringValue?: unknown})?.stringValue;
   return typeof stringValue === 'string' ? [[key, stringValue]] : [];
  }));
 } catch {
  console.warn('share-preview: public read failed');
  return null;
 }
};

export async function resolvePreview(url: URL, read: ReadPublic = readPublicDocument) {
 const route = readShareRoute(url);
 if (route.kind === 'home' || route.kind === 'missing') return {...fallback};
 if (route.kind === 'profile') {
  const profile = starterAuthor(route.uid) || await read('publicProfiles', route.uid);
  return {...fallback, url: siteOrigin + profilePath(route.uid),
   ...(profile?.name ? {title: `${clean(profile.name, 80)} — Heartbreak Hotel`, description: clean(profile.bio, 240) || 'Meet this guest at Heartbreak Hotel. A little messy. A lot of heart.', type: 'profile'} : {})};
 }
 const starter = seed.find(story => story.id === route.storyId);
 const story = starter || await read('stories', route.storyId);
 const result = {...fallback, url: siteOrigin + storyPath(route.storyId, route.commentId)};
 if (!story?.title || !story.body) return result;
 result.title = `${clean(story.title, 140)} — Heartbreak Hotel`;
 result.description = clean(story.body, 240);
 result.type = 'article';
 if (route.commentId) {
  const bundledComment = starter?.comments.find(reply => reply.id === route.commentId);
  const comment = bundledComment || await read('comments', route.commentId);
  if (comment && (bundledComment || ('storyId' in comment && comment.storyId === route.storyId)) && comment.body) {
   result.title = `${clean(comment.author, 80) || 'A guest'} replied — Heartbreak Hotel`;
   result.description = clean(comment.body, 240);
  }
 }
 return result;
}

export function renderPreview(html: string, preview: typeof fallback) {
 const fields: Record<string, string> = {
  description: preview.description, 'og:title': preview.title, 'og:description': preview.description,
  'og:url': preview.url, 'og:type': preview.type, 'twitter:title': preview.title,
  'twitter:description': preview.description,
 };
 return html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(preview.title)}</title>`)
  .replace(/<meta (name|property)="([^"]+)" content="[^"]*"\s*\/?\s*>/g, (tag, attribute, key) =>
   key in fields ? `<meta ${attribute}="${key}" content="${escapeHtml(fields[key])}"/>` : tag)
  .replace(/<link rel="canonical" href="[^"]*"\s*\/?\s*>/, () => `<link rel="canonical" href="${escapeHtml(preview.url)}"/>`);
}
