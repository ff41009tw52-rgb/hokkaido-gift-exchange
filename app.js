'use strict';
const $=id=>document.getElementById(id);
const STORAGE='hokkaido-gift-exchange-v1';
const PRESET=['陳冠瑋','謝欣妤','樊佳佳','林重叡','張舒婷','張舒涵','李薇儒','邱昭憲','王雲姍','盧玠彤'];
let state={names:[],rules:[],result:null,viewed:[]}, busy=false;
try{const saved=JSON.parse(localStorage.getItem(STORAGE)||'null');if(saved&&Array.isArray(saved.names)&&saved.names.every(x=>typeof x==='string')&&new Set(saved.names).size===saved.names.length&&Array.isArray(saved.rules)){state.names=saved.names;state.rules=saved.rules.filter(r=>Array.isArray(r)&&r.length===2&&state.names.includes(r[0])&&state.names.includes(r[1])&&r[0]!==r[1]);state.result=GiftMatch.valid(state.names,state.rules,saved.result)?saved.result:null;state.viewed=state.result&&Array.isArray(saved.viewed)?saved.viewed.filter(n=>state.names.includes(n)):[];}}catch(e){}
$('names').value=state.names.join('\n');
function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(state));}catch(e){}}
function parseNames(){return $('names').value.split(/[\n,，、;；]+/u).map(s=>s.trim()).filter(Boolean);}
function same(a,b){return a.length===b.length&&a.every((v,i)=>v===b[i]);}
function dirty(){return !same(parseNames(),state.names);}
function clearResult(){state.result=null;state.viewed=[];}
function status(message='',ok=false){$('status').textContent=message;$('status').classList.toggle('ok',ok);}
function make(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function syncPresets(){
  const current=parseNames(),draft=new Set(current);
  for(const button of $('presetGrid').children){
    const selected=draft.has(button.dataset.name);button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));button.disabled=busy;
  }
  $('addAllPreset').disabled=busy||PRESET.every(n=>draft.has(n));
}
function setDraft(names){
  $('names').value=names.join('\n');$('namesHint').classList.remove('error');updateButtons();
}
for(const name of PRESET){
  const btn=make('button','preset',name);btn.type='button';btn.dataset.name=name;
  btn.onclick=()=>{const names=parseNames();setDraft(names.includes(name)?names.filter(x=>x!==name):[...names,name]);};
  $('presetGrid').append(btn);
}
$('addAllPreset').onclick=()=>setDraft([...new Set([...parseNames(),...PRESET])]);
function updateButtons(){
  const d=dirty();
  syncPresets();
  $('applyNames').disabled=busy||!d;
  $('draw').disabled=busy||state.names.length<2||d;
  $('addRule').disabled=busy||state.names.length<2||d||!$('giver').value||!$('receiver').value||$('giver').value===$('receiver').value||state.rules.some(r=>r[0]===$('giver').value&&r[1]===$('receiver').value);
  $('giver').disabled=busy||state.names.length<2||d;
  $('receiver').disabled=busy||state.names.length<2||d;
  $('names').disabled=busy;
  $('reset').disabled=busy;
  if(d){$('namesHint').textContent='名單有變更，請先更新名單。';$('namesHint').classList.remove('error');}
  else if(!$('namesHint').classList.contains('error')){$('namesHint').textContent=state.names.length>=2?'已更新參加者名單。':'至少需要 2 位參加者。';}
}
function selectOptions(id,exclude){
  const s=$(id),previous=s.value;s.replaceChildren();
  s.append(make('option','','請選擇'));s.firstChild.value='';
  for(const n of state.names){if(n===exclude)continue;const o=make('option','',n);o.value=n;s.append(o);}
  if([...s.options].some(o=>o.value===previous))s.value=previous;
}
function render(){
  const names=state.names, rules=state.rules;
  $('participantCount').textContent=names.length+' 人';
  $('ruleCount').textContent=rules.length+' 組';
  $('summaryCount').textContent=names.length;$('summaryRules').textContent=rules.length;
  $('nameChips').replaceChildren(...names.map(n=>make('span','chip',n)));
  selectOptions('giver');selectOptions('receiver',$('giver').value);
  $('rules').replaceChildren();
  if(!rules.length)$('rules').append(make('div','empty-rules','尚未設定額外限制。每個人已自動避開自己的禮物。'));
  rules.forEach(([a,b],i)=>{
    const row=make('div','rule-row'),desc=make('div','rule-description'),btn=make('button','remove','×');btn.type='button';btn.setAttribute('aria-label','移除 '+a+' 不能抽到 '+b+' 的限制');btn.disabled=busy;
    desc.append(make('strong','',a),make('em','','不能抽到'),make('strong','',b));row.append(desc,btn);$('rules').append(row);
    btn.onclick=()=>{if(state.result&&!confirm('更改限制會清除目前抽籤結果，確定嗎？'))return;state.rules.splice(i,1);clearResult();persist();status();render();};
  });
  const ready=state.names.length>=2;
  $('readyTitle').textContent=state.result?'抽籤完成！':ready?'準備好交換驚喜了嗎？':'準備好交換驚喜了嗎？';
  $('readyText').textContent=state.result?'下方點選自己的名字，就能查看抽到的禮物。':ready?'確認名單與限制後，即可開始抽籤。':'先完成參加者名單，就可以開始抽籤。';
  $('draw').textContent=state.result?'重新抽籤':'開始隨機抽籤';
  $('results').hidden=!state.result;
  $('viewCount').textContent=state.viewed.length+' / '+names.length;
  $('resultGrid').replaceChildren();
  if(state.result)names.forEach((n,i)=>{
    const viewed=state.viewed.includes(n), btn=make('button','person-card'+(viewed?' viewed':''));
    btn.type='button';btn.append(make('strong','',n),make('span','',viewed?'已查看 · 再次查看':'點我揭曉'));btn.onclick=()=>reveal(i);$('resultGrid').append(btn);
  });
  updateButtons();
}
$('names').addEventListener('input',()=>{$('namesHint').classList.remove('error');updateButtons();});
$('applyNames').onclick=()=>{
  const names=parseNames();
  if(new Set(names).size!==names.length){$('namesHint').textContent='有重複名字，請使用不同的名稱。';$('namesHint').classList.add('error');return;}
  if(names.length>120){$('namesHint').textContent='最多支援 120 位參加者。';$('namesHint').classList.add('error');return;}
  if(state.result&&!confirm('更新名單會清除目前結果，確定嗎？'))return;
  const prev=state.rules.length;state.names=names;state.rules=state.rules.filter(([a,b])=>names.includes(a)&&names.includes(b));clearResult();$('names').value=names.join('\n');$('namesHint').classList.remove('error');
  persist();render();status(prev!==state.rules.length?'已移除不在新名單中的限制。':'',true);
};
$('giver').addEventListener('change',()=>{selectOptions('receiver',$('giver').value);updateButtons();});
$('receiver').addEventListener('change',updateButtons);
$('addRule').onclick=()=>{
  const a=$('giver').value,b=$('receiver').value;
  if(!a||!b||a===b||state.rules.some(r=>r[0]===a&&r[1]===b))return;
  if(state.result&&!confirm('新增限制會清除目前抽籤結果，確定嗎？'))return;
  state.rules.push([a,b]);clearResult();persist();status();render();$('receiver').value='';updateButtons();
};
$('draw').onclick=()=>{
  if(busy||dirty()||state.names.length<2)return;
  if(state.result&&!confirm('重新抽籤會取代目前所有配對，確定嗎？'))return;
  status();busy=true;updateButtons();document.querySelector('.draw-panel').classList.add('shuffling');$('draw').textContent='正在抽籤…';
  setTimeout(()=>{
    let result;try{result=GiftMatch.draw(state.names,state.rules);}catch(e){console.error(e);result=null;}
    busy=false;document.querySelector('.draw-panel').classList.remove('shuffling');
    if(!result){status('目前限制無法讓所有人都抽到不同的禮物。請移除或調整部分限制，再試一次。');render();return;}
    if(!GiftMatch.valid(state.names,state.rules,result)){status('抽籤驗證未通過，請重試。');render();return;}
    state.result=result;state.viewed=[];persist();render();status('抽籤成功！所有配對皆符合限制。',true);celebrate();$('results').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'});
  },500);
};
function showDialog(){if(!$('dialog').open)$('dialog').showModal();}
function reveal(i){
  if(!state.result)return;
  const name=state.names[i],recipient=state.names[state.result[i]];
  if(!state.viewed.includes(name)){state.viewed.push(name);persist();}
  const area=make('div','reveal');area.append(make('h2','',name+' 的抽籤結果'),make('p','','你抽到的禮物來自'),make('strong','recipient',recipient),make('p','','請記住結果後關閉，讓下一位參加者查看。'));$('dialogBody').replaceChildren(area);showDialog();render();
}
$('showAll').onclick=()=>{
  if(!state.result||!confirm('即將顯示所有人的配對。請確認其他參加者沒有看到畫面。'))return;
  const list=make('div','all-list');state.names.forEach((name,i)=>{const row=make('div','all-pair');row.append(make('span','',name),make('span','pair-divider','抽到'),make('span','',state.names[state.result[i]]));list.append(row);});
  $('dialogBody').replaceChildren(make('h2','organizer-title','全部抽籤結果'),list);showDialog();
};
$('dialogDone').onclick=$('closeDialog').onclick=()=>$('dialog').close();
$('dialog').addEventListener('close',()=>$('dialogBody').replaceChildren());
$('reset').onclick=()=>{if(!confirm('確定清除所有參加者、限制與抽籤結果？'))return;state={names:[],rules:[],result:null,viewed:[]};$('names').value='';$('namesHint').classList.remove('error');persist();status();render();};
function celebrate(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const c=$('celebration');c.replaceChildren();for(let i=0;i<45;i++){const x=make('i','confetti');x.style.left=Math.random()*100+'vw';x.style.background=['#aa3044','#edc479','#478267','#fff4d9'][i%4];x.style.setProperty('--dx',(Math.random()*100-50)+'px');x.style.setProperty('--rot',Math.random()*720-360+'deg');x.style.animationDelay=Math.random()*.3+'s';c.append(x);}setTimeout(()=>c.replaceChildren(),1900);}
render();
