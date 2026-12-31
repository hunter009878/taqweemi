// تقويمي: يرسل إشعار أذكار الصباح مع أذان الفجر في البحرين (وأذكار المساء مع العصر لمن فعّلها).
// مفتاح الإرسال الخاص ورمز الجوال محفوظين في GitHub Secret اسمه TQ_SECRET (مو في الملفات). الرسالة فيها نوع الإشعار بس، والنص يكتبه الجوال.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import webpush from 'web-push';
eval(fs.readFileSync(new URL('./ptimes.js',import.meta.url),'utf8')+';globalThis.pTimes=pTimes');
const T0=Date.now(),now=()=>(process.env.NOW?Date.parse(process.env.NOW):T0)+(Date.now()-T0);
const ev=process.env.EVENT||'schedule';
const bh=new Date(now()+3*3600e3),y=bh.getUTCFullYear(),mo=bh.getUTCMonth(),d=bh.getUTCDate();
const key=`${y}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const mode=process.env.MODE||(ev==='schedule'?(bh.getUTCHours()<10?'m':'e'):(fs.readFileSync('test.txt','utf8').includes('send')?'test':'check'));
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
const jobs=subs.filter(s=>mode!=='e'||s.v).map(s=>({s,id:sid(s),t:mode==='m'?P.f+(+s.j||0)+(+s.o||0):mode==='e'?P.a+(+s.j||0):null})).sort((a,b)=>(a.t||0)-(b.t||0));
console.log(`mode=${mode} date=${key} fajr=${hm(P.f)} asr=${hm(P.a)} subscribers=${jobs.length}`);
for(const J of jobs){
  if(mode!=='test'){
    if(log.includes(`SENT ${mode} ${key} ${J.id}`)){console.log('already sent',J.id);continue}
    const wait=Date.UTC(y,mo,d,0,J.t-180)-now();
    if(wait<-120*60e3){out.push(`${new Date(now()).toISOString()} LATE-SKIP ${mode} ${key} ${J.id} target=${hm(J.t)}`);continue}
    if(wait>0){console.log(`waiting ${Math.round(wait/60e3)} min until ${hm(J.t)}`);await sleep(Math.min(wait,85*60e3))}
  }
  let st;
  try{const r=await webpush.sendNotification({endpoint:J.s.e,keys:{p256dh:J.s.k,auth:J.s.a}},JSON.stringify({t:mode,d:key}),{TTL:mode==='test'?900:1800,urgency:'high'});st=r.statusCode}
  catch(e){st=`ERR${e.statusCode||''} ${String(e.body||e.message||'').replace(/https?:\/\/\S+/g,'[url]').replace(/\s+/g,' ').slice(0,90)}`}
  const line=`${new Date(now()).toISOString()} ${String(st).startsWith('2')?'SENT':'FAIL'} ${mode} ${key} ${J.id} target=${hm(J.t)} status=${st}`;
  console.log(line);out.push(line);
}
save();
