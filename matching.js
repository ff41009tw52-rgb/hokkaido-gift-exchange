(function(root){
'use strict';
function randomInt(n) {
  if(!Number.isSafeInteger(n)||n<1) throw new Error('invalid range');
  if (n===1) return 0;
  const bits=2**53, limit=Math.floor(bits/n)*n;let x;
  do {const a=new Uint32Array(2);crypto.getRandomValues(a);x=(a[0]&0x1fffff)*2**32+a[1];}while(x>=limit);
  return x%n;
}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function allowedGraph(names,rules) {
  const prohibited = new Map(names.map(n=>[n,new Set([n])]));
  for(const [a,b] of rules){if(prohibited.has(a)) prohibited.get(a).add(b);}
  return names.map(a=>names.flatMap((b,j)=>prohibited.get(a).has(b)?[]:[j]));
}
function match(graph,randomize=true){
  const n=graph.length, order=Array.from({length:n},(_,i)=>i);if(randomize)shuffle(order);
  const owner=Array(n).fill(-1), chosen=Array(n).fill(-1);
  const adjacency=graph.map(a=>randomize?shuffle([...a]):[...a]);
  function augment(i,seen){
    for(const j of adjacency[i]){
      if(seen[j])continue;seen[j]=true;
      if(owner[j]===-1||augment(owner[j],seen)){owner[j]=i;chosen[i]=j;return true;}
    }return false;
  }
  for(const i of order)if(!augment(i,Array(n).fill(false)))return null;
  return chosen;
}
// With at most 18 people, sample uniformly from every legal full assignment.
// 18! fits in JavaScript's safe integer range.
function exactSample(graph) {
  const n=graph.length,full=(1<<n)-1, memo=new Float64Array(1<<n);memo.fill(-1);memo[full]=1;
  const order=Array.from({length:n},(_,i)=>i).sort((a,b)=>graph[a].length-graph[b].length);
  const masks=order.map(i=>graph[i].reduce((m,j)=>m|1<<j,0));
  function count(k,mask){
    if(memo[mask]!==-1)return memo[mask];
    let total=0,options=masks[k]&~mask;
    while(options){const bit=options&-options;options^=bit;total+=count(k+1,mask|bit);}
    return memo[mask]=total;
  }
  if(!count(0,0))return null;
  let mask=0;const output=Array(n);
  for(let k=0;k<n;k++){
    let r=randomInt(count(k,mask)),options=masks[k]&~mask;
    while(options){const bit=options&-options;options^=bit;const c=count(k+1,mask|bit);if(r<c){output[order[k]]=31-Math.clz32(bit);mask|=bit;break;}r-=c;}
  }
  return output;
}
function draw(names,rules){
  if(names.length<2||new Set(names).size!==names.length)return null;
  const graph=allowedGraph(names,rules);
  if(!match(graph,false))return null;
  if(names.length<=18)return exactSample(graph);
  // Rejection sample shuffled permutations when practical; use randomized
  // maximum matching for heavily constrained, larger groups.
  const n=names.length,sets=graph.map(a=>new Set(a));
  for(let k=0;k<1000;k++){const p=shuffle(Array.from({length:n},(_,i)=>i));if(p.every((j,i)=>sets[i].has(j)))return p;}
  return match(graph,true);
}
function valid(names,rules,result){
  if(!Array.isArray(result)||result.length!==names.length||new Set(result).size!==names.length)return false;
  const graph=allowedGraph(names,rules);
  return result.every((v,i)=>Number.isInteger(v)&&graph[i].includes(v));
}
root.GiftMatch={allowedGraph,match,draw,valid};
if(typeof module!=='undefined')module.exports=root.GiftMatch;
})(globalThis);
