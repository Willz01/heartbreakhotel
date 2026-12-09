import {resultColors} from './theme-model';
import {reportUserError} from './user-errors';
import {useEffect,useRef,useState,useId} from 'react';
import {dimensions,describeResult,type LoveResult} from './lovometer-model';
const font='Arial, sans-serif';
function wrap(text:string,max:number,size:number,weight=400){
 const context=document.createElement('canvas').getContext('2d');
 if(!context)return [text];context.font=`${weight} ${size}px ${font}`;
 const words=text.split(/\s+/);const lines:string[]=[];let line='';
 for(const word of words){const next=line?line+' '+word:word;if(context.measureText(next).width>max&&line){lines.push(line);line=word}else line=next}if(line)lines.push(line);return lines;
}
export function LoveResultCard({result,onError,dark=false}:{result:LoveResult;onError:(message:string)=>void;dark?:boolean}){
 const container=useRef<HTMLDivElement>(null);const svg=useRef<SVGSVGElement>(null);const [width,setWidth]=useState(480);const[busy,setBusy]=useState(false);
 useEffect(()=>{const el=container.current;if(!el)return;const observer=new ResizeObserver(([entry])=>setWidth(Math.max(260,Math.round(entry.contentRect.width))));observer.observe(el);return()=>observer.disconnect()},[]);
 const colors=resultColors(dark);const surfaceId='love-surface-'+useId().replace(/:/g,'');
 const pad=width<400?22:30;const inner=width-pad*2;const summary=describeResult(result.values);const headingSize=width<400?23:27;const heading=wrap(summary.heading,inner,headingSize,700);
 let y=218+(heading.length-1)*32;
 const rows=dimensions.map((d,i)=>{const description=wrap(d.description,inner-40,13);const top=y;y+=71+description.length*17;return {...d,value:result.values[i],top,description,barY:top+14+description.length*17}});
 const insight=wrap(summary.insight,inner,14);const insightY=y+13;const disclaimer='Based only on your answers, equally weighted. For fun and reflection, not a scientific compatibility test.';const fine=wrap(disclaimer,inner,13);const fineY=insightY+insight.length*21+31;const height=fineY+fine.length*19+35;
 async function download(){if(!svg.current||busy)return;setBusy(true);let sourceUrl='';let outputUrl='';try{
  const clone=svg.current.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width',String(width));clone.setAttribute('height',String(height));
  sourceUrl=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'}));
  const image=new Image();await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(Error('Could not render result image'));image.src=sourceUrl});
  const canvas=document.createElement('canvas');canvas.width=width*3;canvas.height=height*3;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image export unavailable');ctx.scale(3,3);ctx.drawImage(image,0,0,width,height);
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not create PNG')),'image/png'));
  outputUrl=URL.createObjectURL(blob);const link=document.createElement('a');link.href=outputUrl;link.download='hbh-love-reflection.png';document.body.append(link);link.click();link.remove();
  // Give Safari time to begin its download before releasing the Blob.
  const completedUrl=outputUrl;outputUrl='';setTimeout(()=>URL.revokeObjectURL(completedUrl),30000);
 }catch(error){onError(reportUserError(error,'chart'))}finally{if(sourceUrl)URL.revokeObjectURL(sourceUrl);if(outputUrl)URL.revokeObjectURL(outputUrl);setBusy(false)}}
 return <div className="love-result-wrap" ref={container}><svg ref={svg} className="love-result-card" xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-labelledby="love-result-title love-result-description" fontFamily={font}>
 <defs><linearGradient id={surfaceId} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={colors.surface}/><stop offset="1" stopColor={dark?'#191320':colors.surface}/></linearGradient></defs>
 <title id="love-result-title">{result.a} + {result.b}: {summary.score}% relationship reflection</title><desc id="love-result-description">{dimensions.map((d,i)=>`${d.name}: ${result.values[i]} out of five`).join('. ')}. {summary.insight} {disclaimer}</desc>
 <rect x="5" y="6" width={width-6} height={height-7} rx="20" fill={colors.outline}/><rect x="1" y="1" width={width-7} height={height-8} rx="20" fill={dark?`url(#${surfaceId})`:colors.surface} stroke={dark?'#715085':colors.outline} strokeWidth="2"/>
 <g fill={colors.text}><text x={width/2} y="45" textAnchor="middle" fontSize="13" fontWeight="700" letterSpacing="2" textLength={(result.a.length+result.b.length)>30?inner:undefined} lengthAdjust="spacingAndGlyphs">{result.a} + {result.b}</text>
 <text x={width/2} y="143" textAnchor="middle" fill={colors.accent} fontSize="88" fontWeight="700" letterSpacing="-5">{summary.score}<tspan fontSize="35" letterSpacing="-1">%</tspan></text>
 {heading.map((line,i)=><text key={i} x={width/2} y={190+i*32} textAnchor="middle" fontSize={headingSize} fontWeight="700" letterSpacing="-.6">{line}</text>)}
 {rows.map(d=><g key={d.name}><text x={pad} y={d.top} fontSize="16" fontWeight="700">{d.name}</text><text x={width-pad-4} y={d.top} fontSize="15" textAnchor="end">{d.value}/5</text>{d.description.map((line,i)=><text key={i} x={pad} y={d.top+20+i*17} fontSize="13" fill={colors.muted}>{line}</text>)}<rect x={pad} y={d.barY} width={inner-5} height="17" rx="8.5" fill={colors.track}/><rect x={pad} y={d.barY} width={(inner-5)*d.value/5} height="17" rx="8.5" fill={d.value<3?colors.low:colors.bar}/></g>)}
 {insight.map((line,i)=><text key={i} x={pad} y={insightY+i*21} fontSize="14">{line}</text>)}
 {fine.map((line,i)=><text key={i} x={pad} y={fineY+i*19} fontSize="13" fill={colors.muted}>{line}</text>)}
 <text x={pad} y={height-22} fontSize="10" fontWeight="700" letterSpacing="1.5" fill={colors.accent}>HEARTBREAK HOTEL · THE LOVOMETER</text></g></svg><button className="button save-result" disabled={busy} onClick={download}>{busy?'Saving…':'Save your chart as PNG'}</button></div>
}
