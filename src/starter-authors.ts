// Fictional starter personas. These are content authors, not Firebase login accounts.
export const starterAuthors=[
 {id:'starter-emotional',name:'emotionally.unavailable',avatar:0,bio:'Recovering overthinker. Keeping the plant, losing the baggage.'},
 {id:'starter-peachy',name:'peachy.again',avatar:3,bio:'One tiny win at a time. Learning to choose myself.'},
 {id:'starter-delulu',name:'delulu.deluxe',avatar:1,bio:'Professional plot-twist collector. Retired from checking their stories. Mostly.'},
 {id:'starter-main',name:'main.character',avatar:2,bio:'Taking myself on dates and romanticising the little things.'},
 {id:'starter-overthinker',name:'certified.overthinker',avatar:4,bio:'Here for a good debrief and a very specific playlist.'},
 {id:'starter-soft',name:'soft.heart',avatar:3,bio:'A little encouragement for whoever needs it today.'},
];
export const starterAuthor=(id:string)=>starterAuthors.find(author=>author.id===id);
