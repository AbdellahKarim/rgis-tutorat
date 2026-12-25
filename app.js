"use strict";
const CHECKS=[
 {name:"Départ agence",items:["Préparation QR CODE","Pré-remplissage du Flow Plan","Check du Matos DÉPART"]},
 {name:"Balisage",items:["Timing de balisage","Test de Base Article","Consignes aux ATL","15-10 min devant l’entrée"]},
 {name:"Inventaire",items:["PAD de démarrage (TCA)","Tour des compteurs","CTRL aléatoire avant le PAD de 2H","Relevé d’APH 1","Anticipation de replacement des compteurs","Tour des clients","PAD DE 2H","Relevé d’APH 2","CTRL aléatoire après le PAD de 2H","Protect Five","Check escabeaux","Anticipation débalisage","Check Matos RETOUR"]},
 {name:"Retour agence",items:["Retour (ID CARD, FICHIERS)","Justification des compteurs","Check des commentaires"]}
];
const RATINGS=[
 {name:"Management",items:["Management des ATL","Répartition équitable des secteurs","Maîtrise des placements","Maîtrise des replacements"]},
 {name:"Technique",items:["Maîtrise de la tablette"]},
 {name:"Client",items:["Brief compteurs","Explication CTRL clients","Rassurement des clients 1 et 2"]}
];
const COLORS={red:"Rouge",orange:"Orange",green:"Vert"};
const $=s=>document.querySelector(s);
const main=$("#main");
let data,storageBlocked=false,page="home",section=0,signatureCleanup=()=>{};
try{data=DB.load();}catch(e){data={active:null,records:[]};storageBlocked=true;}
function active(){return data.records.find(r=>r.id===data.active);}
function persist(){
 const save=$("#save");
 if(storageBlocked){save.textContent="Stockage indisponible";save.className="error";return false;}
 const r=active();if(r)r.updated=Date.now();
 try{DB.save(data);save.textContent="Enregistré ✓";save.className="";return true;}
 catch(e){save.textContent="Non enregistré !";save.className="error";return false;}
}
const escapeHTML=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const key=(i,j)=>i+"-"+j;
const allChecks=()=>CHECKS.flatMap((g,i)=>g.items.map((label,j)=>({id:key(i,j),label})));
const allRatings=()=>RATINGS.flatMap((g,i)=>g.items.map((label,j)=>({id:key(i,j),label})));
function doneCheck(v){return !!(v&&COLORS[v.status]&&(v.status==="green"||String(v.comment||"").trim()));}
function stats(r){const complete=allChecks().filter(x=>doneCheck(r.checks[x.id])).length,graded=allRatings().filter(x=>[1,2,3,4,5].includes(r.ratings[x.id]));return {complete,graded:graded.length,total:graded.reduce((s,x)=>s+r.ratings[x.id],0)};}
function formattedDate(v){return /^\d{4}-\d\d-\d\d$/.test(v||"")?v.split("-").reverse().join("/"):v||"—";}
function newRecord(){const r=DB.fresh();data.records.push(r);data.active=r.id;section=0;persist();go("home");}
function go(next){signatureCleanup();signatureCleanup=()=>{};page=next;render();window.scrollTo({top:0,behavior:"instant"});}
function render(){
 const r=active();
 document.querySelectorAll("nav button").forEach(b=>{const yes=b.dataset.page===page;b.classList.toggle("active",yes);b.setAttribute("aria-current",yes?"page":"false");});
 $("#subtitle").textContent=r?.supervisor||"Suivi des superviseurs";
 if(page==="history"){renderHistory();return;}
 if(!r){main.innerHTML='<div class="card hero"><h1>Suivi de tutorat</h1><p>Crée une évaluation pour commencer.</p><button class="primary" id="new">Nouvelle évaluation</button></div><p class="muted">Les données restent sur cet appareil.</p>'; $("#new").onclick=newRecord;return;}
 if(page==="home")renderHome(r);
 if(page==="check")renderChecks(r);
 if(page==="rate")renderRatings(r);
 if(page==="pdf")renderPDF(r);
}
function field(id,label,type="text",required=false){return '<label for="'+id+'">'+label+(required?" *":"")+'</label><input id="'+id+'" data-field="'+id+'" type="'+type+'" '+(required?"required ":"")+'value="'+escapeHTML(active()[id])+'" maxlength="120">';}
function renderHome(r){
 const s=stats(r);
 main.innerHTML='<div class="card hero"><h1>Inventaire en cours</h1><div class="between"><span>'+s.complete+'/23 contrôles validés</span><span>'+s.graded+'/8 compétences</span></div><div class="progress"><i style="width:'+((s.complete+s.graded)/31*100)+'%"></i></div><button class="primary" id="continue">Ouvrir la checklist</button></div><div class="card"><h2>Informations générales</h2>'+field("tutor","Nom et prénom du tuteur","text",true)+field("supervisor","Nom et prénom du superviseur","text",true)+field("date","Date de l’inventaire","date",true)+field("store","Enseigne")+field("city","Ville")+field("number","Numéro d’inventaire (facultatif)")+'</div><button class="secondary" id="new">Nouvelle évaluation</button>';
 $("#continue").onclick=()=>go("check");$("#new").onclick=()=>{if(confirm("Créer une autre évaluation ? Celle-ci restera dans l’historique."))newRecord();};
 main.querySelectorAll("[data-field]").forEach(el=>el.oninput=()=>{r[el.dataset.field]=el.value;persist();if(el.dataset.field==="supervisor")$("#subtitle").textContent=el.value||"Suivi des superviseurs";});
}
function renderChecks(r){
 const s=stats(r),g=CHECKS[section];
 main.innerHTML='<h1>Checklist</h1><p class="muted" id="check-count">'+s.complete+'/23 contrôles validés</p><div class="grid">'+CHECKS.map((g,i)=>'<button class="pill '+(i===section?"active":"")+'" data-section="'+i+'">'+g.name+'<small id="phase-'+i+'">'+g.items.filter((_,j)=>doneCheck(r.checks[key(i,j)])).length+'/'+g.items.length+'</small></button>').join("")+'</div><div class="legend"><span class="red">● Rouge</span><span class="orange">● Orange</span><span class="green">● Vert</span></div><section class="card"><h2>'+g.name+'</h2>'+g.items.map((label,j)=>{
   const id=key(section,j),v=r.checks[id]||{};
   return '<div class="item" data-id="'+id+'"><div class="item-title">'+escapeHTML(label)+'</div><div class="checkline">'+Object.entries(COLORS).map(([status,name])=>'<button type="button" class="'+status+(status===v.status?" selected":"")+'" data-status="'+status+'" aria-label="'+name+' : '+escapeHTML(label)+'" aria-pressed="'+(status===v.status)+'">'+(status===v.status?"✓":"●")+'</button>').join("")+'<textarea rows="1" maxlength="1500" aria-label="Commentaire : '+escapeHTML(label)+'" placeholder="Commentaire">'+escapeHTML(v.comment)+'</textarea></div><p class="required" '+((v.status==="red"||v.status==="orange")&&!String(v.comment||"").trim()?"":"hidden")+'>Commentaire obligatoire</p></div>';
 }).join("")+'</section><button class="primary" id="next">'+(section<3?"Phase suivante":"Passer à la notation")+'</button>';
 main.querySelectorAll("[data-section]").forEach(b=>b.onclick=()=>{section=Number(b.dataset.section);go("check");});
 main.querySelectorAll("[data-id]").forEach(row=>{
   const id=row.dataset.id,txt=row.querySelector("textarea");
   const update=()=>{const v=r.checks[id]||{};row.querySelector(".required").hidden=!(v.status==="red"||v.status==="orange")||!!String(v.comment||"").trim();txt.required=v.status==="red"||v.status==="orange";row.querySelectorAll("[data-status]").forEach(b=>{const yes=b.dataset.status===v.status;b.classList.toggle("selected",yes);b.textContent=yes?"✓":"●";b.setAttribute("aria-pressed",String(yes));});$("#check-count").textContent=stats(r).complete+"/23 contrôles validés";$("#phase-"+section).textContent=g.items.filter((_,j)=>doneCheck(r.checks[key(section,j)])).length+"/"+g.items.length;};
   row.querySelectorAll("[data-status]").forEach(b=>b.onclick=()=>{const v=r.checks[id]||{comment:""};v.status=b.dataset.status===v.status?null:b.dataset.status;r.checks[id]=v;persist();update();});
   txt.oninput=()=>{r.checks[id]={...r.checks[id],comment:txt.value};persist();update();};
   update();
 });
 $("#next").onclick=()=>{if(section<3){section++;go("check");}else go("rate");};
}
function renderRatings(r){
 const s=stats(r);
 main.innerHTML='<h1>Notation</h1><div class="card hero"><div class="muted">Compétences évaluées : <span id="rated">'+s.graded+'/8</span></div><div class="big" id="score">'+(s.graded===8?s.total+"/40":s.total+" / "+s.graded*5)+'</div><div id="score-info" class="muted">'+(s.graded===8?(s.total/2).toLocaleString("fr-FR")+"/20 · "+(s.total*2.5).toLocaleString("fr-FR")+" %":"Sous-total provisoire (critères notés)")+'</div></div>'+RATINGS.map((g,i)=>'<section class="card"><div class="between"><h2>'+g.name+'</h2><span class="muted" id="rating-'+i+'"></span></div>'+g.items.map((label,j)=>'<div class="item" data-rating="'+key(i,j)+'"><div class="item-title">'+escapeHTML(label)+'</div><div class="rating">'+[1,2,3,4,5].map(n=>'<button data-score="'+n+'" aria-label="'+escapeHTML(label)+" : "+n+'/5">'+n+'</button>').join("")+'</div></div>').join("")+'</section>').join("")+'<button class="primary" id="to-pdf">Rapport et signatures</button>';
 const update=()=>{const s=stats(r);$("#rated").textContent=s.graded+"/8";$("#score").textContent=s.graded===8?s.total+"/40":s.total+" / "+s.graded*5;$("#score-info").textContent=s.graded===8?(s.total/2).toLocaleString("fr-FR")+"/20 · "+(s.total*2.5).toLocaleString("fr-FR")+" %":"Sous-total provisoire (critères notés)";RATINGS.forEach((g,i)=>{const keys=g.items.map((_,j)=>key(i,j));const scored=keys.filter(k=>r.ratings[k]);$("#rating-"+i).textContent=scored.reduce((s,k)=>s+r.ratings[k],0)+"/"+g.items.length*5+" · "+scored.length+"/"+keys.length;});main.querySelectorAll("[data-rating]").forEach(row=>row.querySelectorAll("[data-score]").forEach(b=>{const yes=Number(b.dataset.score)===r.ratings[row.dataset.rating];b.classList.toggle("selected",yes);b.setAttribute("aria-pressed",String(yes));}));};
 main.querySelectorAll("[data-rating]").forEach(row=>row.querySelectorAll("[data-score]").forEach(b=>b.onclick=()=>{const id=row.dataset.rating,n=Number(b.dataset.score);if(r.ratings[id]===n)delete r.ratings[id];else r.ratings[id]=n;persist();update();}));update();$("#to-pdf").onclick=()=>go("pdf");
}
function deleteRecord(id){
 const target=data.records.find(r=>r.id===id);
 if(!target)return false;
 if(storageBlocked){alert("Stockage indisponible. Aucun rapport n’a été supprimé.");return false;}
 const name=target.supervisor||"Sans superviseur";
 if(!confirm("Supprimer définitivement le rapport de "+name+" ("+formattedDate(target.date)+") ?\nCette action est irréversible."))return false;
 const records=data.records.filter(r=>r.id!==id);
 const next={...data,records,active:data.active===id?(records.slice().sort((a,b)=>b.updated-a.updated)[0]?.id||null):data.active};
 // Commit to localStorage first. If saving fails, keep the old in-memory history.
 try{DB.save(next);}
 catch(e){
  const save=$("#save");save.textContent="Non enregistré !";save.className="error";
  alert("Impossible de supprimer le rapport. Tes données ont été conservées.");
  return false;
 }
 data=next;
 const save=$("#save");save.textContent="Rapport supprimé ✓";save.className="";
 if(page==="history")render();
 return true;
}
function renderHistory(){
 const rows=[...data.records].sort((a,b)=>b.updated-a.updated).map(r=>{
  const s=stats(r),id=escapeHTML(r.id),name=escapeHTML(r.supervisor||"Sans superviseur");
  return '<div class="history-row"><button class="history-item" data-record="'+id+'"><strong>'+name+'</strong><small>'+escapeHTML(formattedDate(r.date))+' · '+escapeHTML([r.store,r.city].filter(Boolean).join(" ")||"Inventaire")+'</small><small>'+s.complete+'/23 contrôles · '+s.graded+'/8 notes'+(r.id===data.active?" · En cours":"")+'</small></button><button type="button" class="history-delete" data-delete="'+id+'" aria-label="Supprimer le rapport de '+name+'"><span aria-hidden="true">×</span><small>Supprimer</small></button></div>';
 }).join("");
 main.innerHTML='<h1>Historique</h1><button class="primary" id="new">Nouvelle évaluation</button><div class="card" style="margin-top:12px">'+(rows||'<p class="muted">Aucune évaluation enregistrée.</p>')+'</div>';
 $("#new").onclick=newRecord;
 main.querySelectorAll("[data-record]").forEach(b=>b.onclick=()=>{data.active=b.dataset.record;section=0;persist();go("home");});
 main.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteRecord(b.dataset.delete));
}
function validSignature(paths){return Array.isArray(paths)&&paths.some(p=>Array.isArray(p)&&p.length>=2&&p.some((pt,i)=>i>0&&Math.hypot(pt[0]-p[0][0],pt[1]-p[0][1])>0.005));}
function errors(r){const a=[];if(!r.tutor.trim())a.push("Nom du tuteur manquant.");if(!r.supervisor.trim())a.push("Nom du superviseur manquant.");if(!r.date)a.push("Date manquante.");const pending=allChecks().filter(x=>!doneCheck(r.checks[x.id]));if(pending.length)a.push(pending.length+" contrôle(s) à compléter : couleur ou commentaire obligatoire.");const s=stats(r);if(s.graded<8)a.push((8-s.graded)+" note(s) à renseigner.");if(!validSignature(r.signatures.tutor))a.push("Signature du tuteur manquante.");if(!validSignature(r.signatures.supervisor))a.push("Signature du superviseur manquante.");return a;}
function renderPDF(r){
 main.innerHTML='<h1>Rapport PDF</h1><p class="muted">A4 portrait · Checklist p. 1 · Notation et signatures p. 2</p><div class="card"><h2>Appréciation générale</h2><textarea id="general" maxlength="2000" rows="4" placeholder="Facultatif">'+escapeHTML(r.general)+'</textarea></div><div class="card"><h2>Signatures</h2>'+["tutor","supervisor"].map(k=>'<label for="sig-'+k+'">Signature '+(k==="tutor"?"du tuteur":"du superviseur")+'</label><canvas class="sign" id="sig-'+k+'" aria-label="Signature '+(k==="tutor"?"du tuteur":"du superviseur")+'"></canvas><button class="secondary" data-clear="'+k+'">Effacer la signature</button>').join("")+'</div><div id="errors"></div><button class="primary" id="export">Générer et partager le PDF</button>';
 $("#general").oninput=e=>{r.general=e.target.value;persist();};
 const update=()=>{const e=errors(r);$("#errors").innerHTML=e.length?'<div class="errorbox"><strong>À compléter avant le PDF</strong><ul>'+e.map(v=>"<li>"+escapeHTML(v)+"</li>").join("")+'</ul></div>':'<p class="muted">Rapport complet, prêt à exporter.</p>';$("#export").disabled=e.length>0;};
 const cleanups=["tutor","supervisor"].map(k=>bindSignature(r,k,update));signatureCleanup=()=>cleanups.forEach(fn=>fn());
 $("#export").onclick=async()=>{if(errors(r).length)return;const b=$("#export");b.disabled=true;try{await PDF.exportReport(r,CHECKS,RATINGS);}catch(e){alert("Impossible de générer le PDF : "+e.message);}finally{if(page==="pdf"&&$("#export"))update();}};
 update();
}
function bindSignature(r,k,update){
 const canvas=$("#sig-"+k),ctx=canvas.getContext("2d");let stroke=null,pointer=null;
 function draw(){const b=canvas.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1);canvas.width=Math.round(b.width*d);canvas.height=Math.round(b.height*d);ctx.lineWidth=2.4*d;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#172d40";for(const p of r.signatures[k]){if(!p.length)continue;ctx.beginPath();ctx.moveTo(p[0][0]*canvas.width,p[0][1]*canvas.height);for(const v of p.slice(1))ctx.lineTo(v[0]*canvas.width,v[1]*canvas.height);ctx.stroke();}}
 const point=e=>{const b=canvas.getBoundingClientRect();return [Math.round(Math.max(0,Math.min(1,(e.clientX-b.left)/b.width))*10000)/10000,Math.round(Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))*10000)/10000];};
 canvas.onpointerdown=e=>{if(pointer!==null)return;if(r.signatures[k].length>=200)return;e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);stroke=[point(e)];r.signatures[k].push(stroke);draw();};
 canvas.onpointermove=e=>{if(pointer!==e.pointerId||!stroke)return;e.preventDefault();if(stroke.length<1500)stroke.push(point(e));draw();};
 const end=e=>{if(e&&pointer!==e.pointerId)return;if(stroke){if(stroke.length<2)r.signatures[k].pop();stroke=null;pointer=null;persist();update();draw();}};
 canvas.onpointerup=end;canvas.onpointercancel=end;canvas.onlostpointercapture=end;
 main.querySelector('[data-clear="'+k+'"]').onclick=()=>{r.signatures[k]=[];stroke=null;pointer=null;draw();persist();update();};
 const observer=new ResizeObserver(draw);observer.observe(canvas);draw();return ()=>{end();observer.disconnect();};
}
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>go(b.dataset.page));
if(!active()&&data.records.length){data.active=data.records[0].id;}
if(storageBlocked){$("#save").textContent="Stockage indisponible";$("#save").className="error";}
render();
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(e=>console.warn("Hors connexion indisponible",e));
