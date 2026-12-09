import {useEffect,useRef,useState} from 'react';
import {resolveTheme,type Theme} from './theme-model';
const key='hbh-theme';
function savedTheme(){try{return localStorage.getItem(key)}catch{return null}}
export function useTheme(){
 const explicit=useRef(savedTheme()==='dark'||savedTheme()==='light');
 const[theme,setTheme]=useState<Theme>(()=>resolveTheme(savedTheme(),window.matchMedia('(prefers-color-scheme: dark)').matches));
 useEffect(()=>{document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#140f1c':'#7544d5')},[theme]);
 useEffect(()=>{
  const media=window.matchMedia('(prefers-color-scheme: dark)');
  const system=()=>{if(!explicit.current)setTheme(resolveTheme(null,media.matches))};
  const storage=(event:StorageEvent)=>{if(event.key!==key&&event.key!==null)return;explicit.current=event.newValue==='light'||event.newValue==='dark';setTheme(resolveTheme(event.newValue,media.matches))};
  media.addEventListener('change',system);window.addEventListener('storage',storage);
  return()=>{media.removeEventListener('change',system);window.removeEventListener('storage',storage)};
 },[]);
 function toggleTheme(){const next=theme==='dark'?'light':'dark';explicit.current=true;setTheme(next);try{localStorage.setItem(key,next)}catch{/* The toggle still works when storage is unavailable. */}}
 return {theme,toggleTheme};
}
