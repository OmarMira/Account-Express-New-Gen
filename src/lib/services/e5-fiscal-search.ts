import { spawn } from 'node:child_process';
type FiscalSource={url:string;edition:string;heading:string;text:string;retrievedAt:string};
export async function localFiscalSearch(query:string,year:number):Promise<FiscalSource[]>{
 const python=process.env.AE_E5_LAB_PYTHON;
 const worker=process.env.AE_E5_LAB_FISCAL_WORKER;
 if(!python||!worker||(!Number.isInteger(year)||year<1900||year>new Date().getFullYear())||query.length<10||query.length>1500||process.env.AI_DISABLED?.trim()==='1')return [];
 return new Promise(resolve=>{
  const child=spawn(python,[worker,'query'],{windowsHide:true,stdio:['pipe','pipe','ignore'],env:{...Object.fromEntries(Object.entries(process.env).filter(([key])=>['systemroot','windir','path','pathext','temp','tmp','userprofile','localappdata','appdata','homedrive','homepath','comspec','processor_architecture','number_of_processors','virtual_env'].includes(key.toLowerCase()))),NODE_ENV:process.env.NODE_ENV,HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1',PYTHONUTF8:'1'}});
  let buffer='',settled=false;
  const finish=(result:FiscalSource[])=>{if(settled)return;settled=true;clearTimeout(timer);resolve(result);};
  const timer=setTimeout(()=>{child.kill();finish([]);},45000);
  child.on('error',()=>finish([]));child.stdin.on('error',()=>finish([]));
  child.stdout.setEncoding('utf8');child.stdout.on('data',(c:string)=>{buffer+=c;if(buffer.length>50000){child.kill();finish([]);}});
  child.on('close',code=>{
   if(code!==0)return finish([]);
   try{
    const row=JSON.parse(buffer.trim());
    if(row.status!=='sources_for_review'||row.taxDetermination!==false||!Array.isArray(row.sources))return finish([]);
    const sources=row.sources.filter((s:unknown):s is FiscalSource=>{
     if(!s||typeof s!=='object')return false;
     const x=s as Record<string,unknown>;
     return ['url','edition','heading','text','retrievedAt'].every(k=>typeof x[k]==='string')&&new URL(x.url as string).protocol==='https:'&&new URL(x.url as string).hostname==='www.irs.gov';
    }).slice(0,3);
    finish(sources);
   }catch{finish([]);}
  });
  child.stdin.end(JSON.stringify({query,taxYear:year,scope:'federal_tax'})+'\n','utf8');
 });
}
