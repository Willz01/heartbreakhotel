import {test} from 'node:test';
import assert from 'node:assert/strict';
import {countOnline} from '../src/presence-model.ts';
test('online count excludes expired sessions and duplicate accounts',()=>{
 const now=1_000_000;
 assert.equal(countOnline([{uid:'one',lastSeen:now},{uid:'one',lastSeen:now-5_000},{uid:'two',lastSeen:now-89_999},{uid:'expired',lastSeen:now-90_000},{uid:'old',lastSeen:now-120_000},{uid:'invalid',lastSeen:NaN},{uid:'future',lastSeen:now+60_000}],now),2);
});
test('online count is zero when all visitors have expired',()=>{
 assert.equal(countOnline([{uid:'one',lastSeen:100}],100_000),0);
 assert.equal(countOnline([],100_000),0);
});
