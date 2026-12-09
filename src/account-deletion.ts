export const OWNED_CONTENT_COLLECTIONS=['stories','comments','votes','reports'] as const;
export type OwnedContentCollection=typeof OWNED_CONTENT_COLLECTIONS[number];
export async function runAccountDeletion(actions:{reauthenticate:()=>Promise<unknown>;markDeleting:()=>Promise<unknown>;removeOwned:(collection:OwnedContentCollection)=>Promise<unknown>;removeProfiles:()=>Promise<unknown>;removeLogin:()=>Promise<unknown>}){
 await actions.reauthenticate();
 await actions.markDeleting();
 for(const name of OWNED_CONTENT_COLLECTIONS)await actions.removeOwned(name);
 await actions.removeProfiles();
 await actions.removeLogin();
}
