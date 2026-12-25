"use strict";
const PDF=(()=>{
 const W=595.28,H=841.89,M=30,R=W-M,B=H-46;
 const navy=[.063,.165,.263],ink=[.09,.18,.25],gray=[.34,.42,.5],border=[.83,.87,.91],light=[.94,.96,.98],white=[1,1,1];
 const colors={red:[.75,.13,.13],orange:[.65,.34,.02],green:[.05,.43,.25]};
 const colorNames={red:"Rouge",orange:"Orange",green:"Vert"};
 const fmt=n=>Number(n.toFixed(3)).toString();
 const rgb=c=>c.map(fmt).join(" ");
 const cp={"€":128,"’":146,"‘":145,"“":147,"”":148,"–":150,"—":151,"œ":156,"Œ":140,"Ÿ":159,"…":133,"•":149};
 function hex(t){return Array.from(String(t??"").normalize("NFC")).map(c=>{let n=cp[c]??c.charCodeAt(0);return (n>=32&&n<=255?n:63).toString(16).padStart(2,"0");}).join("");}
 // Conservative line width for Helvetica, with separate estimates for narrow and wide glyphs.
 function width(t,size){return Array.from(t).reduce((n,c)=>n+size*(" ilI.,:;!|'’".includes(c)?.32:"MW@%Œœ".includes(c)?.95:c===" "?.30:"ABCDEFGHKNOPQRSTUVXYZ".includes(c)?.76:.62),0);}
 function wrap(t,max,size=10){
  const out=[];
  for(const paragraph of String(t??"").replace(/\r/g,"").split("\n")){
   let line="";
   for(const token of paragraph.split(/\s+/).filter(Boolean)){
    let word=token;
    if(line&&width(line+" "+word,size)>max){out.push(line);line="";}
    while(width(word,size)>max){let part="";for(const c of word){if(part&&width(part+c,size)>max)break;part+=c;}if(!part)break;out.push(part);word=word.slice(part.length);}
    if(word)line+=(line?" ":"")+word;
   }out.push(line);
  }return out.length?out:[""];
 }
 function buildReport(r,checks,ratings){
  const pages=[];let commands=[],y=M;
  const inner=R-M, annex=[];
  function text(t,x,top,size=10,bold=false,c=ink){commands.push("BT /"+(bold?"F2":"F1")+" "+fmt(size)+" Tf "+rgb(c)+" rg 1 0 0 1 "+fmt(x)+" "+fmt(H-top-size)+" Tm <"+hex(t)+"> Tj ET");}
  function rect(x,top,w,h,fill,stroke){commands.push("q "+(fill?rgb(fill)+" rg ":"")+(stroke?rgb(stroke)+" RG .5 w ":"")+[x,H-top-h,w,h].map(fmt).join(" ")+" re "+(fill&&stroke?"B":fill?"f":"S")+" Q");}
  function block(lines,x,top,size,leading,bold=false,c=ink){lines.forEach((l,j)=>text(l,x,top+j*leading,size,bold,c));}
  function begin(title){
   if(commands.length)pages.push(commands);
   commands=[];y=M;
   rect(M,y,inner,32,navy);
   text("RGIS  |  RAPPORT DE TUTORAT",M+10,y+8,14,true,white);
   y+=41;text(title,M,y,16,true,navy);y+=25;
   // Compact two-column information grid. No name or field is silently cropped.
   const half=(inner-14)/2;
   const date=r.date?String(r.date).split("-").reverse().join("/"):"—";
   const fields=[["Tuteur : "+(r.tutor||"—"),"Superviseur : "+(r.supervisor||"—")],["Date : "+date,"N° inventaire : "+(r.number||"—")],["Enseigne : "+(r.store||"—"),"Ville : "+(r.city||"—")]];
   for(const pair of fields){const a=pair.map(v=>wrap(v,half-4,9));block(a[0],M,y,9,11);block(a[1],M+half+14,y,9,11);y+=Math.max(a[0].length,a[1].length)*11+2;}
   y+=7;
  }
  function header(labels,cols){
   rect(M,y,inner,19,navy);let x=M;
   labels.forEach((v,i)=>{text(v,x+6,y+4,9.5,true,white);x+=cols[i];});y+=19;
  }
  function section(name,right=""){
   rect(M,y,inner,17,light,border);
   text(name,M+6,y+3,10,true,navy);
   if(right)text(right,R-10-width(right,10),y+3,10,true,navy);
   y+=17;
  }
  function row(lists,cols,size,leading,pad,minHeight,fill=null,alternate=false){
   const h=Math.max(minHeight,Math.max(...lists.map(a=>a.length))*leading+pad*2);
   let x=M;
   cols.forEach((w,i)=>{
    const status=fill&&i===1;
    rect(x,y,w,h,status?fill:alternate?[.98,.985,.99]:white,border);
    block(lists[i],x+6,y+pad,size,leading,i===1,status?white:ink);
    x+=w;
   });y+=h;
  }

  // PAGE 1 : all 23 checks, grouped in the four original phases.
  begin("01  Checklist opérationnelle");
  const count={red:0,orange:0,green:0};
  checks.forEach((g,i)=>g.items.forEach((_,j)=>{const s=r.checks[i+"-"+j]?.status;if(Object.hasOwn(count,s))count[s]++;}));
  let badgeX=M;
  for(const status of ["red","orange","green"]){
   const value=colorNames[status]+" : "+count[status];
   const bw=Math.max(78,width(value,9.5)+16);
   rect(badgeX,y,bw,16,colors[status],null);text(value,badgeX+7,y+2.5,9.5,true,white);badgeX+=bw+6;
  }
  y+=23;
  const cols=[220,69,inner-289];
  let index=0;
  const groups=checks.map((g,i)=>({name:g.name,rows:g.items.map((label,j)=>{
   const v=r.checks[i+"-"+j]||{};
   return {number:++index,label,status:v.status,comment:String(v.comment||"").trim()||"—",group:g.name};
  })}));
  function layout(profile){
   const {size,leading,pad,minHeight}=profile;
   for(const g of groups)for(const a of g.rows){
    a.labelLines=wrap(a.label,cols[0]-12,size);
    a.statusLines=wrap(colorNames[a.status]||"Non évalué",cols[1]-12,size);
    a.commentLines=wrap(a.comment,cols[2]-12,size);
   }
   const height=a=>Math.max(minHeight,Math.max(a.labelLines.length,a.statusLines.length,a.commentLines.length)*leading+pad*2);
   return {height,total:()=>19+groups.length*17+groups.flatMap(g=>g.rows).reduce((n,a)=>n+height(a),0)};
  }
  let profile={size:9.4,leading:11.5,pad:3.2,minHeight:19};
  let measure=layout(profile);
  const capacity=B-y-17; // Reserve space for the note below the table.
  if(measure.total()>capacity){
   profile={size:8.8,leading:10.5,pad:2.5,minHeight:16};
   measure=layout(profile);
  }
  if(measure.total()>capacity){
   // If unusually long comments do not fit, keep the COMPLETE checklist on
   // page 1 and move only the overflowing comment text to a numbered annex.
   const all=groups.flatMap(g=>g.rows);
   const candidates=all.filter(a=>a.commentLines.length>1).sort((a,b)=>b.commentLines.length-a.commentLines.length);
   for(const a of candidates){
    if(measure.total()<=capacity)break;
    a.commentLines=wrap("Voir annexe, point "+a.number,cols[2]-12,profile.size);
    annex.push({number:a.number,title:a.group+" — "+a.label,body:a.comment});
   }
  }
  if(measure.total()>capacity)throw new Error("Les informations sont trop longues pour la page de checklist. Réduis les informations générales.");
  header(["Point de contrôle","Statut","Commentaire"],cols);
  for(const g of groups){
   section(g.name);
   for(const a of g.rows)row([a.labelLines,a.statusLines,a.commentLines],cols,profile.size,profile.leading,profile.pad,profile.minHeight,colors[a.status],a.number%2===0);
  }
  if(annex.length){text("Les commentaires signalés sont reproduits intégralement en annexe, après les signatures.",M,y+4,8.5,false,gray);}

  // PAGE 2 : 8 grades, score, appreciation and both signatures.
  begin("02  Notation et signatures");
  const rc=[inner-94,94];let total=0;
  header(["Compétence","Note / 5"],rc);
  for(const g of ratings){
   // use the category's original index without modifying its saved key.
   const i=ratings.indexOf(g),sub=g.items.reduce((n,_,j)=>n+(r.ratings[i+"-"+j]||0),0);
   total+=sub;section(g.name,sub+"/"+g.items.length*5);
   g.items.forEach((label,j)=>row([wrap(label,rc[0]-12,10),[String(r.ratings[i+"-"+j]??"—")]],rc,10,12,4,21,null,j%2===1));
  }
  y+=12;
  rect(M,y,inner,42,navy);
  text("NOTE GLOBALE",M+10,y+5,9,true,white);
  const score=total+"/40  |  "+(total/2).toLocaleString("fr-FR")+"/20  |  "+(total*2.5).toLocaleString("fr-FR")+" %";
  text(score,M+10,y+18,16,true,white);
  y+=54;
  const gap=12,sw=(inner-gap)/2,signH=92;
  const signers=[["tutor","Signature du tuteur"],["supervisor","Signature du superviseur"]].map(([key,label])=>({key,label,lines:wrap(r[key]||"—",sw-8,9)}));
  const nameH=Math.max(...signers.map(s=>s.lines.length))*11;
  const sigTop=B-(20+nameH+signH+8);
  text("Appréciation générale du tuteur",M,y,12,true,navy);y+=18;
  const general=String(r.general||"").trim()||"—";
  let appraisal=wrap(general,inner-14,10);
  const appAvail=sigTop-y-12, maxLines=Math.floor((appAvail-10)/12);
  if(maxLines<1)throw new Error("Les informations générales sont trop longues pour la page de notation.");
  if(appraisal.length>maxLines){
   annex.push({number:null,title:"Appréciation générale du tuteur",body:general});
   appraisal=["Voir appréciation complète en annexe."];
  }
  const appH=Math.max(31,appraisal.length*12+10);
  rect(M,y,inner,appH,[.98,.985,.99],border);
  block(appraisal,M+7,y+5,10,12);
  y=sigTop;
  signers.forEach((s,i)=>{
   const x=M+i*(sw+gap);
   text(s.label,x,y,10,true,navy);block(s.lines,x,y+14,9,11);
   const top=y+18+nameH;
   rect(x,top,sw,signH,white,border);
   const aspect=2.3,drawW=Math.min(sw-16,(signH-14)*aspect),drawH=drawW/aspect;
   const dx=x+(sw-drawW)/2,dy=top+(signH-drawH)/2;
   for(const path of r.signatures[s.key]||[]){
    if(path.length<2)continue;
    const p=path.map(([a,b])=>[dx+a*drawW,H-dy-b*drawH].map(fmt).join(" "));
    commands.push("q "+rgb(ink)+" RG 1.2 w 1 J 1 j "+p[0]+" m "+p.slice(1).map(v=>v+" l").join(" ")+" S Q");
   }
  });
  // Any annex follows page 2, never between checklist and signatures.
  if(annex.length){
   annex.sort((a,b)=>(a.number??999)-(b.number??999));
   begin("Annexe  |  Commentaires détaillés");
   for(const a of annex){
    const title=(a.number===null?"":"Point "+a.number+" — ")+a.title;
    const titleLines=wrap(title,inner-12,11);
    const headingH=titleLines.length*14+10;
    if(y+headingH+18>B)begin("Annexe  |  Commentaires détaillés");
    const drawTitle=(continued=false)=>{
     const titleText=wrap(title+(continued?" (suite)":""),inner-12,11);
     const h=titleText.length*14+10;
     rect(M,y,inner,h,light,border);block(titleText,M+6,y+5,11,14,true,navy);y+=h+5;
    };
    drawTitle();
    for(const l of wrap(a.body,inner-14,10)){
     if(y+13>B){begin("Annexe  |  Commentaires détaillés");drawTitle(true);}
     text(l,M+7,y,10);y+=13;
    }
    y+=12;
   }
  }
  pages.push(commands);
  // PDF 1.4 serialization: all streams use ASCII; text uses WinAnsi hex strings.
  const objs=[null,"<< /Type /Catalog /Pages 2 0 R >>","", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
  const kids=[];
  pages.forEach((p,i)=>{
   const pageId=objs.length,streamId=pageId+1;kids.push(pageId+" 0 R");
   const footer="q "+rgb(border)+" RG .5 w "+M+" 34 m "+fmt(R)+" 34 l S Q\nBT /F1 9 Tf "+rgb(gray)+" rg 1 0 0 1 "+M+" 21 Tm <"+hex("RGIS Tutorat  |  Page "+(i+1)+"/"+pages.length)+"> Tj ET";
   const stream=p.join("\n")+"\n"+footer+"\n";
   objs.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+streamId+" 0 R >>","<< /Length "+stream.length+" >>\nstream\n"+stream+"endstream");
  });
  objs[2]="<< /Type /Pages /Count "+kids.length+" /Kids ["+kids.join(" ")+"] >>";
  let pdf="%PDF-1.4\n",offsets=[0];for(let i=1;i<objs.length;i++){offsets.push(pdf.length);pdf+=i+" 0 obj\n"+objs[i]+"\nendobj\n";}
  const start=pdf.length;pdf+="xref\n0 "+objs.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+objs.length+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n";
  return new Blob([pdf],{type:"application/pdf"});
 }
 async function exportReport(r,checks,ratings){
  const blob=buildReport(r,checks,ratings),name="Tutorat_"+(r.supervisor||"Superviseur").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9-]+/g,"_").slice(0,70)+"_"+r.date+".pdf";
  const file=new File([blob],name,{type:"application/pdf"});
  if(navigator.canShare?.({files:[file]})&&navigator.share){
   try{await navigator.share({files:[file],title:"Rapport de tutorat"});return;}catch(e){if(e.name==="AbortError")return;}
  }
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 }
 return {buildReport,exportReport};
})();
