export type ShareRoute={kind:'home'}|{kind:'profile';uid:string}|{kind:'story';storyId:string;commentId?:string}|{kind:'missing'};
const idPattern=/^[A-Za-z0-9_-]{1,128}$/;
export function profilePath(uid:string){return '/profile/'+encodeURIComponent(uid)}
export function storyPath(id:string,commentId?:string){return '/story/'+encodeURIComponent(id)+(commentId?'?comment='+encodeURIComponent(commentId):'')}
export function readShareRoute(url:URL):ShareRoute{
 if(url.pathname==='/'||url.pathname==='')return {kind:'home'};
 const match=url.pathname.match(/^\/(profile|story)\/([^/]+)\/?$/);if(!match)return {kind:'missing'};
 let id:string;try{id=decodeURIComponent(match[2])}catch{return {kind:'missing'}}
 if(!idPattern.test(id))return {kind:'missing'};
 if(match[1]==='profile')return {kind:'profile',uid:id};
 const commentId=url.searchParams.get('comment')||undefined;
 if(commentId&&!idPattern.test(commentId))return {kind:'missing'};
 return {kind:'story',storyId:id,...(commentId?{commentId}:{})};
}
export async function shareUrl(url:string,title:string):Promise<'shared'|'copied'|'cancelled'|'manual'>{
 if(typeof navigator.share==='function'){try{await navigator.share({title,url});return 'shared'}catch(error){if(error instanceof DOMException&&error.name==='AbortError')return 'cancelled'}}
 try{await navigator.clipboard.writeText(url);return 'copied'}catch{return 'manual'}
}
