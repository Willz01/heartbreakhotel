import {useEffect,useState,type ReactNode} from 'react';
import type {User} from 'firebase/auth';
import {collection,doc,onSnapshot,query,where} from 'firebase/firestore';
import {db} from './firebase';
import {saveMyProfile,deleteMyAccount} from './account';
import {readPublicProfile,type PublicProfile} from './profile-model';
import {readStory,type Story} from './community-model';
import {starterAuthor} from './starter-authors';
type AvatarRenderer=(avatar:number,size:number)=>ReactNode;
export function ProfileEditor({user,name,bio,avatar,renderAvatar,onSaved,onDelete,onShare}:{user:User;name:string;bio:string;avatar:number;renderAvatar:AvatarRenderer;onSaved:(profile:{name:string;bio:string;avatar:number})=>void;onDelete:()=>void;onShare:()=>void}){
 const[draft,setDraft]=useState({name,bio,avatar});const[busy,setBusy]=useState(false);const[error,setError]=useState('');
 useEffect(()=>setDraft({name,bio,avatar}),[name,bio,avatar]);
 return <><form className="profile-editor" onSubmit={async event=>{event.preventDefault();setBusy(true);setError('');try{onSaved(await saveMyProfile(user,draft))}catch(error){setError(error instanceof Error?error.message:'Could not save your profile.')}finally{setBusy(false)}}}>
 <label>Display name<input value={draft.name} onChange={event=>setDraft({...draft,name:event.target.value})} required maxLength={30} autoComplete="nickname"/></label>
 <label>About you<textarea value={draft.bio} onChange={event=>setDraft({...draft,bio:event.target.value})} maxLength={240} rows={3} placeholder="A little about you, your healing era, or your favourite love song…"/><small>{draft.bio.length}/240 · Visible on your public profile</small></label>
 <div><p className="field-label">Your HBH avatar</p><div className="avatar-picker">{[0,1,2,3,4].map(number=><button key={number} type="button" className={draft.avatar===number?'picked':''} aria-label={`Choose avatar ${number+1}`} onClick={()=>setDraft({...draft,avatar:number})}>{renderAvatar(number,42)}</button>)}</div></div>
 {error&&<p role="alert" className="form-error">{error}</p>}<button disabled={busy} className="button primary">{busy?'Saving…':'Save profile'}</button></form>
 <div className="profile-tools"><button className="button" onClick={onShare}>Share my profile</button><button className="text-button danger-text" onClick={onDelete}>Delete account</button></div></>;
}
export function DeleteAccountPanel({user,onDeleted,onBusy}:{user:User;onDeleted:()=>void;onBusy:(busy:boolean)=>void}){
 const[confirmation,setConfirmation]=useState('');const[password,setPassword]=useState('');const[busy,setBusy]=useState(false);const[error,setError]=useState('');
 return <><h2>Delete your account?</h2><p>This permanently removes your account, profile, stories, replies, votes, reports, and saved stories. Replies written by other people are retained.</p><p>If deletion is interrupted, sign in again to finish. Once it starts, removed content cannot be restored.</p><form onSubmit={async event=>{event.preventDefault();if(confirmation!=='DELETE')return;setBusy(true);onBusy(true);setError('');try{await deleteMyAccount(user,password);onDeleted()}catch(error){setError(error instanceof Error?error.message:'Deletion could not finish. Please retry.')}finally{setBusy(false);onBusy(false)}}}>
 <label>Current password<input type="password" value={password} onChange={event=>setPassword(event.target.value)} required autoComplete="current-password" disabled={busy}/></label>
 <label>Type DELETE to confirm<input value={confirmation} onChange={event=>setConfirmation(event.target.value)} required pattern="DELETE" autoComplete="off" disabled={busy}/></label>
 {error&&<p role="alert" className="form-error">{error}</p>}<button className="button danger-button" disabled={busy||confirmation!=='DELETE'||!password}>{busy?'Removing your account…':'Permanently delete my account'}</button></form></>;
}
export function PublicProfilePanel({uid,starters,renderAvatar,onStory,onShare,onEdit}:{uid:string;starters:Story[];renderAvatar:AvatarRenderer;onStory:(id:string)=>void;onShare:()=>void;onEdit?:()=>void}){
 const[profile,setProfile]=useState<PublicProfile|null>(null);const[stories,setStories]=useState<Story[]>([]);const[ready,setReady]=useState(false);const[error,setError]=useState('');
 useEffect(()=>{setReady(false);setError('');setProfile(null);setStories([]);const starter=starterAuthor(uid);
  if(starter){setProfile({uid,...starter});setStories(starters.filter(story=>story.uid===uid));setReady(true);return}
  let profileReady=false;let storiesReady=false;const finish=()=>setReady(profileReady&&storiesReady);
  const fail=()=>setError('Could not load this profile. Please try again.');
  const stopProfile=onSnapshot(doc(db,'publicProfiles',uid),snapshot=>{setProfile(snapshot.exists()?readPublicProfile(uid,snapshot.data()):null);profileReady=true;finish()},fail);
  const stopStories=onSnapshot(query(collection(db,'stories'),where('uid','==',uid)),snapshot=>{setStories(snapshot.docs.map(document=>readStory(document.id,document.data())).filter((story):story is Story=>story!==null));storiesReady=true;finish()},fail);
  return()=>{stopProfile();stopStories()};
 },[uid,starters]);
 if(error)return <p role="alert">{error}</p>;
 if(!ready)return <p role="status">Opening their room…</p>;
 const shown=profile||(stories.length?{uid,name:stories[0].author,bio:'',avatar:0}:null);
 if(!shown)return <><h2>Room not found.</h2><p>This profile is unavailable or has been deleted.</p></>;
 return <>{renderAvatar(shown.avatar,80)}<h2 className="persona-name">{shown.name}</h2><p className="public-bio">{shown.bio||'A little mystery, a lot of heart.'}</p><div className="profile-tools"><button className="button" onClick={onShare}>Share profile</button>{onEdit&&<button className="button" onClick={onEdit}>Edit my profile</button>}</div><h3 className="profile-stories-heading">Stories ({stories.length})</h3>{stories.length?<div className="profile-story-list">{stories.map(story=><button key={story.id} onClick={()=>onStory(story.id)}><span>{story.tag}</span><strong>{story.title}</strong></button>)}</div>:<p>No stories yet.</p>}</>;
}
