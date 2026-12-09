export const dimensions=[
 {name:'Communication',description:'Can you talk openly and feel heard?'},
 {name:'Trust',description:'Do you feel safe, honest, and secure together?'},
 {name:'Shared values',description:'Do the things that matter most line up?'},
 {name:'Effort',description:'Do you both show up and make time?'},
 {name:'Conflict repair',description:'Can you apologise, listen, and reconnect?'},
];
export type LoveResult={a:string;b:string;values:number[]};
export function describeResult(values:number[]){
 const total=values.reduce((a,b)=>a+b,0);const score=Math.round(total/25*100);
 return {score,heading:total>18?'There’s something here.':'A little room to grow.',insight:values.some(v=>v<3)?'Start with the lowest bar. What is one small change you could each make this week?':total>18?'Your answers suggest a solid foundation. Keep making time for honest check-ins.':'There’s room to grow together. Pick one area and talk about what a stronger connection would look like.'};
}
