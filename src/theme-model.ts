export type Theme='light'|'dark';
export function resolveTheme(saved:string|null,prefersDark:boolean):Theme{return saved==='light'||saved==='dark'?saved:prefersDark?'dark':'light'}
export function resultColors(dark:boolean){return dark?{surface:'#261d34',text:'#f7efff',muted:'#c2b1d1',accent:'#c9aeff',track:'#443355',bar:'#a883f3',low:'#efa88d',outline:'#08060d'}:{surface:'#eee3fc',text:'#2c2234',muted:'#74617e',accent:'#7544d5',track:'#e2d2f3',bar:'#8450d3',low:'#d98c79',outline:'#2c2234'}}
