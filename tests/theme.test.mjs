import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveTheme,resultColors} from '../src/theme-model.ts';
test('explicit theme preferences take priority over device theme',()=>{
 assert.equal(resolveTheme('light',true),'light');assert.equal(resolveTheme('dark',false),'dark');
 assert.equal(resolveTheme(null,true),'dark');assert.equal(resolveTheme(null,false),'light');assert.equal(resolveTheme('invalid',true),'dark');
});
test('exportable result graphic uses the same complete palette in both themes',()=>{
 for(const dark of [false,true]){const colors=resultColors(dark);for(const field of ['surface','text','muted','accent','track','bar','low','outline'])assert.match(colors[field],/^#[0-9a-f]{6}$/i);assert.notEqual(colors.surface,colors.text)}
 assert.notEqual(resultColors(false).surface,resultColors(true).surface);
});
