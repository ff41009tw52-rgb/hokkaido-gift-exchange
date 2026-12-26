const assert=require('node:assert/strict');
const {draw,allowedGraph,valid}=require('./matching.js');
function brute(graph,i=0,seen=new Set()){if(i===graph.length)return true;for(const j of graph[i]){if(seen.has(j))continue;seen.add(j);if(brute(graph,i+1,seen))return true;seen.delete(j);}return false;}
assert.deepEqual(draw(['A','B'],[]),[1,0]);
assert.equal(draw(['A','B'],[['A','B']]),null);
assert.equal(draw(['A','B','C'],[['A','B'],['A','C']]),null);
assert.equal(draw(['A','B','C','D'],[['A','C'],['A','D'],['B','C'],['B','D'],['C','B'],['C','D']]),null);
for(let n=2;n<=8;n++){
  let names=Array.from({length:n},(_,i)=>'P'+i);
  for(let k=0;k<150;k++){
    let rules=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i!==j&&Math.random()<.42)rules.push([names[i],names[j]]);
    let expected=brute(allowedGraph(names,rules)), result=draw(names,rules);assert.equal(!!result,expected);if(result)assert.ok(valid(names,rules,result));
  }
}
const stats=new Map();for(let i=0;i<1000;i++){const r=draw(['A','B','C'],[]).join();stats.set(r,(stats.get(r)||0)+1);}assert.equal(stats.size,2);
for(const size of [18,19,30,120]){const names=Array.from({length:size},(_,i)=>'P'+i);const rules=names.map((x,i)=>[x,names[(i+1)%size]]);console.time('size '+size);const r=draw(names,rules);console.timeEnd('size '+size);assert.ok(valid(names,rules,r));}
console.log('All checks passed, 1050 randomized constrained cases plus boundary and large cases',stats);
