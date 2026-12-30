'use strict';
const $ = s => document.querySelector(s);
const catalog = JSON.parse($('#catalog').textContent);
const byID = new Map(catalog.map(e=>[e.id,e]));
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const two = n => String(n).padStart(2,'0');
const icons = {
  film:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 9v6l5-3z" fill="currentColor"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
  book:'<path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 19q0-2 2-2h13M8 8h7m-7 4h5"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  right:'<path d="m9 5 7 7-7 7"/>',
  next:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
  swap:'<path d="M4 8h16l-4-4M20 16H4l4 4"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  x:'<path d="m6 6 12 12m0-12L6 18"/>',
  back:'<path d="M21 12H4m7 7-7-7 7-7"/>',
  edit:'<path d="m4 16 13-13 4 4-13 13-5 1ZM14 6l4 4"/>',
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  pause:'<path stroke-width="3.5" d="M8 5v14m8-14v14"/>',
  play:'<path fill="currentColor" d="M7 4v16l13-8z"/>',
  expand:'<path d="M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6"/>',
  clock:'<circle cx="12" cy="13" r="8.5"/><path d="M12 8v5l3 2M10 1h4"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>'
};
const icon = key => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[key]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const panel = $('#panel');
const cue = {
 '106':'Hold the weight at your chest. Sit down between your feet, then stand tall.',
 '89':'Keep your feet planted as you lower the weights, then press them back up.',
 '130':'Pull your elbow toward your hip. Keep your shoulders level. Then give the other side a turn.',
 '280':'Squeeze your glutes at the top. Stop when your shoulders, hips and knees line up.',
 '255':'Reach with the opposite arm and leg. Keep your low back against the floor.',
 '265':'Push your hips back and keep the weights close to your legs. Stand tall at the top.',
 '545':'Keep your ribs down as you press. If you’re leaning back, go lighter.',
 '459':'Keep your chest on the bench. Pull your elbows back, then lower the weights slowly.',
 '53':'Step back and lower under control. Push through your front foot to stand.',
 '228':'Reach long with the opposite arm and leg. Imagine a full coffee cup on your back.'
};
const makeItem = (id,reps=8) => ({id,sets:2,target:reps,unit:'reps',side:byID.get(id).isUnilateral,done:[]});
function initial(){
  return {day:'A',selected:{A:0,B:0},weightUnit:'lb',weights:{},log:[],
    A:[makeItem('106',10),makeItem('89'),makeItem('130'),makeItem('280',12),makeItem('255')],
    B:[makeItem('265',10),makeItem('545'),makeItem('459'),makeItem('53'),makeItem('228')]};
}
const key = 'ugly.chadbb.workout.1';
let state, volatile=false, noticeHandle, clockStart=0, beforePanel;
try{
  state = JSON.parse(localStorage.getItem(key)) || initial();
  for(const day of ['A','B']){
    if(!state[day][state.selected[day]] || state[day].some(i=>!byID.has(i.id))) throw Error();
  }
} catch {state=initial();volatile=true;}
function flash(message){
  clearTimeout(noticeHandle);
  $('#notice').textContent=message;
  noticeHandle=setTimeout(()=>$('#notice').textContent='',2800);
}
function save(){
  try{localStorage.setItem(key,JSON.stringify(state));}
  catch {volatile=true;}
  if(volatile)flash('Storage unavailable. Export the log before closing.');
}
const plan=()=>state[state.day];
const index=()=>state.selected[state.day];
const current=()=>plan()[index()];
const finished=i=>i.done.length>=i.sets;
const complete=()=>plan().every(finished);
const units=i=>i.unit+(i.side?' / side':'');
const target=i=>`${i.sets} × ${i.target} ${units(i)}`;
const gear=e=>e.equipment.map(x=>e.implementsNeeded===2 && /^(Dumbbell|Kettlebell)$/.test(x)?'2 '+x.toLowerCase()+'s':x).join(' + ');
const clipLabel=e=>esc(e.primaryMuscles.join(', '))+' <em>·</em> '+esc(gear(e));
const logSummary=l=>`${l.actual} ${l.actual===1?units(l).replace(/^(rep|second)s\b/,'$1'):units(l)}${l.weight!==''?' · '+l.weight+' '+l.weightUnit:''}`;
/* COACH MODULE */
/* CARDS MODULE */
function displayQueue(){
  const items=plan(), total=items.reduce((n,i)=>n+i.sets,0), done=items.reduce((n,i)=>n+i.done.length,0);
  document.querySelectorAll('[data-do=day]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.val===state.day));
  $('#progress').innerHTML=`<div class="spread"><strong>${items.length} exercise${items.length>1?'s':''}</strong><span>${done} / ${total} sets</span></div>
    <progress max="${total}" value="${done}" aria-label="Completed sets"></progress>`;
  $('#queue').innerHTML=items.map((i,n)=>{
    const e=byID.get(i.id);
    return `<button class="row ${finished(i)?'done':''}" data-do="pick" data-val="${n}" aria-pressed="${n===index()}">
      <span class="number">${finished(i)?icon('check'):two(n+1)}</span>
      <span class="thumb">${poster(e)}</span>
      <span class="desc"><strong>${esc(e.name)}</strong><small>${target(i)}${i.done.length?' · '+i.done.length+' done':''}</small></span>
      ${icon('right')}</button>`;
  }).join('')+`<button class="add" data-do="browse">${icon('plus')} Add exercise</button>`+habitCard();
}
function displayDetails(){
  const i=current(),e=byID.get(i.id), full=finished(i);
  const action=complete()?'Finish workout':full?'Next exercise':'Log set '+(i.done.length+1)+' of '+i.sets;
  const load=state.weights[e.id]?.[state.weightUnit]??'';
  $('#details').innerHTML=`<div class="spread line">
      <div class="eyebrow">Exercise ${two(index()+1)} / ${two(plan().length)}</div>
      <div class="controls">
        <button data-do="swap">${icon('swap')} Swap</button>
        <button data-do="edit">${icon('edit')} Edit</button>
      </div></div>
    <h2>${esc(e.name)}</h2>
    <div class="metadata">${clipLabel(e)}</div>
    <div id="coach"></div>
    <form id="logset">
    ${full?'':`<label>${units(i)}<input name="actual" type="number" inputmode="numeric" required min="1" max="9999" value="${i.target}"></label>
      <div class="weight"><span><label for="load">Weight</label><button type="button" data-do="unit" aria-label="Switch between pounds and kilograms" title="Switch between pounds and kilograms">${state.weightUnit}</button></span>
      <input id="load" aria-label="Weight in ${state.weightUnit}, optional" type="number" inputmode="decimal" min="0" max="9999" step="any" name="weight" value="${load}" placeholder="—"></div>`}
      <button class="primary" type="submit">${icon(full?'next':'check')} ${action}</button>
    </form>
    <div class="spread under">
     ${i.done.length?`<span class="rest">${icon('clock')} <span id="rest"></span></span><button class="watch" data-do="reels">${icon('play')} Charles</button><button data-do="undo">Undo last set</button>`:`<span>Target · ${target(i)}</span><span>${e.implementsNeeded===2?'Weight per hand':'Weight optional'}</span>`}
    </div>`;
  coachView();
  tick();
}
function tick(){
  if(!$('#rest'))return;
  let n=Math.max(0,Math.floor((Date.now()-clockStart)/1000));
  $('#rest').textContent=clockStart && n<3600?`Rest  ${two(Math.floor(n/60))}:${two(n%60)}`:`${current().done.length} ${current().done.length===1?'set':'sets'} logged`;
  if($('#reelClock'))$('#reelClock').textContent=$('#rest').textContent;
  if($('#clockPlan'))$('#clockPlan').textContent=n>=current().rest?'Rest target reached · Take more time if needed.':('Planned rest · '+(current().rest-n)+'s left');
}
setInterval(tick,1000);
function render(scroll=false){
  clockStart=current().done.at(-1)||0;
  displayQueue();
  if(stopped())$('#clip').innerHTML='';
  else showClip($('#clip'),byID.get(current().id));
  displayDetails();
  if(scroll&&matchMedia('(max-width: 800px)').matches) $('#active').scrollIntoView({block:'start'});
}
function pick(n){
  state.selected[state.day]=n;
  clockStart=0;save();render(true);
}
function logSet(form){
  const i=current();
  if(stopped())return;
  if(complete()){
    plan().forEach(x=>x.done=[]);
    const old=state.day;
    state.selected[old]=0;
    state.day=old==='A'?'B':'A';
    clockStart=0;save();render();
    flash('Workout '+old+' saved. Workout '+state.day+' is up next.');
    window.scrollTo(0,0);
    return;
  }
  if(finished(i)){
    const after=plan().findIndex((x,n)=>n>index()&&!finished(x));
    pick(after<0?plan().findIndex(x=>!finished(x)):after);return;
  }
  const actual=Number(form.elements.actual.value), weight=form.elements.weight.value;
  const record={time:Date.now(),id:i.id,day:state.day,set:i.done.length+1,actual,
    unit:i.unit,side:i.side,weight:weight===''?'':Number(weight),weightUnit:state.weightUnit};
  state.log.push(record);
  i.done.push(record.time);
  state.weights[i.id]??={};
  state.weights[i.id][state.weightUnit]=record.weight;
  clockStart=record.time;
  save();displayQueue();displayDetails();
}

function dialog(title,content,back=false){
  stopMotion();
  if(!panel.open){
    beforePanel=$('#clip video')&&!$('#clip video').paused;
    $('#clip video')?.pause();
  }
  panel.innerHTML=`<div class="spread panel-top">
    ${back?`<button data-do="back" aria-label="Back to results">${icon('back')}</button>`:''}
    <h2 id="panel-title">${title}</h2>
    <button data-do="close" aria-label="Close">${icon('x')}</button></div>${content}`;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
}
panel.onclose=()=>{
  stopMotion();
  panel.querySelector('#short')?.pause();
  panel.innerHTML='';
  if(beforePanel)$('#clip video')?.play().catch(()=>{});
};
const reels=[
  {title:'A Day of Rest',duration:'0:22',src:'#restReel',sound:'Captions + effects'},
  {title:'Preacher Curls',duration:'0:31',src:'#curlsReel',sound:'Narrated + captions'}
];
let reelMuted=true;
function watchReel(n){
  if(stopped())return;
  const reel=reels[n];
  const previous=panel.querySelector('#short');
  if(previous){reelMuted=previous.muted;previous.pause();}
  dialog('Charles · Wireframe',`
    <div class="cinema">
      <button class="demoLink" data-do="motion" data-val="${n}">Shirt or shoulders? <span>Try the wireframe ${icon('right')}</span></button>
      <video id="short" playsinline controls aria-label="${reel.title} with Charles and Joe"></video>
      <div class="episodes" role="group" aria-label="Choose a reel">
        ${reels.map((r,k)=>`<button data-do="episode" data-val="${k}" aria-pressed="${n===k}">
          <strong>${r.title}</strong><small>${r.duration} · ${r.sound}</small></button>`).join('')}
      </div>
      <div class="spread return">
        ${current().done.length?'<span class="rest">'+icon('clock')+'<span id="reelClock"></span></span>':'<span>ChadBB</span>'}
        <button class="primary" data-do="close">Back to workout ${icon('next')}</button>
      </div>
    </div>`);
  const video=$('#short');
  video.muted=reelMuted;
  video.onvolumechange=()=>{reelMuted=video.muted;};
  video.src=$(reel.src).textContent;
  video.play().catch(()=>{}); // Native controls remain available when autoplay is blocked.
  tick();
}
const tidy=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const searchText=new Map(catalog.map(e=>[e.id,tidy([e.name,...e.aliases,...e.movementPattern,...e.primaryMuscles,...e.equipment].join(' '))]));
const choices = field => [...new Set(catalog.flatMap(e=>e[field]))].sort().map(s=>`<option>${esc(s)}</option>`).join('');
let filter, focusId;
function browse(replace,returning=false,floor=false){
  if(!returning){
    filter={q:'',muscle:'',equipment:floor?'Bodyweight':'',level:'',like:replace,only:floor,limit:24,top:0,replace};
  }
  const e=byID.get(current().id);
  dialog(replace?'Swap exercise':'Exercise library',`<div class="search">${icon('search')}<input id="q" type="search" placeholder="Search ${catalog.length} exercises" aria-label="Search exercises"></div>
    <div class="filters">
      <select id="muscle" aria-label="Primary muscle"><option value="">All muscles</option>${choices('primaryMuscles')}</select>
      <select id="equipment" aria-label="Equipment"><option value="">All equipment</option>${choices('equipment')}</select>
      <select id="level" aria-label="Difficulty"><option value="">All levels</option>${choices('difficulty')}</select>
    </div>
    ${replace?`<label class="similar"><input type="checkbox" id="like"> Similar to ${esc(e.name)} · same pattern and a shared primary muscle</label>`:''}
    <label class="similar" id="onlyRow"><input type="checkbox" id="only"> Only this equipment type</label>
    <div class="spread result-bar"><span id="count" aria-live="polite"></span><button data-do="clear">Clear filters</button></div>
    <div id="results"></div>`);
  ['q','muscle','equipment','level'].forEach(id=>{
    const el=$('#'+id);
    el.value=filter[id];
    el.oninput=()=>{filter[id]=el.value;if(id==='equipment'&&!el.value)filter.only=false;filter.limit=24;results();};
  });
  $('#only').onchange=()=>{filter.only=$('#only').checked;filter.limit=24;results();};
  if(replace){
    $('#like').checked=filter.like;
    $('#like').onchange=()=>{filter.like=$('#like').checked;filter.limit=24;results();};
  }
  results();
  if(returning){
    $('#results').scrollTop=filter.top;
    $('#results [data-val="'+focusId+'"]')?.focus({preventScroll:true});
  } else if(matchMedia('(min-width: 801px)').matches) $('#q').focus();
}
function results(){
  const f=filter, source=byID.get(current().id);
  $('#onlyRow').hidden=!f.equipment;
  $('#only').checked=f.only;
  const words=tidy(f.q).split(' ');
  const found=catalog.filter(e=>
    (!f.replace||e.id!==source.id)&&
    (!f.like||(source.primaryMuscles.some(m=>e.primaryMuscles.includes(m))&&source.movementPattern.some(p=>e.movementPattern.includes(p))))&&
    (!f.muscle||e.primaryMuscles.includes(f.muscle))&&(!f.level||e.difficulty===f.level)&&
    (!f.equipment||(e.equipment.includes(f.equipment)&&(!f.only||e.equipment.every(x=>x===f.equipment))))&&words.every(w=>searchText.get(e.id).includes(w))
  );
  const query=tidy(f.q);
  function rank(e){
    const title=tidy(e.name);
    return (query && title===query?100:query&&title.startsWith(query)?50:query&&title.includes(query)?20:0)
        +(f.like?(e.difficulty===source.difficulty?4:0)+(e.equipment.length===1?2:0):0);
  }
  if(query||f.like)found.sort((a,b)=>rank(b)-rank(a));
  $('#count').textContent=found.length+' exercise'+(found.length===1?'':'s');
  const container=$('#results');
  container.innerHTML=found.slice(0,f.limit).map(e=>`<button class="row" data-do="preview" data-val="${e.id}">
    <span class="thumb">${poster(e)}</span><span class="desc"><strong>${esc(e.name)}</strong><small>${clipLabel(e)}</small></span>
    <span class="level">${e.difficulty}</span>${icon('right')}</button>`).join('')+
    (found.length>f.limit?'<button class="add" data-do="more">Load more</button>':'')+
    (found.length?'':'<p class="empty">No matches. Try a different name or clear the filters.</p>');
  container.scrollTop=0;
}
function editor(mode,id=current().id){
  const e=byID.get(id), same=mode==='edit', swap=mode==='swap', orig=current();
  const i=same?orig:makeItem(id);
  if(swap){i.sets=orig.sets;i.target=orig.target;i.unit=orig.unit;}
  if(!same && !swap && e.movementPattern.some(p=>['Stretch','Cardio','Carry'].includes(p))){
    i.target=30;i.unit='sec';
  }
  const label=same?'Edit exercise':swap?'Swap exercise':'Add to workout '+state.day;
  dialog(same?'Edit exercise':'Exercise preview',`
    ${same?'':'<div id="peek"></div>'}
    <h3>${esc(e.name)}</h3><p class="metadata">${clipLabel(e)} <em>·</em> ${esc(e.difficulty)}</p>
    ${!same&&e.secondaryMuscles.length?`<small>Also works ${esc(e.secondaryMuscles.join(', '))}</small>`:''}
    <form id="editor" data-mode="${mode}" data-id="${id}">
      <div class="params">
        <label>Sets<input type="number" name="sets" min="${Math.max(i.done.length,1)}" max="99" required value="${i.sets}"></label>
        <label>Target<input type="number" name="target" min="1" max="9999" required value="${i.target}"></label>
        <label>Unit<select name="unit"><option value="reps">Reps</option><option value="sec">Seconds</option></select></label>
      </div>
      <label class="similar"><input type="checkbox" name="side" ${i.side?'checked':''}> Count each side separately</label>
      <label class="planRest">Planned rest in seconds
        <input type="number" name="rest" inputmode="numeric" min="0" max="1800" placeholder="Optional" value="${same?i.rest||'':''}">
      </label>
      <small>Leave blank for a stopwatch. Take more time if you need it.</small>
      ${swap?`<p>Replaces ${esc(byID.get(orig.id).name)}. Review the new target before swapping.</p>`:''}
      ${orig.done.length&&(swap||same)?'<p>Sets already logged stay in the logbook.</p>':''}
      <div class="form-buttons">
        ${same&&plan().length>1?'<button type="button" data-do="remove">Remove</button>':''}
        <button class="primary" type="submit">${same?'Save changes':label} ${icon('check')}</button>
      </div>
    </form>`,!same);
  $('#editor').elements.unit.value=i.unit;
  if(!same)showClip($('#peek'),e);
}
function update(form){
  const {mode,id}=form.dataset;
  const f=form.elements;
  const item={id,sets:Number(f.sets.value),target:Number(f.target.value),unit:f.unit.value,
              side:f.side.checked,rest:Number(f.rest.value)||0,done:mode==='edit'?current().done:[]};
  if(mode==='add')plan().push(item);
  else plan()[index()]=item;
  panel.close();pick(mode==='add'?plan().length-1:index());
}
function historyPanel(){
  const lines=[...state.log].reverse();
  dialog('Logbook',`<div class="spread result-bar">
    <div>${lines.length} set${lines.length===1?'':'s'} · ${volatile?'This tab only':'This browser only'}</div>
    ${lines.length?`<button data-do="export">${icon('download')} Export CSV</button>`:''}</div>
    ${habitCard()}<div class="history">${lines.map(l=>`<div class="log">
      <div><strong>${esc(byID.get(l.id).name)}</strong><small>${new Date(l.time).toLocaleString([], {month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})} · Workout ${l.day} · Set ${l.set}</small></div>
      <strong>${logSummary(l)}</strong></div>`).join('')||'<div class="empty">No sets yet. Log a set in either workout to see it here.</div>'}</div>`);
}
function exportLog(){
  const rows=[['Time (UTC)','Workout','MoveKit ID','Exercise','Set','Amount','Unit','Per side','Weight','Weight unit','Per hand'],
    ...state.log.map(l=>[new Date(l.time).toISOString(),l.day,l.id,byID.get(l.id).name,l.set,l.actual,l.unit,
      l.side?'Yes':'No',l.weight,l.weight===''?'':l.weightUnit,l.weight===''?'':byID.get(l.id).implementsNeeded===2?'Yes':'No'])];
  const csv=rows.map(row=>row.map(s=>'"'+String(s).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
  saveCSV(csv);
}
document.addEventListener('submit',ev=>{
  ev.preventDefault();
  if(ev.target.id==='editor')update(ev.target);
  if(ev.target.id==='logset')logSet(ev.target);
  if(ev.target.id==='goalForm')setHabit(ev.target);
});
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-do]');
  if(!b)return;
  const v=b.dataset.val;
  switch(b.dataset.do){
    case 'motion':motionView(Number(v)||0);break;
    case 'compare':showPrevious();break;
    case 'prepare':prepare();break;
    case 'floor':if(!stopped())browse(true,false,true);break;
    case 'reflect':reflection(v);break;
    case 'feel':setFeedback(v);break;
    case 'halt':stopToday();break;
    case 'mistake':undoStop();break;
    case 'habit':showHabit();break;
    case 'changeHabit':habitForm();break;
    case 'habitToday':toggleHabit();break;
    case 'day':state.day=v;clockStart=0;save();render();break;
    case 'pick':pick(Number(v));break;
    case 'unit':{
      const form=$('#logset').elements;
      state.weightUnit=state.weightUnit==='lb'?'kg':'lb';
      b.textContent=state.weightUnit;
      form.weight.setAttribute('aria-label','Weight in '+state.weightUnit+', optional');
      if(form.weight.value) {
        const factor=state.weightUnit==='kg'?0.45359237:1/0.45359237;
        form.weight.value=Math.round(Number(form.weight.value)*factor*100)/100;
      } else form.weight.value=state.weights[current().id]?.[state.weightUnit]??'';
      save();break;
    }
    case 'undo':{
      const time=current().done.pop();
      const pos=state.log.findLastIndex(r=>r.time===time&&r.id===current().id&&r.day===state.day);
      if(pos!==-1)state.log.splice(pos,1);
      clockStart=current().done.at(-1)||0;save();displayQueue();displayDetails();break;
    }
    case 'edit':editor('edit');break;
    case 'reels':watchReel(/curl/.test(byID.get(current().id).slug)?1:0);break;
    case 'episode':watchReel(Number(v));break;
    case 'swap':browse(true);break;
    case 'browse':browse(false);break;
    case 'more':{
      const top=$('#results').scrollTop;
      filter.limit+=24;results();$('#results').scrollTop=top;break;
    }
    case 'clear':{
      const replace=filter.replace;
      browse(replace);
      if(replace){filter.like=false;$('#like').checked=false;results();}
      break;
    }
    case 'preview':filter.top=$('#results').scrollTop;focusId=v;editor(filter.replace?'swap':'add',v);break;
    case 'back':browse(filter.replace,true);break;
    case 'remove':
      plan().splice(index(),1);panel.close();pick(Math.min(index(),plan().length-1));break;
    case 'history':historyPanel();break;
    case 'export':exportLog();break;
    case 'close':panel.close();break;
  }
});
render();
if(volatile)flash('Storage unavailable. Export the log before closing.');
