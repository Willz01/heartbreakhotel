import {deleteUser,reauthenticateWithCredential,EmailAuthProvider,updateProfile,type User} from 'firebase/auth';
import {collection,doc,getDoc,getDocsFromServer,query,where,limit,writeBatch,setDoc,serverTimestamp} from 'firebase/firestore';
import {db} from './firebase';
import {profileFields} from './profile-model';
import {runAccountDeletion} from './account-deletion';
import {UserInputError} from './user-errors';
export async function publishOwnProfile(user:User){
 if(user.isAnonymous)return;
 if((await getDoc(doc(db,'accountDeletions',user.uid))).exists())return;
 const [privateDoc,publicDoc]=await Promise.all([getDoc(doc(db,'profiles',user.uid)),getDoc(doc(db,'publicProfiles',user.uid))]);
 if(!privateDoc.exists()||publicDoc.exists())return;
 const data=privateDoc.data();const fields=profileFields({name:data.name||user.displayName||'hotel.guest',bio:data.bio||'',avatar:data.avatar||0});
 await setDoc(doc(db,'publicProfiles',user.uid),{uid:user.uid,...fields});
}
export async function saveMyProfile(user:User,input:{name:string;bio:string;avatar:number}){
 if(user.isAnonymous)throw new UserInputError('Create an account to edit your public profile.');
 const fields=profileFields(input);const old=await getDoc(doc(db,'profiles',user.uid));const batch=writeBatch(db);
 batch.set(doc(db,'profiles',user.uid),{...(!old.exists()?{saved:[],createdAt:serverTimestamp()}:{}),...fields},{merge:true});
 batch.set(doc(db,'publicProfiles',user.uid),{uid:user.uid,...fields});
 await batch.commit();
 // The Firestore profile is canonical; a transient Auth metadata failure does not undo it.
 await updateProfile(user,{displayName:fields.name}).catch(()=>{});
 return fields;
}
export async function deleteMyAccount(user:User,password:string){
 if(user.isAnonymous||!user.email)throw new UserInputError('Sign into your account before deleting it.');
 await runAccountDeletion({
  reauthenticate:()=>reauthenticateWithCredential(user,EmailAuthProvider.credential(user.email!,password)),
  markDeleting:()=>setDoc(doc(db,'accountDeletions',user.uid),{uid:user.uid,state:'deleting',createdAt:serverTimestamp()}),
  removeOwned:async name=>{
   while(true){
    const snapshot=await getDocsFromServer(query(collection(db,name),where('uid','==',user.uid),limit(200)));
    if(snapshot.empty)break;
    const batch=writeBatch(db);snapshot.docs.forEach(document=>batch.delete(document.ref));await batch.commit();
   }
  },
  removeProfiles:async()=>{
   const batch=writeBatch(db);
   for(const name of ['profiles','publicProfiles','presence'])batch.delete(doc(db,name,user.uid));
   await batch.commit();
  },
  removeLogin:()=>deleteUser(user),
 });
 // Keep the deletion marker so old, still-valid ID tokens cannot write.
 try{for(const key of ['hbh-saved','hbh-avatar','hbh-guest','hbh-stories'])localStorage.removeItem(key)}catch{/* Auth and server data deletion already succeeded. */}
}
