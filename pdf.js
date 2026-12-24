"use strict";
const PDF=(()=>{
 const W=595.28,H=841.89,M=35,R=W-M,B=H-46;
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
  function text(t,x,top,size=10,bold=false,c=ink){commands.push("BT /"+(bold?"F2":"F1")+" "+fmt(size)+" Tf "+rgb(c)+" rg 1 0 0 1 "+fmt(x)+" "+fmt(H-top-size)+" Tm <"+hex(t)+"> Tj ET");}
  function rect(x,top,w,h,fill,stroke){commands.push("q "+(fill?rgb(fill)+" rg ":"")+(stroke?rgb(stroke)+" RG .5 w ":"")+[x,H-top-h,w,h].map(fmt).join(" ")+" re "+(fill&&stroke?"B":fill?"f":"S")+" Q");}
  function line(x1,t1,x2,t2,c=border,w=.5){commands.push("q "+rgb(c)+" RG "+fmt(w)+" w "+[x1,H-t1].map(fmt).join(" ")+" m "+[x2,H-t2].map(fmt).join(" ")+" l S Q");}
  function page(){if(commands.length)pages.push(commands);commands=[];y=M;rect(M,y,R-M,36,navy);text("RGIS  |  RAPPORT DE TUTORAT",M+10,y+9,15,true,white);y+=46;}
  function ensure(h){if(y+h>B)page();}
  function heading(s){ensure(32);text(s,M,y,15,true,navy);y+=24;}
  function paragraph(label,v){const lines=wrap(label+" : "+(v||"—"),R-M,10);for(const l of lines){ensure(15);text(l,M,y,10);y+=14;}y+=2;}
  function header(labels,cols){rect(M,y,R-M,21,navy);let x=M;labels.forEach((v,i)=>{text(v,x+6,y+4,10,true,white);x+=cols[i];});y+=21;}
  // Draw one table row in chunks; repeat heading and table headers after page breaks.
  function row(values,cols,repeat,styles={}){
   const size=10,leading=14;
   let lists=values.map((v,i)=>wrap(v,cols[i]-12,size));
   let count=Math.max(...lists.map(a=>a.length)),offset=0;
   while(offset<count){
    let room=Math.floor((B-y-10)/leading);
    if(room<1){page();repeat();room=Math.floor((B-y-10)/leading);}
    const n=Math.min(room,count-offset),h=n*leading+10;let x=M;
    cols.forEach((w,i)=>{const fill=styles.fill&&i===1&&offset===0?styles.fill:white;rect(x,y,w,h,fill,border);lists[i].slice(offset,offset+n).forEach((l,j)=>text(l,x+6,y+5+j*leading,size,styles.bold&&i===1,i===1&&styles.fill&&offset===0?white:ink));x+=w;});
    y+=h;offset+=n;if(offset<count){page();repeat();}
   }
  }
  page();heading("Informations générales");
  paragraph("Tuteur",r.tutor);paragraph("Superviseur",r.supervisor);paragraph("Date",r.date.split("-").reverse().join("/"));
  paragraph("Magasin",[r.store,r.city].filter(Boolean).join(" — "));
  if(r.number)paragraph("N° d’inventaire",r.number);
  y+=8;heading("Checklist opérationnelle");
  const count={red:0,orange:0,green:0};
  checks.forEach((g,i)=>g.items.forEach((_,j)=>{const s=r.checks[i+"-"+j]?.status;if(s in count)count[s]++;}));
  paragraph("Bilan",count.red+" rouge(s) · "+count.orange+" orange(s) · "+count.green+" vert(s)");
  const c1=[221,73,R-M-294];
  checks.forEach((g,i)=>{
   const repeat=()=>{text(g.name,M,y,12,true,navy);y+=19;header(["Point de contrôle","Statut","Commentaire"],c1);};
   ensure(65);repeat();
   g.items.forEach((item,j)=>{const v=r.checks[i+"-"+j]||{};row([item,colorNames[v.status]||"Non évalué",v.comment||"—"],c1,repeat,{fill:colors[v.status],bold:true});});
   y+=12;
  });
  ensure(100);heading("Notation des compétences");
  const c2=[R-M-70,70];let total=0;
  ratings.forEach((g,i)=>{
   const sub=g.items.reduce((n,_,j)=>n+(r.ratings[i+"-"+j]||0),0);total+=sub;
   const repeat=()=>{text(g.name+"  ("+sub+"/"+g.items.length*5+")",M,y,12,true,navy);y+=19;header(["Compétence","Note / 5"],c2);};
   ensure(65);repeat();g.items.forEach((item,j)=>row([item,String(r.ratings[i+"-"+j]??"—")],c2,repeat));y+=12;
  });
  ensure(57);rect(M,y,R-M,42,light,border);text("Note globale",M+10,y+5,10,true);text(total+"/40  |  "+(total/2).toLocaleString("fr-FR")+"/20  |  "+(total*2.5).toLocaleString("fr-FR")+" %",M+10,y+19,15,true,navy);y+=54;
  heading("Appréciation générale du tuteur");
  paragraph("Commentaire",r.general);
  ensure(163);heading("Signatures");
  const gap=12,sw=(R-M-gap)/2,h=99;
  [["tutor","Tuteur"],["supervisor","Superviseur"]].forEach(([k,label],i)=>{
   const x=M+i*(sw+gap);text(label,x,y,10,true);const name=wrap(r[k],sw,9);
   name.slice(0,2).forEach((n,j)=>text(n,x,y+14+j*11,9));
   const top=y+38;rect(x,top,sw,h,white,border);
   // Keep the original signature pad's proportions.
   const innerW=sw-16,innerH=h-16,aspect=2.3,drawW=Math.min(innerW,innerH*aspect),drawH=drawW/aspect,dx=x+(sw-drawW)/2,dy=top+(h-drawH)/2;
   for(const path of r.signatures[k]||[]){if(path.length<2)continue;const p=path.map(([a,b])=>[dx+a*drawW,H-dy-b*drawH].map(fmt).join(" "));commands.push("q "+rgb(ink)+" RG 1.2 w 1 J 1 j "+p[0]+" m "+p.slice(1).map(v=>v+" l").join(" ")+" S Q");}
  });y+=145;pages.push(commands);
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
