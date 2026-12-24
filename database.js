"use strict";
const DB = (() => {
  const key = "rgis-tutorat-v1";
  const today = () => {const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
  const fresh = () => ({id:globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2),created:Date.now(),updated:Date.now(),tutor:"",supervisor:"",date:today(),store:"",city:"",number:"",checks:{},ratings:{},general:"",signatures:{tutor:[],supervisor:[]}});
  function load(){
    const raw=localStorage.getItem(key);
    if(!raw)return {active:null,records:[]};
    const data=JSON.parse(raw);
    if(!Array.isArray(data.records))throw new Error("Format de sauvegarde invalide");
    return data;
  }
  function save(data){localStorage.setItem(key,JSON.stringify(data));}
  return {fresh,load,save};
})();
