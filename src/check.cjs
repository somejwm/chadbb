const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const source=fs.readFileSync(path.join(__dirname,'motion.js'),'utf8');
const {cols,out}=Function(source+';return charlesCycle()')();
assert(out.length===180);
for(const f of out){
 for(const i of [0,cols-1])assert.deepEqual(f.fixed[i],f.cloth[i]);
 assert(f.cloth.flat().every(Number.isFinite));
 f.cloth.forEach((pt,k)=>assert(pt[2]+f.contact[k]+1.10001>=f.fixed[k][2]));
}
assert(out[75].fixed[9][1]-out[75].cloth[9][1]>4);
assert.equal(out[114].p.lift,out[132].p.lift);
assert(Math.abs(out[114].cloth[9][1]-out[132].cloth[9][1])>.2);
assert(out.some(f=>f.contact.some(x=>x>.1)));
const folder=process.env.CHARLES_TEST_OUTPUT;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio','--disable-gpu']});
 try{
 for(const [width,height] of [[1366,850],[390,844],[320,640]]){
  const pg=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];pg.on('pageerror',e=>errors.push(e.message));
  pg.setDefaultTimeout(3300);
  await pg.route('https://**',r=>r.abort());
  const url=pathToFileURL(path.resolve(__dirname,'../out/ChadBB-reeWeb.html')).href;
  await pg.goto(url);
  const click=async(name)=>pg.locator(((await pg.locator('dialog[open]').count())?'dialog ':'')+'[data-do="'+name+'"]:visible').first().click();
  const shot=async name=>{if(folder)await pg.screenshot({path:path.join(folder,name+width+'.png')})};
  const fits=()=>pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1);
  const store=()=>pg.evaluate(()=>JSON.parse(localStorage.getItem('ugly.chadbb.workout.1')));
  assert.equal(await pg.evaluate(()=>JSON.parse(document.querySelector('#catalog').textContent).length),711);
  await shot('home');
  await click('motion');await pg.locator('#rig').waitFor();await shot('charles');assert(await fits());
  assert.equal(await pg.locator('#run').innerText(),'Play');
  await pg.locator('#phase').press('End');await pg.locator('#phase').press('Home');
  await pg.locator('#phase').evaluate(e=>{e.value=74;e.dispatchEvent(new Event('input'))});
  let draped=await pg.evaluate(()=>document.querySelector('#rig').toDataURL());
  await pg.locator('#fixed').click();assert.notEqual(draped,await pg.evaluate(()=>document.querySelector('#rig').toDataURL()));
  await pg.locator('#cloth').click();assert.equal(draped,await pg.evaluate(()=>document.querySelector('#rig').toDataURL()));
  await pg.locator('#rotate').click();await shot('turn');await pg.locator('#slow').click();
  await pg.locator('#run').click();await pg.waitForFunction(()=>document.querySelector('#phase').value>74);await pg.locator('#run').click();
  await click('episode');await pg.locator('#short').waitFor();assert(await fits());await click('close');
  assert.equal(await store(),null);
  await click('prepare');await click('floor');
  assert.equal(await pg.locator('#equipment').inputValue(),'Bodyweight');
  assert(await pg.locator('#only').isChecked());
  const matches=await pg.locator('#results .row small').allInnerTexts();assert(matches.length&&matches.every(t=>t.endsWith('Bodyweight')&&!t.includes('+')));
  await click('clear');assert.equal(await pg.locator('#count').innerText(),'710 exercises');
  await pg.locator('#equipment').selectOption('Dumbbell');await pg.locator('#only').check();
  assert((await pg.locator('#results .row small').allInnerTexts()).every(v=>!v.includes('+')));await click('close');
  await pg.locator('#logset .primary').click();let original=await store();assert.equal(original.log.length,1);
  await click('motion');await pg.waitForFunction(()=>document.querySelector('#reelClock').innerText.includes('Rest'));await click('close');assert.deepEqual(await store(),original);
  await pg.locator('[data-val="pain"]').click();assert.equal(await pg.locator('[data-do="motion"]:visible').count(),0);
  await pg.reload();assert(await pg.locator('.paused').isVisible());await click('mistake');await click('undo');
  assert.equal((await store()).log.length,0);
  await pg.evaluate(()=>{
    const key='ugly.chadbb.workout.1',s=JSON.parse(localStorage.getItem(key)),now=Date.now(),d=new Date();
    s.habit={text:'Prepare snack',target:5,start:Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)-9,days:[]};
    s.log=[4,3,2,1].map(n=>({time:now-n*86400000,id:'106',side:false,unit:n===3?'seconds':'reps',day:'A',set:1,actual:n,weight:8,weightUnit:'lb'}));
    localStorage.setItem(key,JSON.stringify(s))});
  await pg.reload();original=await store();await click('compare');assert.equal(await pg.locator('.previous').count(),2);
  assert.deepEqual(await pg.locator('.previous span').allInnerTexts(),['1 rep · 8 lb','2 reps · 8 lb']);await click('edit');await click('close');
  await click('habit');await click('reflect');assert.match(await pg.locator('#reflection').innerText(),/Time/);assert(await fits());await shot('habit');
  await click('changeHabit');assert.equal(await pg.locator('[name="habit"]').inputValue(),'Prepare snack');await click('close');assert.deepEqual(await store(),original);
  assert.deepEqual(errors,[]);console.log('PASS',width,'motion, shirt comparison, rest, swaps, pause, history, habits, no script errors');
  await pg.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,500),e.stack?.split('\n').slice(-2));process.exitCode=1});
