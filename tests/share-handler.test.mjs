import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {GET} from '../api/share.js';

test('deployed JavaScript function serves the app shell and specific metadata through rewrites', async () => {
 const cwd = process.cwd();
 const temp = mkdtempSync(join(tmpdir(), 'hbh-preview-'));
 const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  .replace('/src/main.tsx', '/assets/app.js');
 mkdirSync(join(temp, 'dist'));
 writeFileSync(join(temp, 'dist/index.html'), shell);
 try {
  process.chdir(temp);
  const response = await GET(new Request('https://heartbreakhotel.vercel.app/api/share?path=/story/demo-1&comment=r1'));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/html/);
  const html = await response.text();
  assert.match(html, /Kevin deserves a stable home/);
  assert.match(html, /src="\/assets\/app.js"/);
  assert.match(html, /og:url" content="https:\/\/heartbreakhotel.vercel.app\/story\/demo-1\?comment=r1/);
 } finally {
  process.chdir(cwd);
  rmSync(temp, {recursive:true, force:true});
 }
});
