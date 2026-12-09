import {useEffect,useState} from 'react';
import {doc,onSnapshot} from 'firebase/firestore';
import {db} from './firebase';
import {readPublicProfile,type PublicProfile} from './profile-model';
import {starterAuthor} from './starter-authors';
export function useAuthorProfiles(ids:string[]){
 const[profiles,setProfiles]=useState<Record<string,PublicProfile>>({});const key=[...new Set(ids)].sort().join('|');
 useEffect(()=>{let active=true;const stops=key.split('|').filter(Boolean).filter(uid=>!starterAuthor(uid)).map(uid=>onSnapshot(doc(db,'publicProfiles',uid),snapshot=>{if(!active)return;const profile=snapshot.exists()?readPublicProfile(uid,snapshot.data()):null;setProfiles(previous=>{const next={...previous};if(profile)next[uid]=profile;else delete next[uid];return next})},()=>{}));return()=>{active=false;stops.forEach(stop=>stop())}},[key]);
 return profiles;
}
