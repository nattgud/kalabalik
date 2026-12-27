// Snabbsiktet: gyrot ska ta bort kamerans fördröjning på alla sorters mobiler, och aldrig användas när det inte stämmer med kameran.   node tools/test-snabbsikte.mjs
import { Snabbsikte } from '../public/js/snabbsikte.js'; import { Sikte, plats } from '../public/js/sikte.js';
const R = Math.random, ga = () => (R()+R()+R()+R()-2)/0.577, rad=1/57.29578;
function kor({ L=110, kf=0.8, s=0, hz=60, skarm=90, brus=2, avst=2600, utanGyro=0, felGyro=0, tapp=0 }) {
  // hand: yaw/pitch i radianer, riktning mot TV i enheter: x=avst*tan(yaw)
  const N=45*1000, Y=[],P=[]; let y=0,p=0,vy=0,vp=0,my=0,mp=0; for (let t=0;t<N;t++){ if(t%900===0){my=(R()-.5)*1100/avst;mp=(R()-.5)*600/avst;} const k=130; /* kritiskt dämpad, topp ~0,15 s */ vy+=((my-y)*k-vy*2*Math.sqrt(k))*0.001; vp+=((mp-p)*k-vp*2*Math.sqrt(k))*0.001; y+=vy*0.001;p+=vp*0.001; const d=0.0018; Y.push(y+Math.sin(t/21)*d*0.4+Math.sin(t/57)*d);P.push(p+Math.sin(t/25)*d*0.4+Math.sin(t/71)*d); }
  const W=1920,H=1080,f=W*0.8*kf*1.25, G=new Snabbsikte(), Si=new Sikte(()=>null), a=skarm*rad, HORN=[[100,100],[1500,100],[1500,800],[100,800]];
  // kamerans axlar i världen (x höger, y upp, z mot betraktaren): fram = -z. Skärmens höger/upp, sedan mobilens axlar
  const axlar=(t)=>{const cy=Math.cos(Y[t]),sy=Math.sin(Y[t]),cp=Math.cos(P[t]),sp=Math.sin(P[t]);const fr=[sy*cp,sp,-cy*cp],ho=[cy,0,sy],up=[ho[1]*fr[2]-ho[2]*fr[1],ho[2]*fr[0]-ho[0]*fr[2],ho[0]*fr[1]-ho[1]*fr[0]].map(v=>-v*-1);return{fr,ho,up};};
  const sant=(t)=>{const {fr}=axlar(t);return[800+fr[0]/-fr[2]*avst,450-fr[1]/-fr[2]*avst];};
  const quad=(t)=>{const{fr,ho,up}=axlar(t);return HORN.map(([X,Yy])=>{const w=[X-800,450-Yy,-avst],d=(q)=>q[0]*w[0]+q[1]*w[1]+q[2]*w[2],z=d(fr);return{x:W/2+d(ho)/z*f+ga()*brus*.3,y:H/2-d(up)/z*f+ga()*brus*.3,s:20};});};
  const matris=(t)=>{const{fr,ho,up}=axlar(t),c=Math.cos(a),si=Math.sin(a),dx=ho.map((v,i)=>v*c+up[i]*si),dy=ho.map((v,i)=>-v*si+up[i]*c),dz=fr.map(v=>-v); /* världen: y upp -> z upp */ const V=(v)=>[v[0],-v[2],v[1]],A=V(dx),B=V(dy),C=V(dz);return[A[0],B[0],C[0],A[1],B[1],C[1],A[2],B[2],C[2]];};
  const euler=(M)=>{let al,be,g;const r=(v)=>Math.round(v*573)/10; if(M[8]>0){al=Math.atan2(-M[1],M[4]);be=Math.asin(Math.max(-1,Math.min(1,M[7])));g=Math.atan2(-M[6],M[8]);}else{al=Math.atan2(M[1],-M[4]);be=-Math.asin(M[7]);be+=be>=0?-Math.PI:Math.PI;g=Math.atan2(M[6],-M[8]);}return[r(al),r(be),r(g)];};
  const fore=[],efter=[],hF=[],hE=[];let gam=null,pa=0,n=0,forst=0,sk=null,sistC=-1; const seF=[],seE=[];
  let prev=null; for(let t=1;t<N;t++){
    if(!utanGyro&&t%Math.round(1000/hz)===0){ const M=matris(Math.max(0,t-8)); if(s===0){const e=euler(M); if(felGyro)e[0]=-e[0]*0.3+R()*3; G.orientering(t,...e);} else { if(prev){ const D=[0,1,2].map(i=>[0,1,2].map(j=>prev[i]*M[j]+prev[3+i]*M[3+j]+prev[6+i]*M[6+j])),w=[D[2][1],D[0][2],D[1][0]].map(v=>v/rad*hz); if(s===1)G.hastighet(t,w[2],w[0],w[1]);else G.hastighet(t,...w);} else G.hastighet(t,0,0,0); prev=M; } }
    if(t%33===0&&t>L+40){ const c=t-L; if(!(tapp&&t%6000>4500)){ const q=quad(c); G.kamera(t,q,[W/2,H/2],W*0.8,skarm,0); const p=plats(q,W/2,H/2); gam=Si.ut(p,t);} }
    if(t%16===0&&t>3000){ const v=G.nu(t),z=sant(t); n++; if(v){pa++;forst||=t;} const ut=v||gam; if(gam){fore.push(Math.hypot(gam[0]-z[0],gam[1]-z[1]));seF.push([t,gam[0]]);} if(ut){efter.push(Math.hypot(ut[0]-z[0],ut[1]-z[1]));seE.push([t,ut[0]]);} }
  }
  const lag=(S)=>{let b=0,bv=1e18;for(let d=-40;d<400;d+=5){let e=0;for(const[t,x]of S)if(t-d>0&&t-d<N)e+=(x-sant(t-d)[0])**2;if(e<bv){bv=e;b=d;}}return b;}, pc=(A,k)=>A.sort((x,y)=>x-y)[Math.floor(A.length*k)].toFixed(0);
  return {pa:pa/n,fore:lag(seF),efter:lag(seE),fel:+pc(efter,.5),fel95:+pc(efter,.95)};
}
let fails = 0; const ok = (v, t) => { console.log(`${v ? 'ok ' : 'FEL'} ${t}`); if (!v) fails++; };
for (const [n, o] of Object.entries({ 'vanlig mobil': {}, 'snabb kamera, stående': { L: 60, skarm: 0 }, 'sen kamera, åt andra hållet, smal vy': { L: 200, skarm: 270, kf: 0.65 }, 'bara vridningshastighet': { s: 1 }, 'vridningshastighet med axlarna i annan ordning': { s: 2, skarm: 0, L: 150, kf: 1.3 }, 'långsamt gyro': { hz: 30 }, 'brusig kamera': { brus: 8 }, 'TV:n utanför bilden i en och en halv sekund': { tapp: 1 } })) { const r = kor(o); ok(r.pa > 0.9 && r.efter <= 40 && r.fel < 15 && r.fel95 < 90, `${n}: släpet går från ${r.fore} till ${r.efter} ms, felet är ${r.fel} (95 % under ${r.fel95})`); }
for (const [n, o] of Object.entries({ 'inget gyro': { utanGyro: 1 }, 'trasigt gyro': { felGyro: 1 } })) { const r = kor(o); ok(r.pa < 0.02, `${n}: kameran sköter siktet själv, som förut`); }
process.exit(fails ? 1 : 0);
