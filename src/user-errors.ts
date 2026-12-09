export type ErrorAction='sign-in'|'register'|'delete-account'|'profile'|'vote'|'story'|'reply'|'bookmark'|'report'|'reset-password'|'ghost'|'load'|'load-profile'|'sign-out'|'chart';
export class UserInputError extends Error{constructor(message:string){super(message);this.name='UserInputError'}}
function errorCode(error:unknown){
 if(!error||typeof error!=='object'||!('code' in error)||typeof error.code!=='string')return '';
 return /^[a-z][a-z0-9/-]{1,80}$/i.test(error.code)?error.code:'';
}
const fallback:Record<ErrorAction,string>={
 'sign-in':'We couldn’t sign you in. Please try again.',
 register:'We couldn’t finish setting up your account. Please try again.',
 'delete-account':'We couldn’t finish deleting your account. Please try again.',
 profile:'We couldn’t save your profile. Please try again.',
 vote:'We couldn’t save your vote. Please try again.',
 story:'We couldn’t post your story. Please try again.',
 reply:'We couldn’t post your reply. Please try again.',
 bookmark:'We couldn’t save this story. Please try again.',
 report:'We couldn’t send your report. Please try again.',
 'reset-password':'We couldn’t send the reset email. Please try again.',
 ghost:'We couldn’t start guest mode. Please try again.',
 load:'We couldn’t load this right now. Please try again shortly.',
 'load-profile':'We couldn’t load this profile. Please try again.',
 'sign-out':'We couldn’t sign you out. Please try again.',
 chart:'We couldn’t save your chart. Please try again.',
};
export function userErrorMessage(error:unknown,action:ErrorAction):string{
 if(error instanceof UserInputError)return error.message;
 const code=errorCode(error);
 if(['auth/network-request-failed','unavailable','deadline-exceeded'].includes(code))return 'We couldn’t connect. Check your internet connection and try again.';
 if(['auth/too-many-requests','resource-exhausted'].includes(code))return 'Too many attempts. Please wait a moment and try again.';
 if(['auth/invalid-credential','auth/wrong-password','auth/user-not-found','auth/invalid-login-credentials'].includes(code))return action==='delete-account'?'That password doesn’t look right. Please try again.':'The email or password doesn’t look right. Please try again.';
 if(code==='auth/invalid-email')return 'Please enter a valid email address.';
 if(['auth/email-already-in-use','auth/credential-already-in-use'].includes(code))return 'That email is already in use. Try signing in instead.';
 if(['auth/weak-password','auth/password-does-not-meet-requirements'].includes(code))return 'Please choose a stronger password and try again.';
 if(['auth/requires-recent-login','auth/user-token-expired','auth/invalid-user-token','unauthenticated'].includes(code))return 'Please sign in again, then try once more.';
 if(['auth/operation-not-allowed','auth/unauthorized-domain'].includes(code))return action==='vote'||action==='ghost'?'Guest mode is unavailable right now. Please sign in instead.':'Sign-in is temporarily unavailable. Please try again later.';
 if(code==='auth/user-disabled')return 'This account is currently unavailable. Please contact support if you need help.';
 if(code==='permission-denied')return action==='vote'?'Voting is temporarily unavailable. Please try again shortly.':fallback[action];
 return fallback[action];
}
export function reportUserError(error:unknown,action:ErrorAction):string{
 // Keep diagnostics out of the UI; do not log passwords, emails, request bodies,
 // raw SDK messages, or Firebase customData.
 if(!(error instanceof UserInputError))console.error('[HBH]',{action,code:errorCode(error)||'unknown'});
 return userErrorMessage(error,action);
}
