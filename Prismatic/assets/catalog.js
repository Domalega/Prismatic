"use strict";

// Browser-only index. A preset has one primary shelf. Studio search may
// additionally match related families such as space or product design.
const catalogGroups = [
  ["resonance","Резонанс",l=>isStudy(l)&&l>=47],
  ["signal","Сигнал 02",l=>isSignal(l)||isStudy(l)&&l<47],
  ["tau","Тау Кита",l=>isAnomaly(l)&&!isSignal(l)],
  ["space","Космос",(l,s)=>flightModel(s)&&!isAnomaly(l)],
  ["pack","Упаковка",l=>isPackage(l)&&!isStudy(l)],
  ["objects","Предметы",l=>isObject(l)&&!isStudy(l)],
  ["landscape","Пейзажи",(l,s)=>!flightModel(s)&&[13,18,19].includes(l)],
  ["graphic","Графика",l=>[14,15].includes(l)],
  ["abstract","Абстракция",l=>l<=12],
].map(([id,name,matches])=>({
  id,name,items:presets.filter(({settings:s})=>matches(s.layout,s)),
}));

const collections = [
  {id:"all",name:"Все",items:catalogGroups.flatMap(g=>g.items)},
  ...catalogGroups,
  {id:"series",name:"Интерактивные",items:["signal","tau","resonance"].flatMap(id=>catalogGroups.find(g=>g.id===id).items)},
];

function galleryRoute(hash) {
  const [mode,group,id]=(hash.slice(1)||"gallery").split("/");
  if(mode!=="gallery" && mode!=="show") return {mode:"studio"};
  const collection=collections.find(c=>c.id===group)??collections[0];
  const index=collection.items.findIndex(p=>p.id===id);
  const start=collection.id==="tau"?collection.items.findIndex(p=>p.id==="undertow"):0;
  return {mode,collection,index:index<0?Math.max(0,start):index,auto:index<0};
}
