import {collection,doc,onSnapshot,setDoc,addDoc,query,orderBy,where,limit,serverTimestamp,type Unsubscribe} from 'firebase/firestore';
import {db} from './firebase';
import {assembleStories,readStory,type Story,type Reply,type Vote} from './community-model';
export type {Story,Reply} from './community-model';
export function watchStories(update:(stories:Story[])=>void,failed:(error:Error)=>void,starters:Story[]=[]):Unsubscribe{
 if(!db)return()=>{};
 let children:Unsubscribe[]=[];let generation=0;
 const stop=onSnapshot(query(collection(db,'stories'),orderBy('createdAt','desc'),limit(25)),snapshot=>{
  const current=++generation;children.forEach(f=>f());children=[];
  const live=snapshot.docs.map(d=>readStory(d.id,d.data())).filter((story):story is Story=>story!==null);
  const starterIds=new Set(starters.map(story=>story.id));
  const stories=[...live.filter(story=>!starterIds.has(story.id)),...starters];
  let comments:(Reply&{storyId:string})[]=[];let votes:Vote[]=[];
  const emit=()=>{if(current===generation)update(assembleStories(stories,comments,votes))};emit();
  if(!stories.length)return;
  const ids=stories.map(s=>s.id);
  children.push(onSnapshot(query(collection(db!,'comments'),where('storyId','in',ids)),snapshot=>{comments=snapshot.docs.map(d=>({...d.data(),id:d.id} as Reply&{storyId:string}));emit()},failed));
  children.push(onSnapshot(query(collection(db!,'votes'),where('storyId','in',ids)),snapshot=>{votes=snapshot.docs.map(d=>d.data() as Vote);emit()},failed));
 },failed);
 return()=>{generation++;stop();children.forEach(f=>f())};
}
export async function saveVote(story:Story,uid:string,value:number,comment?:Reply){
 if(!db)throw Error('Community database is unavailable.');
 const kind=comment?'comment':'story';const targetId=comment?.id||story.id;
 await setDoc(doc(db,'votes',`${uid}_${kind}_${targetId}`),{uid,storyId:story.id,targetId,kind,value});
}
export async function saveReply(story:Story,uid:string,author:string,body:string,parentId:string){
 if(!db)throw Error('Community database is unavailable.');
 await addDoc(collection(db,'comments'),{storyId:story.id,uid,author,body,...(parentId?{parentId}:{}),createdAt:serverTimestamp()});
}
