// Original two-position illustrations, drawn from independent limb and trunk landmarks.
// Every starter has a separate pose pair. The wider catalog shows its actual metadata.
const poses={
  // head, neck, hip, knee, heel, elbow, hand, optional far knee/heel, far elbow/hand
  '106':[[86,17,86,33,86,83,86,124,86,166,104,59,101,35],[79,58,71,74,49,115,94,124,86,166,93,104,85,76]],
  '89':[[31,102,52,102,110,102,150,105,152,164,57,130,57,80],[31,102,52,102,110,102,150,105,152,164,53,62,54,23]],
  '130':[[133,54,115,62,60,73,56,118,42,165,116,98,119,137,76,114,37,114,125,84,138,107],[133,54,115,62,60,73,56,118,42,165,82,56,81,92,76,114,37,114,125,84,138,107]],
  '280':[[22,151,42,151,94,151,137,111,159,164,67,155,91,160],[22,151,42,148,90,124,137,104,153,164,69,155,94,160]],
  '255':[[52,154,74,153,128,153,128,102,172,102,74,114,74,76],[52,154,74,153,128,153,166,144,205,130,41,137,5,135,128,102,172,102,74,114,74,76]],
  '265':[[90,20,88,37,83,86,94,125,90,165,95,72,99,109],[127,79,110,87,53,93,93,121,90,165,109,118,104,151]],
  '545':[[99,59,99,76,99,111,88,137,82,166,61,81,62,47,111,137,117,166,137,81,136,47],[99,59,99,76,99,111,88,137,82,166,83,47,81,14,111,137,117,166,115,47,117,14]],
  '459':[[135,34,121,49,81,101,50,135,28,165,123,88,123,124],[135,34,121,49,81,101,50,135,28,165,75,53,78,91]],
  '53':[[94,17,94,32,94,82,101,125,101,165,77,59,90,82,88,125,88,165],[94,52,94,68,94,115,135,118,137,165,76,91,92,111,75,156,33,156]],
  '228':[[146,73,125,75,71,75,71,119,30,119,125,100,125,127],[146,73,125,75,71,75,31,75,-6,75,163,74,200,75,71,119,30,119,125,100,125,127]]
};
function poseSVG(id,phase){
  const p=poses[id][phase],point=i=>p[i*2]+','+p[i*2+1], cyan='#65e5fa', lime='#d5f935';
  const line=(v,color,size)=>'<polyline points="'+v+'" fill="none" stroke="'+color+'" stroke-width="'+size+'" stroke-linejoin="round" stroke-linecap="round"/>';
  const limb=(a,color,size)=>line(a.map(point).join(' '),color,size);
  const spot=(i,r,c)=>'<circle cx="'+p[2*i]+'" cy="'+p[2*i+1]+'" r="'+r+'" fill="'+c+'"/>';
  const weight=i=>spot(i,10,'#0e1717')+spot(i,8,lime)+spot(i,3,'#354324');
  const bench={'89':'25,162 25,114 121,114 121,162','130':'33,166 33,123 116,123 116,166','459':'70,165 89,113 133,56'};
  const seat=bench[id]?line(bench[id],'#697c7a',9):'';
  const foot=i=>line(point(i)+' '+(p[2*i]+12)+','+p[2*i+1],cyan,7);
  const total=id==='228'?133:170;
  const shift=['89','280'].includes(id)?'translate(9,0)':id==='228'?'translate(4,20)':'';
  return '<svg viewBox="-16 0 237 185" aria-hidden="true"><g transform="'+shift+'">'+
    line('-6,'+total+' 208,'+total,'#496668',2)+seat+
    (p.length>14?limb([2,7,8],'#458491',10)+(id==='53'?foot(8):''):'')+
    (p.length>18?limb([1,9,10],'#458491',9):'')+
    limb([2,3,4],cyan,11)+limb([1,2],'#e1eee7',17)+limb([0,1],'#e1eee7',8)+
    (id==='545'?limb([1,9,10],cyan,9):'')+limb([1,5,6],cyan,9)+
    (!['255','228'].includes(id)?foot(4):'')+spot(0,11,'#fafff4')+
    [1,2,3,5].map(i=>spot(i,3,'#204248')).join('')+
    (['106','89','130','265','545','459'].includes(id)?weight(6):'')+(id==='545'?weight(10):'')+
    '</g></svg>';
}
function poster(e){
  return poses[e.id]?poseSVG(e.id,1):'<span class="symbol">'+esc(e.primaryMuscles[0]?.slice(0,2).toUpperCase()||'BB')+'</span>';
}
function showClip(holder,e){
  const pair=poses[e.id];
  if(pair){
    holder.innerHTML='<div class="poses" aria-label="Two illustrated positions for '+esc(e.name)+'">'+
      ['01  ·  Start','02  ·  Move'].map((label,i)=>'<figure><figcaption>'+label+'</figcaption>'+poseSVG(e.id,i)+'</figure>').join('')+'</div>';
  }else{
    holder.innerHTML='<div class="moveCard"><div class="eyebrow">Exercise profile</div><strong>'+esc(e.movementPattern.join(' / '))+'</strong><div>'+esc(e.primaryMuscles.join(' · '))+'</div><small>'+esc(e.difficulty)+' · '+esc(gear(e))+'</small></div>';
  }
}
function saveCSV(csv){
  if(window.ChadAndroid?.saveCSV){window.ChadAndroid.saveCSV(csv);return;}
  if(window.webkit?.messageHandlers?.workoutExport){window.webkit.messageHandlers.workoutExport.postMessage(csv);return;}
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'}));
  link.download='ChadBB-'+new Date().toISOString().slice(0,10)+'.csv';
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
}
