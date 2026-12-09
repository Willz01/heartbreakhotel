import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextVote,applyVoteOverrides,ownVote,voteTargetKey,voteErrorMessage} from '../src/vote-model.ts';
test('votes toggle off and switch directions against authoritative values',()=>{
 assert.equal(nextVote(0,1),1);assert.equal(nextVote(1,1),0);
 assert.equal(nextVote(0,-1),-1);assert.equal(nextVote(-1,-1),0);
 assert.equal(nextVote(1,-1),-1);assert.equal(nextVote(-1,1),1);
 assert.equal(nextVote(undefined,1),1);
});
test('optimistic updates change only the selected account and target without mutating server data',()=>{
 const stories=[{id:'one',score:0,votes:{alice:1,bob:1},comments:[{id:'reply',votes:{alice:-1,bob:1}}]},{id:'two',score:0,votes:{},comments:[]}];
 const result=applyVoteOverrides(stories,[{uid:'alice',storyId:'one',value:-1},{uid:'alice',storyId:'one',commentId:'reply',value:1}]);
 assert.deepEqual(result[0].votes,{alice:-1,bob:1});
 assert.deepEqual(result[0].comments[0].votes,{alice:1,bob:1});
 assert.equal(stories[0].votes.alice,1);assert.equal(stories[0].comments[0].votes.alice,-1);
 assert.deepEqual(applyVoteOverrides(stories,[]),stories);
 assert.equal(ownVote(result,{uid:'alice',storyId:'one',commentId:'reply',value:1}),1);
 assert.notEqual(voteTargetKey('one'),voteTargetKey('one','reply'));
});
test('a comment without votes never inherits a story vote',()=>{
 const stories=[{id:'one',votes:{alice:1},comments:[{id:'reply'}]}];
 assert.equal(ownVote(stories,{uid:'alice',storyId:'one',commentId:'reply',value:0}),0);
});
test('backend denial and connectivity errors use plain language',()=>{
 assert.doesNotMatch(voteErrorMessage({code:'permission-denied'}),/permission-denied/);
 assert.match(voteErrorMessage({code:'auth/operation-not-allowed'}),/sign in/);
 assert.match(voteErrorMessage({code:'unavailable'}),/internet connection/);
});
