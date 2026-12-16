import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolvePreview, renderPreview, readPublicDocument} from '../server/share-preview.ts';
const url = path => new URL(path, 'https://heartbreakhotel.vercel.app');
const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('starter stories and comments have matching previews without a database read', async () => {
 const read = () => {throw Error('Unexpected read')};
 const story = await resolvePreview(url('/story/demo-1'), read);
 assert.match(story.title, /her name was Space/);
 const comment = await resolvePreview(url('/story/demo-1?comment=r1'), read);
 assert.match(comment.description, /Kevin deserves/);
 assert.equal(comment.url, 'https://heartbreakhotel.vercel.app/story/demo-1?comment=r1');
 const profile = await resolvePreview(url('/profile/starter-peachy'), read);
 assert.match(profile.title, /peachy.again/);
});
test('live story and public profile metadata is escaped while app markup stays intact', async () => {
 const reads = [];
 const read = async (collection, id) => {reads.push(collection);return collection === 'stories' ? {title:'A "quote" <script>', body:'First\nsecond & third $&'} : {name:'Peach',bio:'Choosing myself.'}};
 const preview = await resolvePreview(url('/story/real'), read);
 const html = renderPreview(shell, preview);
 assert.match(html, /A &quot;quote&quot; &lt;script&gt;/);
 assert.match(html, /First second &amp; third \$&amp;/);
 assert.match(html, /src="\/src\/main.tsx"/);
 assert.match(html, /content="https:\/\/heartbreakhotel.vercel.app\/og-image.png"/);
 assert.equal((html.match(/property="og:title"/g) || []).length, 1);
 const profile = await resolvePreview(url('/profile/real'), read);
 assert.equal(profile.type, 'profile');
 assert.deepEqual(reads, ['stories', 'publicProfiles']);
});
test('missing content and invalid routes fall back; unrelated comments cannot replace metadata', async () => {
 const missing = await resolvePreview(url('/story/deleted'), async () => null);
 assert.match(missing.title, /Bad at love/);
 const invalid = await resolvePreview(url('/story/%3Cscript%3E'), () => {throw Error('Unexpected read')});
 assert.equal(invalid.url, 'https://heartbreakhotel.vercel.app/');
 const result = await resolvePreview(url('/story/live?comment=elsewhere'), async collection => collection === 'stories' ? {title:'Right story',body:'Right body'} : {storyId:'other',body:'Wrong comment',author:'Other'});
 assert.equal(result.description, 'Right body');
});
test('public REST requests have a fixed host, no credentials and tolerate denied access', async () => {
 const original = globalThis.fetch;
 try {
  globalThis.fetch = async (endpoint, options) => {
   assert.match(endpoint, /^https:\/\/firestore.googleapis.com\/v1\/projects\/heartbreakhotel-hbh\/databases\/\(default\)\/documents\/stories\//);
   assert.equal(options.headers, undefined);
   assert.ok(options.signal);
   return new Response('{}', {status:404});
  };
  assert.equal(await readPublicDocument('stories','missing'), null);
 } finally {globalThis.fetch = original}
});
