// Only voluntary check-ins affect the coach. No automated form assessment.
const guidance={
 '106':'Keep your whole foot planted as you stand. Let your heels stay heavy.',
 '89':'Lower both weights at the same pace. Steady all the way down.',
 '130':'Keep your chest facing the bench as your elbow travels back.',
 '280':'Finish the bridge with your glutes. Keep your back from arching.',
 '255':'Shorten the reach if your low back starts lifting off the floor.',
 '265':'Keep the weights close as they pass your knees.',
 '545':'Stay tall as the weights rise. Keep your ribs over your hips.',
 '459':'Let the bench support your chest through the entire row.',
 '53':'Find your balance before you change sides.',
 '228':'Keep your hips level. That cup of coffee still needs to make it home.'
};
const portrait=`<svg class="minister" viewBox="0 0 52 56" aria-hidden="true">
  <rect x="1" y="1" width="50" height="54" rx="12" fill="#091920" stroke="#715835" stroke-width="1"/>
  <g stroke="#ffc47d" stroke-width="1.1">
    <path d="M9 42 18 37 20 32 16 27 13 16 17 9 26 6 36 9 40 14 38 21 41 26 37 27 35 34 29 39 29 42 40 44 44 51M15 21 21 16 31 12 39 15 26 11 17 9M18 23 22 30 34 27 37 27M20 32 29 39M23 30 26 36 28 30 30 36 33 30 32 36M11 42 16 50M20 37 27 45 30 42"/>
    <path fill="#091015" d="M21 17 32 17 38 16 37 21 31 24 24 23ZM14 18 21 19"/>
    <path d="m25 21 8-2M32 31l3-1" stroke="#fffae9"/>
    <path d="M28 45v7m-3-4h6" stroke-width="2"/>
  </g></svg>`;
const dayNumber=(d=new Date())=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
const checkIns=new Map();
const stopped=()=>state.pauseDay===dayNumber();
function coachView(){
  const i=current(), e=byID.get(i.id),last=i.done.at(-1);
  const status=checkIns.get(last), halt=stopped(), ended=state.endedDay===dayNumber();
  let speech=cue[e.id]||'Check the demo and your equipment. Choose a target you can control.';
  if(last){
    const record=state.log.findLast(r=>r.time===last&&r.id===e.id);
    speech='How did that set feel?';
    if(status==='solid'){
      speech=finished(i)?'That’s the last set here. Take your time before moving on.':
        guidance[e.id]||'Keep that same control on the next set. Take the rest you need.';
      if(record?.unit===i.unit&&record.actual<i.target&&!finished(i))
        speech='You logged '+record.actual+' '+units(record)+'. Keep that control. You can edit the target to fit today.';
    }
    if(status==='form')speech='Rest first. If you try another set, use less weight or fewer reps. Stop if you can’t keep control.';
  }
  if(halt)speech='Stop the exercise. Don’t push through pain. If it persists or you’re unsure what caused it, talk to a qualified health professional before resuming.';
  $('#coach').innerHTML=`<div class="advice">${portrait}<div><strong>Charles <span>· Minister of Physical Training</span></strong>
    <div aria-live="polite">${esc(speech)}</div></div></div>
    ${halt?`<div class="paused" role="alert">${ended?'Session ended for today. Your log is saved.':'Workout paused. Your log is saved.'}
      <div class="spread">${ended?'':'<button data-do="halt">End session</button>'}<button data-do="mistake">Selected by mistake</button></div></div>`:
      last?`<div class="feel" role="group" aria-label="How did that set feel?">
        <button data-do="feel" data-val="solid" aria-pressed="${status==='solid'}">In control</button>
        <button data-do="feel" data-val="form" aria-pressed="${status==='form'}">Form slipped</button>
        <button data-do="feel" data-val="pain">Pain</button></div>
        ${i.rest&&!finished(i)?'<div id="clockPlan"></div>':''}`:''}`;
  if(!halt)$('#coach').insertAdjacentHTML('beforeend',coachTools());
  for(const s of ['#logset','#details .under','#details .controls','nav [data-do=reels]'])$(s).hidden=halt;
  if(halt)$('#clip').innerHTML='';
}
function setFeedback(v){
  if(v==='pain'){
    state.pauseDay=dayNumber();state.pausedWorkout=state.day;save();
  }else checkIns.set(current().done.at(-1),v);
  coachView();tick();
}
function undoStop(){
  delete state.pauseDay;delete state.endedDay;delete state.pausedWorkout;save();render();
}
function stopToday(){
  state.endedDay=dayNumber();save();render();
}
if(state.endedDay!=null&&state.endedDay<dayNumber()){
  state[state.pausedWorkout].forEach(i=>i.done=[]);
  state.selected[state.pausedWorkout]=0;
  delete state.endedDay;delete state.pauseDay;delete state.pausedWorkout;
  save();
}

