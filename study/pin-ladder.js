// round robin on pin boards incl. perfect play; also regret (points thrown away per game against exact values)
const DL=require('./load')(),P=DL.PINS;const seed=+process.argv[2],cap=+process.argv[3]*1000,n=10;const r=DL.mulberry32(seed*31+7);
const eng=b=>(s,B,sv,p)=>{const m=DL.BOTS[b].move(s,r);return m};
const L={random:eng('random'),pip:eng('greedy'),juno:eng('instinct'),marlow:eng('tuned'),vesper:(s,B,sv,p)=>P.toMove(B,s,sv.shallow(p,3,r)),oracle:(s,B,sv,p)=>P.toMove(B,s,sv.perfect(p,r))};
if(!DL.BOTS.instinct)delete L.juno;
const N=Object.keys(L),W={},reg={};for(const a of N){W[a]={};for(const b of N)W[a][b]=[0,0,0];reg[a]=[0,0,0]}
const T=Date.now();let g=0;outer:for(;;)for(let i=0;i<N.length;i++)for(let j=0;j<N.length;j++){if(i===j)continue;if(Date.now()-T>cap)break outer;
 const pins=P.scatter(n,r),B=P.board(pins),sv=P.solver(B,{bits:18}),s=DL.newGame({pins,target:999}),pl=[N[i],N[j]];g++;
 while(s.winner===null){const t=s.turn,p=P.fromState(B,s),v=sv.value(p),was=s.scores[t],m=L[pl[t]](s,B,sv,p);DL.apply(s,m);const pt=s.scores[t]-was;const after=s.winner!==null?0:sv.value(P.fromState(B,s));const lost=v-(pt-after);if(lost<0)throw'solver beaten';const x=reg[pl[t]];x[0]+=lost;x[1]++;if(lost>0)x[2]++}
 const k=s.winner==='draw'?1:s.winner===0?0:2;W[N[i]][N[j]][k]++}
console.log(JSON.stringify({g,W,reg}));
