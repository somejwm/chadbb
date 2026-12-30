// Only the selected log entries are displayed. No automatic progression or symptom tracking.
function recentSets(){
  const item=current(),days=new Map(),today=dayNumber();
  for(let k=state.log.length-1;k>=0;k--){
    const r=state.log[k], day=dayNumber(new Date(r.time));
    if(r.id!==item.id||r.unit!==item.unit||!!r.side!==!!item.side||day>=today||!Number.isFinite(day))continue;
    if(!days.has(day)&&days.size>=2)continue;
    if(!days.has(day))days.set(day,[]);
    days.get(day).unshift(r);
  }
  return Array.from(days,([day,sets])=>({day,sets}));
}
function coachTools(){
  if(stopped())return '';
  const recent=recentSets();
  return `<div class="coachingTools"><button data-do="motion">Shirt or shoulders? ${icon('play')}</button><button data-do="prepare">Check setup</button>${
    recent.length?'<button data-do="compare">Previous sets</button>':''}</div>`;
}
function showPrevious(){
  if(stopped())return;
  const e=byID.get(current().id);
  dialog('Previous sets',`<div class="prep"><span class="metadata">${esc(e.name)}</span>
   ${recentSets().map(({sets})=>`<h3>${new Date(sets[0].time).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}</h3>
   <div class="previous">${sets.map(r=>`<span>${esc(logSummary(r))}</span>`).join('')}</div>`).join('')}
   <p>I checked up to two earlier days with this exercise and counting method. I can see your log. Only you know how the sets felt.</p>
   <p>Today’s plan · ${esc(target(current()))}</p><div class="spread"><button data-do="close">Keep plan</button><button class="primary" data-do="edit">Review target</button></div></div>`);
}
function prepare(){
  if(stopped())return;
  const e=byID.get(current().id);
  dialog('Check your setup',`<div class="prep">
    <div class="eyebrow">Workout ${state.day}</div>
    <h3>${esc(e.name)}</h3><p class="gearList">${esc(gear(e))}</p>
    <p>Do you have each item and enough clear space for the full movement? Check the equipment instructions. If you need a spotter, get one in person.</p>
    <p class="metadata">Charles can’t see you, spot a lift or clear you for exercise. You can change the movement or stop here.</p>
    <div class="spread"><button data-do="close">Back to workout</button><button class="primary" data-do="floor">Find a no-gear swap</button></div>
    </div>`);
}
function reflection(choice){
  const h=state.habit;
  if(!h||dayNumber()<h.start+7||h.days.length>=h.target)return;
  const replies={
    time:'Time got tight. Where in your day would this fit more easily?',
    size:'That felt like a lot. What’s one smaller version you’d want to try?',
    fit:'The goal didn’t fit. What would matter more to you this week?'
  };
  for(const b of panel.querySelectorAll('[data-do="reflect"]'))b.setAttribute('aria-pressed',String(b.dataset.val===choice));
  $('#reflection').textContent=replies[choice];
}
function reviewHabit(){
  return `<div class="review">
    <h3>What got in the way?</h3>
    <div class="reasons"><button data-do="reflect" data-val="time">My schedule</button><button data-do="reflect" data-val="size">Too much</button><button data-do="reflect" data-val="fit">Wrong goal</button></div>
    <p id="reflection" aria-live="polite">You can skip this. Your answer stays here until you close the review.</p>
    <button data-do="close">Leave it for now</button></div>`;
}
