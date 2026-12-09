import {useEffect,useState} from 'react';
import {onAuthStateChanged} from 'firebase/auth';
import {collection,doc,onSnapshot,query,where,serverTimestamp,setDoc,Timestamp,type Unsubscribe} from 'firebase/firestore';
import {auth,db} from './firebase';
import {ensureSession} from './auth-session';
import {countOnline,ONLINE_WINDOW_MS} from './presence-model';
export function useOnlinePresence(){
 const[count,setCount]=useState<number|null>(null);
 const[unavailable,setUnavailable]=useState(false);
 useEffect(()=>{
  let disposed=false;let uid:string|undefined;let stopQuery:Unsubscribe|undefined;
  let records:{uid:string;lastSeen:number}[]=[];let serverReady=false;let writing=false;let generation=0;
  const fail=()=>{if(!disposed){serverReady=false;setCount(null);setUnavailable(true)}};
  const refresh=()=>{if(!disposed&&serverReady&&navigator.onLine){setCount(countOnline(records,Date.now()));setUnavailable(false)}};
  async function heartbeat(){
   if(disposed||!uid||writing||!navigator.onLine||document.visibilityState==='hidden')return;
   const identity=uid;writing=true;
   try{await setDoc(doc(db,'presence',identity),{uid:identity,lastSeen:serverTimestamp()})}catch{if(uid===identity)fail()}finally{writing=false}
  }
  function subscribe(){
   stopQuery?.();if(!uid||disposed)return;const version=++generation;
   const recent=query(collection(db,'presence'),where('lastSeen','>',Timestamp.fromMillis(Date.now()-ONLINE_WINDOW_MS)));
   stopQuery=onSnapshot(recent,{includeMetadataChanges:true},snapshot=>{
    if(disposed||version!==generation)return;
    if(snapshot.metadata.fromCache){serverReady=false;setCount(null);return}
    records=snapshot.docs.flatMap(document=>{const data=document.data();return typeof data.uid==='string'&&data.lastSeen instanceof Timestamp?[{uid:data.uid,lastSeen:data.lastSeen.toMillis()}]:[]});
    serverReady=true;refresh();
   },fail);
  }
  const stopAuth=onAuthStateChanged(auth,user=>{
   if(disposed)return;
   if(!user){uid=undefined;++generation;stopQuery?.();serverReady=false;setCount(null);void ensureSession().catch(fail);return}
   if(uid===user.uid)return;
   uid=user.uid;serverReady=false;setCount(null);void heartbeat();subscribe();
  });
  const writeTimer=setInterval(()=>void heartbeat(),30_000);
  const countTimer=setInterval(refresh,10_000);
  const queryTimer=setInterval(subscribe,60_000);
  const online=()=>{setUnavailable(false);void heartbeat();subscribe()};
  const offline=()=>{serverReady=false;setCount(null);setUnavailable(true)};
  const visible=()=>{if(document.visibilityState==='visible')online()};
  window.addEventListener('online',online);window.addEventListener('offline',offline);document.addEventListener('visibilitychange',visible);
  return()=>{disposed=true;++generation;stopAuth();stopQuery?.();clearInterval(writeTimer);clearInterval(countTimer);clearInterval(queryTimer);window.removeEventListener('online',online);window.removeEventListener('offline',offline);document.removeEventListener('visibilitychange',visible)};
 },[]);
 return {count,unavailable};
}
