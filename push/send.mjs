// تقويمي: يرسل إشعار أذكار الصباح مع أذان الفجر في البحرين (وأذكار المساء مع العصر لمن فعّلها).
// GitHub يأخر المواعيد المجدولة أحياناً ساعات، فكل تشغيل مجدول يشيّك بالساعة الحقيقية: أي إشعار موعده قريب يرسله، وأي إشعار فاته من شوي يرسله متأخر، وغير كذا يطلع بدون ما يكتب شي.
// ورسائلها المجدولة: push/times.txt فيه بس رقم الجوال المختصر والساعة والأيام، بدون أي نص.
// مفتاح الإرسال الخاص ورمز الجوال محفوظين في GitHub Secret اسمه TQ_SECRET (مو في الملفات). الرسالة فيها نوع الإشعار بس، والنص يكتبه الجوال.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import webpush from 'web-push';
eval(fs.readFileSync(new URL('./ptimes.js',import.meta.url),'utf8')+';globalThis.pTimes=pTimes');
const T0=Date.now(),now=()=>(process.env.NOW?Date.parse(process.env.NOW):T0)+(Date.now()-T0);
const ev=process.env.EVENT||'schedule';
const bh=new Date(now()+3*3600e3),y=bh.getUTCFullYear(),mo=bh.getUTCMonth(),d=bh.getUTCDate();
const key=`${y}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const tt=ev==='schedule'?'':fs.readFileSync('test.txt','utf8');
const mode=process.env.MODE||(ev==='schedule'?'auto':(tt.includes('sendw')?'wtest':tt.includes('send')?'test':'check'));
// رسائلها المجدولة: سطر لكل جوال «رمز مختصر، الساعة، الأيام» (٠ الأحد … ٦ السبت). ما فيه أي نص.
const TIMES=(fs.existsSync('times.txt')?fs.readFileSync('times.txt','utf8'):'').split('\n').map(l=>l.trim().match(/^([0-9a-f]{6}) ([01]\d|2[0-3]):([0-5]\d) ([0-6]{1,7})$/)).filter(Boolean).map(m=>({id:m[1],t:+m[2]*60+ +m[3],days:m[4]}));
const AHEAD=+(process.env.AHEAD||40),LATE={m:120,e:120,w:60};
const LOG='log.txt',log=fs.existsSync(LOG)?fs.readFileSync(LOG,'utf8'):'';const out=[];
const save=()=>{if(out.length){const all=(log+out.join('\n')+'\n').split('\n').filter(Boolean).slice(-300);fs.writeFileSync(LOG,all.join('\n')+'\n')}};
const VAPID_PUBLIC='BPucEpx7B94DiZaoKdw2UCxLOV5fm1tBDdDUZrsYtZ0FfP3yi_CqpZoR6HUc1RHGH8qL0sfoCyQnzm2I6gOSvII',VAPID_SUBJECT='https://hunter009878.github.io/taqweemi/';
// يقبل الرمز حتى لو انلصق بسطر جديد أو بدون مسافة: المفتاح ٤٣ حرف، والرمز يبدأ بـ TQ1.
const raw=String(process.env.TQ_SECRET||''),CODE_RE=/TQ1\.[A-Za-z0-9_-]{40,}/g;
const codes=raw.match(CODE_RE)||[],km=raw.replace(CODE_RE,' ').match(/[A-Za-z0-9_-]{43}/);
const diag=`len=${raw.length} codes=${codes.length} key=${km?km[0].length:0}`;
console.log('secret check:',diag);
if(!km||!codes.length){if(mode==='test'||mode==='check'||!log.includes(`NO-KEY ${key}`))out.push(`${new Date(now()).toISOString()} NO-KEY ${key} ${mode} ${diag}`);save();process.exit(0)}
const cfg={vapid:{publicKey:VAPID_PUBLIC,privateKey:km[0],subject:VAPID_SUBJECT},subs:codes};
if(mode==='check'){out.push(`${new Date(now()).toISOString()} CHECK-OK ${key} ${diag}`);save();process.exit(0)}
webpush.setVapidDetails(cfg.vapid.subject,cfg.vapid.publicKey,cfg.vapid.privateKey);
const dec=c=>{try{const j=JSON.parse(Buffer.from(String(c).trim().replace(/^TQ1\./,'').replace(/-/g,'+').replace(/_/g,'/'),'base64').toString('utf8'));return j&&j.e&&j.k&&j.a?j:null}catch(e){return null}};
const subs=(cfg.subs||[]).map(dec).filter(Boolean);
const P=pTimes(new Date(y,mo,d,12));
const hm=m=>m==null?'-':String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const sid=s=>createHash('sha256').update(s.e).digest('hex').slice(0,6);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const dkey=k=>{const b=new Date(Date.UTC(y,mo,d+k));return`${b.getUTCFullYear()}-${String(b.getUTCMonth()+1).padStart(2,'0')}-${String(b.getUTCDate()).padStart(2,'0')}`};
const autoJobs=()=>{const r=[],win=(ty,at)=>{const dl=(at-now())/60e3;return dl>=-LATE[ty]&&dl<=AHEAD};
 for(const s of subs){const id=sid(s);
  const fm=P.f+(+s.j||0)+(+s.o||0),at=Date.UTC(y,mo,d,0,fm-180);if(win('m',at))r.push({s,id,ty:'m',t:fm,at,key});
  if(s.v){const ea=P.a+(+s.j||0),at2=Date.UTC(y,mo,d,0,ea-180);if(win('e',at2))r.push({s,id,ty:'e',t:ea,at:at2,key})}
  for(const T of TIMES.filter(x=>x.id===id))for(const k of[0,1]){const dow=new Date(Date.UTC(y,mo,d+k)).getUTCDay();if(!T.days.includes(String(dow)))continue;const at3=Date.UTC(y,mo,d+k,0,T.t-180);if(win('w',at3))r.push({s,id,ty:'w',t:T.t,at:at3,key:dkey(k)})}}
 return r.filter(J=>!log.includes(`SENT ${J.ty} ${J.key} ${J.id}`)).sort((a,b)=>a.at-b.at)};
const jobs=mode==='auto'?autoJobs():subs.filter(s=>mode!=='e'||s.v).map(s=>({s,id:sid(s),ty:mode==='wtest'?'w':mode,t:mode==='m'?P.f+(+s.j||0)+(+s.o||0):mode==='e'?P.a+(+s.j||0):null,at:null,key})).sort((a,b)=>(a.t||0)-(b.t||0));
if(mode==='auto'&&!jobs.length){console.log(`nothing due (${key} ${hm(Math.round(((now()+3*3600e3)%864e5)/60e3)%1440)} BH)`);process.exit(0)}
console.log(`mode=${mode} date=${key} fajr=${hm(P.f)} asr=${hm(P.a)} jobs=${jobs.map(j=>j.ty+'@'+hm(j.t)).join(',')}`);
for(const J of jobs){
  if(mode!=='test'&&mode!=='wtest'){
    if(log.includes(`SENT ${J.ty} ${J.key} ${J.id}`)){console.log('already sent',J.ty,J.id);continue}
    const wait=(J.at??Date.UTC(y,mo,d,0,J.t-180))-now();
    if(wait<-120*60e3){out.push(`${new Date(now()).toISOString()} LATE-SKIP ${mode} ${key} ${J.id} target=${hm(J.t)}`);continue}
    if(wait>0){console.log(`waiting ${Math.round(wait/60e3)} min until ${hm(J.t)}`);await sleep(Math.min(wait,80*60e3))}
  }
  let st;
  try{const r=await webpush.sendNotification({endpoint:J.s.e,keys:{p256dh:J.s.k,auth:J.s.a}},JSON.stringify({t:J.ty,d:J.key||key}),{TTL:mode==='test'||mode==='wtest'?900:1800,urgency:'high'});st=r.statusCode}
  catch(e){st=`ERR${e.statusCode||''} ${String(e.body||e.message||'').replace(/https?:\/\/\S+/g,'[url]').replace(/\s+/g,' ').slice(0,90)}`}
  const line=`${new Date(now()).toISOString()} ${String(st).startsWith('2')?'SENT':'FAIL'} ${mode==='wtest'?'wtest':J.ty} ${J.key||key} ${J.id} target=${hm(J.t)} status=${st}`;
  console.log(line);out.push(line);
}
save();
