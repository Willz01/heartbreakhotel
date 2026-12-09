export type Reply={id:string;body:string;author:string;uid:string;votes?:Record<string,number>;parentId?:string;createdAt?:unknown};
export type Story={id:string;title:string;body:string;author:string;uid:string;tag:string;score:number;votes:Record<string,number>;comments:Reply[];demo?:boolean;createdAt?:unknown};
export type Vote={uid:string;storyId:string;targetId:string;kind:'story'|'comment';value:number};
// Firestore snapshots are untyped input. Only construct a Story after checking
// its required fields; derived counters and flags never come from stored data.
export function readStory(id:string,data:unknown):Story|null{
 if(!data || typeof data!=='object' || Array.isArray(data))return null;
 const record=data as Record<string,unknown>;
 const {title,body,author,uid,tag}=record;
 if(typeof title!=='string'||typeof body!=='string'||typeof author!=='string'||typeof uid!=='string'||typeof tag!=='string')return null;
 return {id,title,body,author,uid,tag,createdAt:record.createdAt,score:0,votes:{},comments:[]};
}
function time(value:unknown){return value&&typeof value==='object'&&'seconds' in value?Number(value.seconds):0}
export function assembleStories(stories:Story[],comments:(Reply&{storyId:string})[],votes:Vote[]):Story[]{
 return stories.map(s=>({...s,score:0,votes:Object.fromEntries(votes.filter(v=>v.storyId===s.id&&v.kind==='story'&&v.targetId===s.id).map(v=>[v.uid,v.value])),comments:[...(s.demo?s.comments:[]),...comments.filter(c=>c.storyId===s.id)].sort((a,b)=>time(a.createdAt)-time(b.createdAt)).map(c=>({...c,votes:Object.fromEntries(votes.filter(v=>v.storyId===s.id&&v.kind==='comment'&&v.targetId===c.id).map(v=>[v.uid,v.value]))}))}));
}
