import {useEffect,useRef,useState} from 'react';
import type {Story,Reply} from './community-model';
import {ensureSession} from './auth-session';
import {auth} from './firebase';
import {saveVote} from './community';
import {reportUserError} from './user-errors';
import {applyVoteOverrides,nextVote,ownVote,voteTargetKey,type VoteOverride} from './vote-model';
export function useVotes(stories:Story[],uid:string|undefined,notify:(message:string)=>void){
 const[overrides,setOverrides]=useState<Record<string,VoteOverride>>({});
 const[pending,setPending]=useState<Record<string,boolean>>({});
 const locks=useRef(new Set<string>());const generation=useRef(0);const previousUid=useRef(uid);
 useEffect(()=>{if(previousUid.current&&previousUid.current!==uid){generation.current++;locks.current.clear();setPending({});setOverrides({})}previousUid.current=uid},[uid]);
 useEffect(()=>{setOverrides(current=>{const next={...current};let changed=false;for(const[key,vote]of Object.entries(current)){const saved=ownVote(stories,vote);if(!pending[key]&&(saved===vote.value||saved===undefined)){delete next[key];changed=true}}return changed?next:current})},[stories,pending]);
 async function vote(story:Story,direction:1|-1,comment?:Reply){
  const key=voteTargetKey(story.id,comment?.id);if(locks.current.has(key))return;
  if(!navigator.onLine){notify('You’re offline. Reconnect to save your vote.');return}
  const version=generation.current;locks.current.add(key);setPending(current=>({...current,[key]:true}));
  try{
   const identity=await ensureSession();if(version!==generation.current)return;
   const previous=comment?(comment.votes?.[identity.uid]??0):(story.votes[identity.uid]??0);
   const optimistic:VoteOverride={uid:identity.uid,storyId:story.id,...(comment?{commentId:comment.id}:{}),value:nextVote(previous,direction)};
   setOverrides(current=>({...current,[key]:optimistic}));
   const committed=await saveVote(story,identity.uid,direction,comment);
   if(version===generation.current&&auth.currentUser?.uid===identity.uid)setOverrides(current=>({...current,[key]:{...optimistic,value:committed}}));
  }catch(error){if(version===generation.current){setOverrides(current=>{const next={...current};delete next[key];return next});notify(reportUserError(error,'vote'))}}
  finally{if(version===generation.current){locks.current.delete(key);setPending(current=>{const next={...current};delete next[key];return next})}}
 }
 return {vote,renderStories:applyVoteOverrides(stories,Object.values(overrides)),isVoting:(storyId:string,commentId?:string)=>Boolean(pending[voteTargetKey(storyId,commentId)])};
}
