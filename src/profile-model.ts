export type PublicProfile={uid:string;name:string;bio:string;avatar:number};
export function profileFields(input:{name:string;bio:string;avatar:number}){
 const name=input.name.trim();const bio=input.bio.trim();
 if(!name||name.length>30)throw Error('Use a display name between 1 and 30 characters.');
 if(bio.length>240)throw Error('Keep your bio to 240 characters or fewer.');
 if(!Number.isInteger(input.avatar)||input.avatar<0||input.avatar>4)throw Error('Choose an HBH avatar.');
 return {name,bio,avatar:input.avatar};
}
export function readPublicProfile(uid:string,value:unknown):PublicProfile|null{
 if(!value||typeof value!=='object')return null;
 const record=value as Record<string,unknown>;
 if(typeof record.name!=='string'||typeof record.bio!=='string'||typeof record.avatar!=='number')return null;
 try{return {uid,...profileFields({name:record.name,bio:record.bio,avatar:record.avatar})}}catch{return null}
}
