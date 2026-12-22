// node arena.js file A B games msA msB seed [rulesJSON]  -> JSON summary. Seats alternate every game.
const [,,file,A,B,G,msA,msB,seed,rj]=process.argv;const DL=require('./load')(file);
const S=DL.SEARCH;const mk=n=>({greedy:()=>DL.BOTS.greedy,pip:()=>DL.BOTS.greedy,marlow:()=>DL.BOTS.tuned,juno:()=>DL.BOTS.instinct,random:()=>DL.BOTS.random,
 vesper:()=>S.makeMCA('V',{}),oracle:()=>S.makeUCT('O',{leaf:'value',D:3,c:.3,widen:2.5,K:16,exact:'root',fast:{random:4,attack:10,defend:4}})}[n]||(()=>require('./xbots')(DL,n)))();
const bots=[mk(A),mk(B)],ms=[+msA,+msB];let w=[0,0],d=0,first=0,dec=0,plies=0,marg=0,err=0,sp=[0,0];const rules=Object.assign({target:20,maxTurns:400},rj?JSON.parse(rj):{});
const T0=Date.now(),CAP=(+process.env.CAP||50)*1000;let done=0;for(let g=0;g<+G&&Date.now()-T0<CAP;g++){done++;const s=DL.newGame(rules),r=DL.mulberry32(+seed*1000+g);const seat=g%2; // bot0 plays seat `seat`
 try{while(s.winner===null){const b=s.turn===seat?0:1;const m=bots[b].move(s,r,ms[b]);DL.apply(s,m)}}catch(e){err++;if(process.env.V)console.error(e.message,s.turnNo,s.scores);continue}
 plies+=s.turnNo;if(s.winner==='draw')d++;else{dec++;w[s.winner===seat?0:1]++;if(s.winner===0)first++;marg+=Math.abs(s.scores[0]-s.scores[1])}sp[0]+=s.scores[0];sp[1]+=s.scores[1]}
console.log(JSON.stringify({A,B,ms,games:done,w,d,err,first,dec,avgPlies:+(plies/done).toFixed(1),margin:+(marg/dec).toFixed(1)}));
