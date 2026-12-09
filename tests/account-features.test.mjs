import {test} from 'node:test';
import assert from 'node:assert/strict';
import {profileFields,readPublicProfile} from '../src/profile-model.ts';
import {profilePath,storyPath,readShareRoute} from '../src/share-links.ts';
import {runAccountDeletion} from '../src/account-deletion.ts';
test('public profiles validate editable fields and do not expose private extras',()=>{
 assert.deepEqual(profileFields({name:'  New Lover  ',bio:' Hello ',avatar:2}),{name:'New Lover',bio:'Hello',avatar:2});
 assert.throws(()=>profileFields({name:' ',bio:'',avatar:0}));
 assert.throws(()=>profileFields({name:'Name',bio:'a'.repeat(241),avatar:0}));
 assert.throws(()=>profileFields({name:'Name',bio:'',avatar:9}));
 assert.deepEqual(readPublicProfile('alice',{name:'Alice',bio:'Hello',avatar:1,email:'private@example.invalid',saved:['private']}),{uid:'alice',name:'Alice',bio:'Hello',avatar:1});
});
test('stable profile, story and comment links round trip across a reload',()=>{
 const url=path=>new URL(path,'https://heartbreakhotel.vercel.app');
 assert.deepEqual(readShareRoute(url(profilePath('alice-123'))),{kind:'profile',uid:'alice-123'});
 assert.deepEqual(readShareRoute(url(storyPath('an-old-story','comment_123'))),{kind:'story',storyId:'an-old-story',commentId:'comment_123'});
 assert.deepEqual(readShareRoute(url(storyPath('demo-1','r1'))),{kind:'story',storyId:'demo-1',commentId:'r1'});
 for(const path of ['/profile/%2Fprivate','/story/abc?comment=%3Cscript%3E','/profile/%','/missing'])assert.equal(readShareRoute(url(path)).kind,'missing');
});
function actions(log,fail){return {reauthenticate:async()=>{log.push('reauth');if(fail==='reauth')throw Error('wrong password')},markDeleting:async()=>log.push('mark'),removeOwned:async name=>{log.push(name);if(fail===name)throw Error('offline')},removeProfiles:async()=>log.push('profiles'),removeLogin:async()=>log.push('login')}}
test('wrong password cannot begin account or content deletion',async()=>{
 const log=[];await assert.rejects(runAccountDeletion(actions(log,'reauth')));assert.deepEqual(log,['reauth']);
});
test('partial content deletion keeps the login for a retry',async()=>{
 const log=[];await assert.rejects(runAccountDeletion(actions(log,'comments')));assert.deepEqual(log,['reauth','mark','stories','comments']);assert.ok(!log.includes('login'));
});
test('account login is removed only after owned content and profiles',async()=>{
 const log=[];await runAccountDeletion(actions(log));assert.deepEqual(log,['reauth','mark','stories','comments','votes','reports','profiles','login']);
});
