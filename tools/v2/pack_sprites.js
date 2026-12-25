async(items)=>{const r=window.__jeu.renderer,g=window.__jeu.game;const geo=await import('/js/geo.js'),cl=await import('/js/climat.js'),rl=await import('/js/data/relief.js');
const WW=geo.WORLD_W,WH=geo.WORLD_H,G=0.1,NX=Math.ceil(WW/G),NY=Math.ceil(WH/G);
const land=new Uint8Array(NX*NY);r.ctx.save();r.ctx.setTransform(1,0,0,1,0,0);
for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)land[j*NX+i]=r.ctx.isPointInPath(r.landPath,(i+.5)*G,(j+.5)*G,'evenodd')?1:0;r.ctx.restore();
const blk=new Uint8Array(NX*NY),blkR=new Uint8Array(NX*NY);let TGT=blk;const disc=(x,y,rad)=>{for(let j=Math.max(0,((y-rad)/G)|0);j<=Math.min(NY-1,((y+rad)/G)|0);j++)for(let i=Math.max(0,((x-rad)/G)|0);i<=Math.min(NX-1,((x+rad)/G)|0);i++){if(Math.hypot((i+.5)*G-x,(j+.5)*G-y)<=rad)TGT[j*NX+i]=1}};
const line=(pts,rad)=>{for(let k=1;k<pts.length;k++){const [a,b]=[pts[k-1],pts[k]],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(G*1.5)));for(let t=0;t<=n;t++)disc(a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n,rad)}};
for(const s of g.sites){if(s.kind==='mer')continue;disc(s.x,s.y,(s.tier||3)<=1?0.9:(s.tier===2?0.6:0.4))}
TGT=blkR;for(const rd of g.roads){if(rd.kind!=='land')continue;const a=g.sites[rd.a],b=g.sites[rd.b];const pts=rd.path?rd.path.map(([la,lo])=>geo.project(la,lo)):[[a.x,a.y],[b.x,b.y]];line(pts,0.16)}
TGT=blk;for(const rv of rl.RIVERS)line(rv.pts.map(([la,lo])=>geo.project(la,lo)),0.12);
// régions par case grossière
const C=0.2,cx=Math.ceil(WW/C),cy=Math.ceil(WH/C),regCells={};
for(let j=0;j<cy;j++)for(let i=0;i<cx;i++){const x=(i+.5)*C,y=(j+.5)*C;if(!land[((y/G)|0)*NX+((x/G)|0)])continue;const [la,lo]=geo.unproject(x,y);const rg=cl.regionAt(la,lo)||'?';(regCells[rg]=regCells[rg]||[]).push([x,y])}
const all=Object.values(regCells).flat();
const water=[];for(let j=0;j<cy;j++)for(let i=0;i<cx;i++){const x=(i+.5)*C,y=(j+.5)*C;if(!land[((y/G)|0)*NX+((x/G)|0)])water.push([x,y])}
let seed=987654321;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const BW={DEV:2.3,'scène':1.8,peuple:1.8,saison:1.3,'décor':1.0,mer:2.0};
const order=['DEV','scène','peuple','saison','décor','mer'];
const sorted=[...items].sort((a,b)=>order.indexOf(a.cat)-order.indexOf(b.cat));
const tryF=(f)=>{const occ=new Uint8Array(NX*NY),rows=[],un=[];
 let STRICT=true;const free=(x0,y0,x1,y1,sea)=>{let n=0,ok=0;for(let j=Math.max(0,(y0/G)|0);j<=Math.min(NY-1,(y1/G)|0);j++)for(let i=Math.max(0,(x0/G)|0);i<=Math.min(NX-1,(x1/G)|0);i++){const k=j*NX+i;n++;if(occ[k])return false;if(sea){if(land[k])return false;ok++}else{if(blk[k]||(STRICT&&blkR[k]))return false;if(land[k])ok++}}return n>0&&ok>=n*(sea?1:0.78)};
 const mark=(x0,y0,x1,y1)=>{for(let j=Math.max(0,(y0/G)|0);j<=Math.min(NY-1,(y1/G)|0);j++)for(let i=Math.max(0,(x0/G)|0);i<=Math.min(NX-1,(x1/G)|0);i++)occ[j*NX+i]=1};
 for(const it of sorted){const sea=it.cat==='mer';let pool=[];
  if(sea)pool=water;else{const gen=it.reg.some(x=>x.startsWith('(toutes'));if(gen||!it.reg.length)pool=all;else for(const rg of it.reg)if(regCells[rg])pool=pool.concat(regCells[rg])}
  let done=false;const N=pool.length;
  if(N)for(const sc of [1,0.75,0.55,0.4,0.3]){const w=BW[it.cat]*f*sc,h=w*it.ar*0.8;for(let t=0;t<(sc===1?500:700)&&!done;t++){STRICT=t<(sc===1?250:350);const q=pool[(rnd()*N)|0],x=q[0]+(rnd()-.5)*C,y=q[1]+(rnd()-.5)*C;const x0=x-w/2,x1=x+w/2,y0=y-h,y1=y+0.12;if(free(x0,y0,x1,y1,sea)){mark(x0-0.03,y0-0.03,x1+0.03,y1+0.03);rows.push([it.id,it.f,+x.toFixed(2),+y.toFixed(2),+w.toFixed(2),it.cat,it.mois||0,it.nv||1,sc,0,STRICT?0:1]);done=true}}if(done)break}
  if(!done&&!sea&&it.reg.length&&!it.reg.some(x=>x.startsWith('(toutes'))&&pool.length){let sx=0,sy=0;for(const q of pool){sx+=q[0];sy+=q[1]}sx/=pool.length;sy/=pool.length;const p2=all.filter(q=>Math.hypot(q[0]-sx,q[1]-sy)<(it.cat==="DEV"?6:9));
   for(const sc of [1,0.75,0.55,0.4,0.3]){const w=BW[it.cat]*f*sc,h=w*it.ar*0.8;for(let t=0;t<500&&!done&&p2.length;t++){STRICT=t<250;const q=p2[(rnd()*p2.length)|0],x=q[0]+(rnd()-.5)*C,y=q[1]+(rnd()-.5)*C;const x0=x-w/2,x1=x+w/2,y0=y-h,y1=y+0.12;if(free(x0,y0,x1,y1,false)){mark(x0-0.03,y0-0.03,x1+0.03,y1+0.03);rows.push([it.id,it.f,+x.toFixed(2),+y.toFixed(2),+w.toFixed(2),it.cat,it.mois||0,it.nv||1,sc,1]);done=true}}if(done)break}}
  if(!done)un.push(it.id)}
 return {rows,un}};
const res={};let best=null;for(const f of [1]){const o=tryF(f);res[f]={placed:o.rows.length,unplaced:o.un.length};best={f,o};if(o.un.length<items.length*0.01)break}
return {f:best.f,tests:res,rows:best.o.rows,unplaced:best.o.un,landCells:land.reduce((a,b)=>a+b,0)*G*G,free:Array.from(land).reduce((a,b,i)=>a+(b&&!blk[i]?1:0),0)*G*G}}
