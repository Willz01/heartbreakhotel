import {userErrorMessage} from './user-errors.ts';
import type {Story} from './community-model';
export type VoteOverride={uid:string;storyId:string;commentId?:string;value:number};
export function voteTargetKey(storyId:string,commentId?:string){return storyId+'/'+(commentId?'comment/'+commentId:'story')}
export function nextVote(previous:unknown,direction:1|-1){return previous===direction?0:direction}
export function ownVote(stories:Story[],vote:VoteOverride){const story=stories.find(story=>story.id===vote.storyId);if(!story)return undefined;const target=vote.commentId?story.comments.find(comment=>comment.id===vote.commentId):story;return target?(target.votes?.[vote.uid]??0):undefined}
export function applyVoteOverrides(stories:Story[],overrides:VoteOverride[]):Story[]{
 return stories.map(story=>{const relevant=overrides.filter(vote=>vote.storyId===story.id);if(!relevant.length)return story;let votes={...story.votes};let comments=story.comments;
  for(const vote of relevant){if(vote.commentId)comments=comments.map(comment=>comment.id===vote.commentId?{...comment,votes:{...comment.votes,[vote.uid]:vote.value}}:comment);else votes={...votes,[vote.uid]:vote.value}}
  return {...story,votes,comments};
 });
}
export function voteErrorMessage(error:unknown){return userErrorMessage(error,'vote')}
