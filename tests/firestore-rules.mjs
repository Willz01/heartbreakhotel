// Run only against the local demo project: firebase emulators:exec --only firestore --project demo-heartbreakhotel "node tests/firestore-rules.mjs"
import assert from 'node:assert/strict';
const host=process.env.FIRESTORE_EMULATOR_HOST;
if(!host||!/^127\.0\.0\.1:\d+$|^localhost:\d+$/.test(host))throw Error('Local Firestore emulator required. This test never targets production.');
const project='demo-heartbreakhotel';const base=`http://${host}/v1/projects/${project}/databases/(default)/documents`;
function jwt(uid){const encode=o=>Buffer.from(JSON.stringify(o)).toString('base64url');return `${encode({alg:'none',typ:'JWT'})}.${encode({aud:project,iss:`https://securetoken.google.com/${project}`,sub:uid,user_id:uid,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,firebase:{sign_in_provider:'anonymous',identities:{}}})}.`}
function field(v){if(typeof v==='string')return {stringValue:v};if(typeof v==='number')return {integerValue:String(v)};if(Array.isArray(v))return {arrayValue:{values:v.map(field)}};return {mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,v])=>[k,field(v)]))}}}
async function write(path,data,uid,ok=true,timestamp=false,timeField='createdAt'){const headers={'Content-Type':'application/json',...(uid?{Authorization:`Bearer ${jwt(uid)}`}:{})};const response=await fetch(base+':commit',{method:'POST',headers,body:JSON.stringify({writes:[{update:{name:`projects/${project}/databases/(default)/documents/${path}`,fields:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,field(v)]))},...(timestamp?{updateTransforms:[{fieldPath:timeField,setToServerValue:'REQUEST_TIME'}]}:{})}]})});const body=await response.text();assert.equal(response.status,ok?200:403,`${path}: ${body}`)}
async function remove(path,uid,ok=true){const r=await fetch(base+':commit',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${jwt(uid)}`},body:JSON.stringify({writes:[{delete:`projects/${project}/databases/(default)/documents/${path}`}]})});assert.equal(r.status,ok?200:403,`${path}: ${await r.text()}`)}
async function read(path,uid,ok=true){const r=await fetch(base+'/'+path,{headers:uid?{Authorization:`Bearer ${jwt(uid)}`}:{}});assert.equal(r.status,ok?200:403,`${path}: ${await r.text()}`)}
const story=(id,uid)=>({id,uid,author:'hotel.guest',title:'A new beginning',body:'A sufficiently long story.',tag:'Healing era',score:0,comments:[],votes:{}});
await write('stories/test-one',story('test-one','alice'),null,false,true);
await write('stories/test-one',story('test-one','bob'),'alice',false,true);
await write('stories/test-one',{...story('test-one','alice'),score:99},'alice',false,true);
await write('stories/test-one',story('test-one','alice'),'alice',true,true);
await read('stories/test-one',null);
await write('stories/test-one',{...story('test-one','alice'),body:'An overwritten story.'},'bob',false,true);
await write('stories/test-two',story('test-two','bob'),'bob',true,true);
await write('stories/tag-curly',{...story('tag-curly','alice'),tag:'It’s complicated'},'alice',true,true);
await write('stories/tag-straight',{...story('tag-straight','alice'),tag:"It's complicated"},'alice',true,true);
await write('stories/forged-votes',{...story('forged-votes','alice'),votes:{alice:1}},'alice',false,true);
await write('stories/forged-comments',{...story('forged-comments','alice'),comments:[{body:'injected'}]},'alice',false,true);
const vote={uid:'alice',storyId:'test-one',targetId:'test-one',kind:'story',value:1};
await write('votes/alice_story_test-one',vote,'alice');
await write('votes/alice_story_test-one',{...vote,value:-1},'alice');
await write('votes/alice_story_test-one',{...vote,value:0},'alice');
await write('votes/alice_story_test-one',{...vote,value:999},'alice',false);
await write('votes/alice_story_test-one',vote,'bob',false);
await write('votes/duplicate-alice',vote,'alice',false);
const comment={uid:'bob',author:'kind.stranger',storyId:'test-one',body:'You have got this.'};
await write('comments/test-comment',comment,'bob',true,true);
await write('comments/test-reply',{...comment,uid:'alice',parentId:'test-comment'},'alice',true,true);
await write('comments/cross-story',{...comment,storyId:'test-two',parentId:'test-comment'},'bob',false,true);
await write('comments/test-comment',{...comment,body:'Hijacked reply'},'alice',false,true);
await write('votes/alice_comment_test-comment',{uid:'alice',storyId:'test-one',targetId:'test-comment',kind:'comment',value:1},'alice');
await write('votes/alice_comment_test-comment',{uid:'alice',storyId:'test-two',targetId:'test-comment',kind:'comment',value:1},'alice',false);
await write('profiles/alice',{name:'Alice',avatar:2,saved:['test-one']},'alice',true,true);
await read('profiles/alice','alice');await read('profiles/alice','bob',false);
await write('profiles/alice',{name:'Bob',avatar:0,saved:[]},'bob',false,true);
await write('profiles/alice',{name:'Alice',avatar:2,saved:[],admin:1},'alice',false,true);
await write('reports/test-report',{uid:'alice',storyId:'test-one',reason:'Spam'},'alice',true,true);
await read('reports/test-report','bob',false);
// Starter story IDs work without creating any public story documents.
for(const storyId of ['demo-1','demo-2','demo-3','demo-4']){
 await write('comments/starter-'+storyId,{...comment,storyId},'bob',true,true);
}
await write('comments/starter-child',{...comment,storyId:'demo-1',parentId:'r1'},'bob',true,true);
await write('comments/starter-child-two',{...comment,storyId:'demo-2',parentId:'r2'},'bob',true,true);
await write('comments/wrong-starter-parent',{...comment,storyId:'demo-2',parentId:'r1'},'bob',false,true);
await write('comments/unknown-starter',{...comment,storyId:'demo-5'},'bob',false,true);
await write('comments/r1',{...comment,storyId:'demo-1'},'bob',false,true);
await write('stories/demo-1',story('demo-1','alice'),'alice',false,true);
await write('votes/alice_story_demo-1',{uid:'alice',storyId:'demo-1',targetId:'demo-1',kind:'story',value:1},'alice');
await write('votes/alice_comment_r1',{uid:'alice',storyId:'demo-1',targetId:'r1',kind:'comment',value:1},'alice');
await write('votes/alice_comment_r1',{uid:'alice',storyId:'demo-2',targetId:'r1',kind:'comment',value:1},'alice',false);
// Presence exposes no profile data and accepts only self-owned server-time heartbeats.
await write('presence/alice',{uid:'alice'},'alice',true,true,'lastSeen');
await read('presence/alice','bob');
await read('presence/alice',null,false);
await write('presence/alice',{uid:'alice'},'bob',false,true,'lastSeen');
await write('presence/alice',{uid:'alice',lastSeen:12345},'alice',false);
await write('presence/alice',{uid:'alice',email:'private@example.invalid'},'alice',false,true,'lastSeen');
// Editable public fields remain separate from private saved stories and email.
await write('publicProfiles/alice',{uid:'alice',name:'Alice',bio:'A fresh start',avatar:2},'alice');
await read('publicProfiles/alice',null);
await write('publicProfiles/alice',{uid:'alice',name:'Renamed',bio:'A new bio',avatar:1},'alice');
await write('publicProfiles/alice',{uid:'alice',name:'Hijacked',bio:'',avatar:1},'bob',false);
await write('publicProfiles/alice',{uid:'alice',name:'Alice',bio:'x'.repeat(241),avatar:1},'alice',false);
await write('publicProfiles/alice',{uid:'alice',name:'Alice',bio:'',avatar:1,email:'private@example.invalid'},'alice',false);
await write('profiles/alice',{name:'Renamed',avatar:1,bio:'A fresh start',saved:[]},'alice',true,true);
await read('profiles/alice',null,false);
// A deletion marker locks ALL new writes, while self-owned cleanup can continue.
await write('accountDeletions/alice',{uid:'alice',state:'deleting'},'bob',false,true);
await write('accountDeletions/alice',{uid:'alice',state:'deleting'},'alice',true,true);
await read('accountDeletions/alice','bob',false);
await write('stories/after-delete',story('after-delete','alice'),'alice',false,true);
await write('comments/after-delete',{...comment,uid:'alice'},'alice',false,true);
await write('votes/alice_story_demo-1',{uid:'alice',storyId:'demo-1',targetId:'demo-1',kind:'story',value:1},'alice',false);
await write('publicProfiles/alice',{uid:'alice',name:'Back again',bio:'',avatar:0},'alice',false);
await write('presence/alice',{uid:'alice'},'alice',false,true,'lastSeen');
await read('reports/test-report','alice');
await remove('stories/test-two','alice',false);
await remove('comments/test-comment','alice',false);
await remove('stories/test-one','alice');
await remove('comments/test-reply','alice');
await remove('votes/alice_story_test-one','alice');
await remove('reports/test-report','alice');
await remove('profiles/alice','alice');
await remove('publicProfiles/alice','alice');
await remove('presence/alice','alice');
await remove('accountDeletions/alice','alice',false);
console.log('PASS: story ownership, immutable content, vote ownership/toggling, replies, cross-story isolation, private profiles and reports.');
