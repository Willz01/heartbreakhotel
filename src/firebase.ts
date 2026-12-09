import {initializeApp} from 'firebase/app';
import {getAuth} from 'firebase/auth';
import {getFirestore} from 'firebase/firestore';
// Public Firebase web configuration. Access is enforced by Auth and Firestore rules,
// never by hiding these browser-visible identifiers. No service-account key belongs here.
const env=import.meta.env;
const config={
 apiKey:env.VITE_FIREBASE_API_KEY||'AIzaSyAugtUdbkMsduxfRz2_jOj_kCbZgcPxbp8',
 authDomain:env.VITE_FIREBASE_AUTH_DOMAIN||'heartbreakhotel-hbh.firebaseapp.com',
 projectId:env.VITE_FIREBASE_PROJECT_ID||'heartbreakhotel-hbh',
 appId:env.VITE_FIREBASE_APP_ID||'1:1010930282222:web:408a0825a1aad5dad2cdff',
 storageBucket:env.VITE_FIREBASE_STORAGE_BUCKET||'heartbreakhotel-hbh.firebasestorage.app',
 messagingSenderId:'1010930282222',
};
export const configured=true;
const app=initializeApp(config);
export const auth=getAuth(app);
export const db=getFirestore(app);
