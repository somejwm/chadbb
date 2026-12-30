const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {resolve}=path,here=__dirname,assets=resolve(here,'assets');
process.chdir(resolve(here,'..'));
const read=name=>fs.readFileSync(resolve(here,name),'utf8');
const save=(name,data)=>{fs.mkdirSync(path.dirname(name),{recursive:true});fs.writeFileSync(name,data)};
const asset=name=>fs.readFileSync(resolve(assets,'icon-'+name));
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const dataURL=(file,type)=>'data:'+type+';base64,'+fs.readFileSync(file).toString('base64');
const exercises=JSON.parse(read('assets/catalog.json'));
assert.equal(exercises.length,711);assert.equal(new Set(exercises.map(e=>e.id)).size,711);
const font = name => dataURL(resolve(assets, name+'-normal.woff2'), 'font/woff2');
const film = name => dataURL(resolve(here,'../Reels',name), 'video/mp4');
const chunks = {
  restReel: film('ChadBB-A-Day-of-Rest-v01.mp4'),
  curlsReel: film('Wireframe-02-Preacher-Curls-Narrated-v04.mp4'),
  licenses: ['anton','dm-sans'].map(n=>read(resolve(assets,n+'-license.txt'))).join('\n\n'),
  fonts: [
    ['Anton',400,'anton-latin-400'],['DM',400,'dm-sans-latin-400'],['DM',700,'dm-sans-latin-700']
  ].map(([family,w,name])=>'@font-face{font-family:'+family+';font-weight:'+w+';src:url('+font(name)+') format("woff2");font-display:swap}').join('\n'),
  face: dataURL(resolve(assets,'face.png'), 'image/png'),
  chad: dataURL(resolve(assets,'chad.jpg'), 'image/jpeg'),
  css: read('workout.css')+'\n'+read('layout.css'),
  catalog: JSON.stringify(exercises).replaceAll('<','\\u003c'),
  app: read('workout.js').replace('/* CARDS MODULE */',()=>read('cards.js')).replace('/* COACH MODULE */',()=>['coach.js','motion.js','review.js'].map(read).join('\n'))
};
const result = read('shell.html.in').replace(/@@(\w+)@@/g, (_,key) => {
  assert(Object.hasOwn(chunks,key)); return chunks[key];
});

const app=result;
save('out/ChadBB-reeWeb.html',app);
save('Android/app/src/main/assets/index.html',app);
const icons=[192,512].map(n=>({src:'icon-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:'any maskable'}));
for(const n of [180,192,512])save('out/reeWeb/icon-'+n+'.png',asset(n+'.png'));
save('Android/app/src/main/res/drawable-nodpi/chad.png',asset('512.png'));
const manifest={name:'ChadBB · reeWeb',short_name:'ChadBB',id:'./',start_url:'./index.html',scope:'./',display:'standalone',theme_color:'#101110',background_color:'#101110',icons};
save('out/reeWeb/manifest.webmanifest',JSON.stringify(manifest,null,2));
const web=app.replace('</head>','<link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./icon-192.png"><link rel="apple-touch-icon" href="./icon-180.png"><meta name="apple-mobile-web-app-title" content="ChadBB"><meta name="mobile-web-app-capable" content="yes"></head>')
 .replace('</body>',"<script>if(isSecureContext&&location.protocol!=='file:'&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>flash('Offline copy unavailable. Keep this page open.'));</script></body>");
save('out/reeWeb/index.html',web);
const names=['index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
const digest=hash(names.map(n=>hash(fs.readFileSync('out/reeWeb/'+n))).join()).slice(0,16);
save('out/reeWeb/sw.js',"const files="+JSON.stringify(names)+",version='"+digest+"';\n"+read('sw.js'));

console.log('ChadBB ·',exercises.length,'exercises · SHA-256',hash(app));
