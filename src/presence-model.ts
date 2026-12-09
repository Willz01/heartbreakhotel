export const ONLINE_WINDOW_MS=90_000;
export function countOnline(records:{uid:string;lastSeen:number}[],now:number):number{
 return new Set(records.filter(record=>Number.isFinite(record.lastSeen)&&record.lastSeen>now-ONLINE_WINDOW_MS&&record.lastSeen<=now+10_000).map(record=>record.uid)).size;
}
