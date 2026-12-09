import {collection,doc,onSnapshot,setDoc,addDoc,query,orderBy,where,limit,serverTimestamp,runTransaction,type Unsubscribe} from 'firebase/firestore';
import {db} from './firebase';
import {nextVote} from './vote-model';
import {assembleStories,readStory,type Story,type Reply,type Vote} from './community-model';
export type {Story,Reply} from './community-model';
export function watchStories(update:(stories:Story[],resolved?:boolean,error?:Error)=>void,failed:(error:Error)=>void,starters:Story[]=[],focusedId=''):Unsubscribe{
 const starterIds=new Set(starters.map(story=>story.id));
 let children:Unsubscribe[]=[];let generation=0;let live:Story[]=[];let focused:Story|null=null;
 let feedReady=false;let focusReady=!focusedId||starterIds.has(focusedId);let stopped=false;
 function refresh(){
  if(stopped||!feedReady||!focusReady)return;
  const current=++generation;children.forEach(stop=>stop());children=[];
  const stories=[...live.filter(story=>!starterIds.has(story.id)),...starters];
  if(focused&&!stories.some(story=>story.id===focused!.id))stories.unshift(focused);
  let comments:(Reply&{storyId:string})[]=[];let votes:Vote[]=[];let commentsReady=false;let votesReady=false;let streamError:Error|undefined;
  const emit=()=>{if(current===generation)update(assembleStories(stories,comments,votes),commentsReady&&votesReady,streamError)};
  const fail=(error:Error)=>{streamError=error;failed(error);emit()};
  emit();if(!stories.length){update([],true);return}
  // 25 latest stories + 4 starters + 1 separately linked story = at most 30 IDs.
  const ids=stories.map(story=>story.id);
  children.push(onSnapshot(query(collection(db,'comments'),where('storyId','in',ids)),snapshot=>{comments=snapshot.docs.map(document=>({...document.data(),id:document.id} as Reply&{storyId:string}));commentsReady=true;emit()},fail));
  children.push(onSnapshot(query(collection(db,'votes'),where('storyId','in',ids)),snapshot=>{votes=snapshot.docs.map(document=>document.data() as Vote);votesReady=true;emit()},fail));
 }
 const stopFeed=onSnapshot(query(collection(db,'stories'),orderBy('createdAt','desc'),limit(25)),snapshot=>{
  live=snapshot.docs.map(document=>readStory(document.id,document.data())).filter((story):story is Story=>story!==null);feedReady=true;refresh();
 },failed);
 const stopFocus=focusedId&&!starterIds.has(focusedId)?onSnapshot(doc(db,'stories',focusedId),snapshot=>{focused=snapshot.exists()?readStory(snapshot.id,snapshot.data()):null;focusReady=true;refresh()},failed):()=>{};
 return()=>{stopped=true;generation++;stopFeed();stopFocus();children.forEach(stop=>stop())};
}
export async function saveVote(story:Story,uid:string,direction:1|-1,comment?:Reply){
 const kind=comment?'comment':'story';const targetId=comment?.id||story.id;
 const reference=doc(db,'votes',`${uid}_${kind}_${targetId}`);
 return runTransaction(db,async transaction=>{
  const saved=await transaction.get(reference);
  const value=nextVote(saved.exists()?saved.data().value:0,direction);
  transaction.set(reference,{uid,storyId:story.id,targetId,kind,value});
  return value;
 },{maxAttempts:3});
}
export async function saveReply(story:Story,uid:string,author:string,body:string,parentId:string){
 if(!db)throw Error('Community database is unavailable.');
 await addDoc(collection(db,'comments'),{storyId:story.id,uid,author,body,...(parentId?{parentId}:{}),createdAt:serverTimestamp()});
}
