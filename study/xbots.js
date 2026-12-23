// scripted "is the game broken?" strategies, playing the real engine
module.exports=(DL,name)=>{const [kind,arg]=name.split(':'),d=+(arg||0);const A=DL._;
const C=[[d,d],[1-d,d],[1-d,1-d],[d,1-d]];
const at=(s,p,c)=>s.dots.findIndex(q=>!q.dead&&q.owner===p&&q.x===c[0]&&q.y===c[1]);
const legal=(s,m)=>m&&DL.isLegal(s,m)?m:null;
const cover=s=>s.tris.filter(t=>!t.dead).reduce((a,t)=>a+A.shapeArea(s,t),0);
function freeSpot(s,r,near){for(let k=0;k<400;k++){const P=near&&k<200?{x:near[0]+(r()-.5)*.1,y:near[1]+(r()-.5)*.1}:{x:r(),y:r()};if(DL.canPlace(s,P))return P}
 for(let i=0;i<200;i++)for(let j=0;j<200;j++){const P={x:(i+.5)/200,y:(j+.5)/200};if(DL.canPlace(s,P))return P}
 for(let i=0;i<=400;i++)for(const P of [{x:i/400,y:0},{x:i/400,y:1},{x:0,y:i/400},{x:1,y:i/400}])if(DL.canPlace(s,P))return P;return null}
const base=DL.BOTS.tuned;const safe=(s,r)=>{try{return base.move(s,r)}catch(e){const P=freeSpot(s,r);if(!P)throw e;if(DL.isLegal(s,{...P,pair:null}))return{...P,pair:null};const n=s.dots.length,p=s.turn;s.dots.push({...P,owner:p,dead:false});s.adj.push(new Set());const l=DL.legalPairs(s,p,-1);s.dots.pop();s.adj.pop();return{...P,pair:[l[0].i,l[0].j]}}};
function fence(s,r,holdUntilAhead){const p=s.turn,n=s.dots.length,ix=C.map(c=>at(s,p,c));const have=(a,b)=>a>=0&&b>=0&&s.adj[a].has(b);
 // next missing corner, joined to the previous one
 for(let k=0;k<4;k++)if(ix[k]<0){const pr=ix[(k+3)%4],P={x:C[k][0],y:C[k][1]};const m=legal(s,{...P,pair:pr>=0?[pr,n]:null});if(m)return m;return null}
 for(let k=0;k<4;k++){const a=ix[k],b=ix[(k+1)%4];if(have(a,b))continue;const missing=[0,1,2,3].filter(q=>!have(ix[q],ix[(q+1)%4])).length;
  if(missing===1&&holdUntilAhead&&s.scores[p]<=s.scores[1-p])return null;const P=freeSpot(s,r);if(!P)return null;const m=legal(s,{...P,pair:[a,b]});if(m)return m}
 return null}
if(kind==='fence')return{move:(s,r)=>fence(s,r,false)||safe(s,r)};
if(kind==='leadfence')return{move:(s,r)=>fence(s,r,true)||safe(s,r)};
// sliver: only ever draws tiny triangles, one after another, risking nothing
if(kind==='sliver')return{move:(s,r)=>{const p=s.turn,n=s.dots.length;let best=null,bl=9;const mine=DL.dotsOf(s,p);
  for(let k=0;k<60;k++){const near=mine.length?s.dots[mine[(r()*mine.length)|0]]:null;const P=near?{x:near.x+(r()-.5)*.06,y:near.y+(r()-.5)*.06}:{x:r(),y:r()};if(!DL.canPlace(s,P))continue;
   if(!best)best={...P,pair:null,d:9};const pd=[];s.dots.push({...P,owner:p,dead:false});s.adj.push(new Set());for(const l of DL.legalPairs(s,p,k<6?-1:n)){const a=s.dots[l.i],b=s.dots[l.j],conn=s.adj[l.i].size&&s.adj[l.j].size;const v=Math.hypot(a.x-b.x,a.y-b.y)-(conn?.05:0);if(v<bl){bl=v;best={...P,pair:[l.i,l.j]}}}s.dots.pop();s.adj.pop()}
  return best||safe(s,r)}};
if(kind==='uct'){return DL.SEARCH.makeUCT('u',{leaf:'value',D:3,c:.3,widen:2.5,K:16,exact:'root',fast:{random:4,attack:10,defend:4}})}
throw name}
