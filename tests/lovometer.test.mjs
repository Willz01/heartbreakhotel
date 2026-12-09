import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dimensions,describeResult} from '../src/lovometer-model.ts';
test('all five form dimensions have useful descriptions',()=>{
 assert.equal(dimensions.length,5);
 assert.equal(new Set(dimensions.map(d=>d.name)).size,5);
 assert.ok(dimensions.every(d=>d.description.length>20));
});
test('the middle score has consistent guidance, not a conflicting strong verdict',()=>{
 const result=describeResult([3,3,3,3,3]);
 assert.equal(result.score,60);
 assert.equal(result.heading,'A little room to grow.');
 assert.match(result.insight,/room to grow/i);
 assert.doesNotMatch(result.insight,/solid foundation/);
});
test('strong totals still highlight a dimension needing attention',()=>{
 const result=describeResult([5,5,5,5,1]);
 assert.equal(result.score,84);
 assert.match(result.insight,/lowest bar/);
});
test('minimum and maximum scores use the same scale',()=>{
 assert.equal(describeResult([1,1,1,1,1]).score,20);
 assert.equal(describeResult([5,5,5,5,5]).score,100);
 assert.match(describeResult([5,5,5,5,5]).insight,/solid foundation/);
});
