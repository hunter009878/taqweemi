const PLAT=26.2285,PLON=50.586;
function pTimes(dt){let Y=dt.getFullYear(),M=dt.getMonth()+1;const d=dt.getDate();if(M<=2){Y--;M+=12}
 const A=Math.floor(Y/100),B=2-A+Math.floor(A/4),J=Math.floor(365.25*(Y+4716))+Math.floor(30.6001*(M+1))+d+B-1524.5-PLON/360,R=Math.PI/180;
 const sun=t=>{const D=J+t/24-2451545,g=(357.529+.98560028*D)%360,q=(280.459+.98564736*D)%360,L=(q+1.915*Math.sin(g*R)+.02*Math.sin(2*g*R))%360,e=23.439-.00000036*D;
  let RA=Math.atan2(Math.cos(e*R)*Math.sin(L*R),Math.cos(L*R))/R/15;RA=(RA+24)%24;const dec=Math.asin(Math.sin(e*R)*Math.sin(L*R))/R;let eq=q/15-RA;eq=((eq+12)%24+24)%24-12;return[dec,eq]};
 const noon=t=>((12-sun(t)[1])%24+24)%24;
 const at=(a,t,ccw)=>{const dec=sun(t)[0],n=noon(t),x=(-Math.sin(a*R)-Math.sin(dec*R)*Math.sin(PLAT*R))/(Math.cos(dec*R)*Math.cos(PLAT*R)),h=Math.acos(Math.max(-1,Math.min(1,x)))/R/15;return n+(ccw?-h:h)};
 const asr=t=>{const dec=sun(t)[0];return at(-Math.atan(1/(1+Math.tan(Math.abs(PLAT-dec)*R)))/R,t,false)};
 let T={f:5,s:6,z:12,a:13,m:18};for(let i=0;i<2;i++)T={f:at(18.5,T.f,true),s:at(.833,T.s,true),z:noon(T.z),a:asr(T.a),m:at(.833,T.m,false)};
 const mn=h=>(h+3-PLON/15)*60;
 return{f:Math.round(mn(T.f)+1.3),s:Math.floor(mn(T.s)),z:Math.round(mn(T.z)+2.2),a:Math.round(mn(T.a)),m:Math.round(mn(T.m)+1)}}
