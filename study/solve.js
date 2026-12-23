// node solve.js pins seed seconds : exact value of random boards, plus how good each opening pin/reply is
const DL=require('./load')(),P=DL.PINS;const [,,n,seed,sec]=process.argv.map(Number);const r=DL.mulberry32(seed*7919+n);
const t0=Date.now();const vals=[];let nodes=0,worst=0;
while(Date.now()-t0<sec*1000){const pins=P.scatter(n,r),sv=P.solver(P.board(pins),{bits:20});const t=Date.now();vals.push(sv.value(P.start()));nodes+=sv.nodes;worst=Math.max(worst,Date.now()-t)}
const h={};vals.forEach(v=>h[v]=(h[v]||0)+1);console.log(JSON.stringify({n,boards:vals.length,firstWins:vals.filter(v=>v>0).length,draws:vals.filter(v=>v===0).length,secondWins:vals.filter(v=>v<0).length,hist:h,avgNodes:nodes/vals.length|0,worstMs:worst}));
