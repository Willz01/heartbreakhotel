import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assembleStories,readStory} from '../src/community-model.ts';
const story=id=>({id,uid:'author',author:'Guest',title:'Title',body:'Body',tag:'Healing era',score:999,votes:{forged:999},comments:[]});
test('scores use votes for the correct story and target, not a stored counter',()=>{
 const input=[story('a'),story('b')];
 const result=assembleStories(input,[],[
  {uid:'one',storyId:'a',targetId:'a',kind:'story',value:1},
  {uid:'two',storyId:'a',targetId:'a',kind:'story',value:-1},
  {uid:'three',storyId:'b',targetId:'b',kind:'story',value:1},
  {uid:'four',storyId:'a',targetId:'wrong',kind:'story',value:1},
 ]);
 assert.equal(result[0].score,0);
 assert.deepEqual(result[0].votes,{one:1,two:-1});
 assert.deepEqual(result[1].votes,{three:1});
 assert.equal(input[0].score,999);
});
test('replies keep their parent and comments/votes stay in their own story',()=>{
 const comments=[{id:'later',storyId:'a',uid:'one',author:'Guest',body:'Reply',parentId:'first',createdAt:{seconds:2}},{id:'first',storyId:'a',uid:'one',author:'Guest',body:'Comment',createdAt:{seconds:1}},{id:'other',storyId:'b',uid:'one',author:'Guest',body:'Other'}];
 const result=assembleStories([story('a'),story('b')],comments,[{uid:'voter',storyId:'a',targetId:'first',kind:'comment',value:1},{uid:'wrong',storyId:'b',targetId:'first',kind:'comment',value:1}]);
 assert.deepEqual(result[0].comments.map(c=>c.id),['first','later']);
 assert.equal(result[0].comments[1].parentId,'first');
 assert.deepEqual(result[0].comments[0].votes,{voter:1});
 assert.equal(result[1].comments.length,1);
 assert.deepEqual(result[0].votes,{});
});

test('Firestore stories require actual strings and ignore stored counters or demo flags',()=>{
 const raw={title:'A new start',body:'My story',author:'Guest',uid:'alice',tag:'Healing era',score:900,votes:{fake:900},comments:[{body:'forged'}],demo:true,id:'wrong',createdAt:{seconds:10}};
 const result=readStory('actual-id',raw);
 assert.equal(result.id,'actual-id');
 assert.equal(result.title,'A new start');
 assert.equal(result.score,0);
 assert.deepEqual(result.votes,{});
 assert.deepEqual(result.comments,[]);
 assert.equal(result.demo,undefined);
 assert.deepEqual(result.createdAt,{seconds:10});
 for(const field of ['title','body','author','uid','tag']){
  const missing={...raw};delete missing[field];
  assert.equal(readStory('bad',missing),null);
  assert.equal(readStory('bad',{...raw,[field]:42}),null);
 }
 assert.equal(readStory('bad',null),null);
 assert.equal(readStory('bad',[]),null);
});

test('starter threads retain bundled replies and merge real comments without polluting other threads',()=>{
 const starter={...story('demo-1'),demo:true,score:0,comments:[{id:'r1',uid:'starter-overthinker',author:'certified.overthinker',body:'Keep the plant.'}]};
 const result=assembleStories([starter,story('demo-2')],[{id:'new',storyId:'demo-1',uid:'visitor',author:'Visitor',body:'Same here.',parentId:'r1',createdAt:{seconds:4}}],[{uid:'visitor',storyId:'demo-1',targetId:'r1',kind:'comment',value:1},{uid:'visitor',storyId:'demo-1',targetId:'demo-1',kind:'story',value:1}]);
 assert.deepEqual(result[0].comments.map(c=>c.id),['r1','new']);
 assert.equal(result[0].comments[1].parentId,'r1');
 assert.deepEqual(result[0].comments[0].votes,{visitor:1});
 assert.deepEqual(result[0].votes,{visitor:1});
 assert.deepEqual(result[1].comments,[]);
 assert.equal(starter.comments.length,1);
});