function habitCard(){
  const h=state.habit;
  const end=h&&dayNumber()>=h.start+7;
  return `<button class="habitCard" data-do="habit">
    <span><strong>${h?esc(h.text):'Choose one habit for the week'}</strong>
    <small>${h?(end?'Review your week':'This week')+' · '+h.days.length+' of '+h.target+' days':'Food, preparation or training · Set your own goal'}</small></span>${icon('right')}</button>`;
}
function habitForm(){
  const h=state.habit;
  dialog('One habit for seven days',`<form id="goalForm">
    <p>Choose something you can check off once a day. Give it a time or a place.</p>
    <label>What will you do?<input name="habit" required autocomplete="off" maxlength="80" placeholder="Pack a snack before I leave for work" value="${esc(h?.text||'')}"></label>
    <label>How many days out of seven?<select name="days">${[1,2,3,4,5,6,7].map(k=>`<option value="${k}" ${k===(h?.target||3)?'selected':''}>${k} day${k===1?'':'s'}</option>`).join('')}</select></label>
    <small>${h?'Starting a new week replaces the current habit and its checkmarks. ':''}Saved only in this browser.</small>
    <button class="primary" type="submit">${h?'Start a new week':'Start my week'}</button></form>`);
}
function setHabit(form){
  const text=form.elements.habit.value.trim();
  if(!text){form.elements.habit.focus();return;}
  state.habit={text,target:Number(form.elements.days.value),start:dayNumber(),days:[]};
  save();displayQueue();showHabit();
}
function showHabit(){
  const h=state.habit;
  if(!h)return habitForm();
  const today=dayNumber(), elapsed=today-h.start, closed=elapsed>=7;
  const dateText=(n,options)=>new Date(86400000*n).toLocaleDateString(undefined,{...options,timeZone:'UTC'});
  const pretty=n=>dateText(n,{month:'short',day:'numeric'});
  const achieved=h.days.length>=h.target;
  dialog(closed?'Review your week':'My week',`<div class="week">
    <p class="metadata">${pretty(h.start)} – ${pretty(h.start+6)} · ${h.days.length} of ${h.target} days</p>
    <h3>${esc(h.text)}</h3>
    <div class="days">${Array.from({length:7},(_,n)=>{
      const d=h.start+n, hit=h.days.includes(d);
      return `<div aria-label="${pretty(d)} ${hit?'done':'unchecked'}" class="${hit?'hit':''} ${d===today?'today':''}">${dateText(d,{weekday:'short'})}<b>${hit?'✓':dateText(d,{day:'numeric'})}</b></div>`;
    }).join('')}</div>
    <p>${achieved?'You reached your goal. What helped you make it happen?':closed?'You decide what to keep or change next week.':'One check per day. Missed yesterday? Today still counts.'}</p>
    ${closed||elapsed<0?'':`<button class="primary" data-do="habitToday">${h.days.includes(today)?'Undo today’s check':'Mark today done'}</button>`}
    ${closed&&!achieved?reviewHabit():''}
    <button class="newWeek" data-do="changeHabit">${closed?'Plan another week':'Change goal and restart'}</button>
  </div>`);
}
function toggleHabit(){
  const d=dayNumber(),h=state.habit;
  if(d>=h.start&&d<h.start+7){
    h.days=h.days.includes(d)?h.days.filter(n=>n!==d):[...h.days,d];
    save();displayQueue();
  }
  showHabit();
}
