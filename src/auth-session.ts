import {signInAnonymously,type User} from 'firebase/auth';
import {auth} from './firebase';
let pending:Promise<User>|undefined;
export async function ensureSession():Promise<User>{
 await auth.authStateReady();
 if(auth.currentUser)return auth.currentUser;
 if(!pending)pending=signInAnonymously(auth).then(result=>result.user).finally(()=>{pending=undefined});
 return pending;
}
