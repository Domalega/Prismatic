"use strict";

// Only references to built-in scenes and a narrow set of preferences are
// portable. Imported scripts, meshes, HTML, paths on disk and URLs are ignored.
const mixFormat="prismatic-mix-v1";
function mixProfile(value){
  const profile={};
  if(!value || typeof value!=="object")return profile;
  for(const key of ["grain","brightness","dirt","markSeed","speed","spin"]){
    if(!Number.isFinite(value[key]))continue;
    const [,min,max]=ranges[key];
    profile[key]=Math.max(min,Math.min(max,Math.round(value[key])));
  }
  if(typeof value.markings==="boolean")profile.markings=value.markings;
  if(typeof value.palette==="string" && Object.hasOwn(paletteNames,value.palette))
    profile.palette=value.palette;
  const guide=normalizeGuide(value.guide);
  if(guide)profile.guide=guide;
  return profile;
}

function readMixDocument(doc,allowed,local=false){
  if(doc?.format!==mixFormat || !Array.isArray(doc.order) || doc.order.length>allowed.length ||
     (!doc.order.length && !local) || new Set(doc.order).size!==doc.order.length ||
     doc.order.some(id=>!allowed.includes(id)))throw Error("Нужна подборка Prismatic без повторяющихся и неизвестных сцен.");
  const name=typeof doc.name==="string"?doc.name.replace(/[\x00-\x1f]/g,"").slice(0,48):"";
  const cycle=["ordered","shuffle","off"].includes(doc.cycle)?doc.cycle:"ordered";
  const duration=Number.isFinite(doc.duration)?Math.max(20,Math.min(900,Math.round(doc.duration/5)*5)):60;
  const profiles={};
  for(const id of local?allowed:doc.order)
    if(doc.profiles?.[id])profiles[id]=mixProfile(doc.profiles[id]);
  return {format:mixFormat,name,cycle,duration,transition:doc.transition!==false,order:[...doc.order],profiles};
}

function mixSettings(preset,profile={}){
  const {palette,...overrides}=profile;
  const scheme=palette?colorValues(palettes[palette]):{};
  return {...base,...preset.settings,...overrides,...scheme,animate:true,autoRandom:false};
}

function mixArchive(doc,items){
  const scenes=items.map(p=>({id:p.id,name:p.name,settings:mixSettings(p,doc.profiles[p.id])}));
  const project=seriesProject(scenes);
  const title=doc.name.trim()||"Моя подборка";
  project.title="Prismatic // "+title;
  project.description="Prismatic · "+scenes.map(s=>s.name).join(" · ");
  const props=project.general.properties;
  props.cycle.value=scenes.length===1?"off":doc.cycle;
  props.duration.value=doc.duration;
  props.transition.value=doc.transition;
  for(const [key,p] of Object.entries(props)){
    if(["scene","duration","cycle","transition"].includes(key))continue;
    p.condition="!profiles.value"+(p.condition?" && "+p.condition:"");
  }
  props.profiles={type:"bool",text:"Свои настройки для каждой сцены",value:true,order:1};
  const scene={settings:scenes[0].settings,time:0,orbit:0,warp:"",layers:[]};
  const canvas=document.createElement("canvas");
  const render=createRenderer(canvas,createBrush(canvas,false,()=>{}));
  let cover;
  try{
    render.draw(800,800,1.3,scene.settings);
    cover=canvas.toDataURL("image/jpeg",.92);
  }finally{render.dispose();}
  const folder="Prismatic Mix - "+(title.replace(/[\\/:*?"<>|\x00-\x1f]/g,"-").replace(/[. ]+$/,"")||"Mix");
  const profiles=Object.fromEntries(doc.order.map(id=>[id,doc.profiles[id]??{}]));
  const files={
    "project.json":JSON.stringify(project,null,2),
    "playlist.json":JSON.stringify({...doc,profiles}),
    "index.html":wallpaperHTML(),
    "scene.js":sceneScript(project,scene,scenes),
    "preview.jpg":Uint8Array.from(atob(cover.split(",")[1]),c=>c.charCodeAt(0))
  };
  return {folder,blob:sceneZip(Object.fromEntries(Object.entries(files).map(([k,v])=>[folder+"/"+k,v])))};
}

function createMix(openPlayer){
  const series=new Set(collections.find(c=>c.id==="series").items);
  const all=collections.find(c=>c.id==="all").items.filter(p=>series.has(p));
  const ids=all.map(p=>p.id), presetsById=new Map(all.map(p=>[p.id,p]));
  const key="prismatic-mix-v1";
  let doc=readMixDocument({format:mixFormat,order:[]},ids,true),warning="";
  try{
    const raw=localStorage.getItem(key);
    if(raw)doc=readMixDocument(JSON.parse(raw),ids,true);
  }catch{warning="Локальные настройки недоступны. Сохраните ZIP.";}
  const items=()=>doc.order.map(id=>presetsById.get(id));
  const dialog=$("mix"),order=$("mixOrder"),cards=$("mixCards");
  const count=()=>doc.order.length;
  const message=(text,warn=false)=>{
    $("mixStatus").textContent=text;
    $("mixStatus").classList.toggle("warn",warn);
  };
  function updateButton(){
    $("makeMix").textContent="Моя подборка"+(count()?" · "+count():"");
    for(const button of $("galleryGrid").querySelectorAll("[data-include]"))mark(button);
  }
  function mark(button){
    const id=button.dataset.include,selected=doc.order.includes(id);
    button.setAttribute("aria-pressed",selected);
    button.title=(selected?"Убрать из подборки":"Добавить в подборку")+" · "+presetsById.get(id).name;
    button.setAttribute("aria-label",button.title);
    button.textContent=selected?"✓":"+";
  }
  function persist(){
    updateButton();
    try{
      localStorage.setItem(key,JSON.stringify(doc));
      warning="";
    }catch{warning="Настройки только в этой вкладке. Сохраните ZIP.";}
    message(warning||"Сохранено в этом браузере",!!warning);
  }
  function changeOrder(ids,focusId,action){
    doc.order=ids;
    persist();
    renderOrder();
    if(focusId){
      const row=Array.from(order.children).find(li=>li.dataset.id===focusId);
      const button=row?.querySelector('[data-action="'+action+'"]:enabled')??row?.querySelector("button");
      button?.focus({preventScroll:true});
      row?.scrollIntoView({block:"nearest"});
    }
  }
  function toggle(id){
    const remove=doc.order.includes(id);
    changeOrder(remove?doc.order.filter(k=>k!==id):[...doc.order,id]);
    if(!remove)order.scrollTop=order.scrollHeight;
  }
  function move(id,to,action){
    const next=doc.order.slice(),from=next.indexOf(id);
    if(from<0 || to<0 || to>=count() || from===to)return;
    next.splice(from,1);
    next.splice(to,0,id);
    changeOrder(next,id,action);
  }
  function thumbnail(p){
    const img=new Image();
    img.src="Prismatic/assets/presets/"+p.id+".jpg";
    img.alt="";
    img.draggable=false;
    return img;
  }
  let moving;
  function renderOrder(){
    for(const card of cards.children){
      const i=doc.order.indexOf(card.dataset.id);
      card.dataset.rank=i<0?"+":i+1;
      card.setAttribute("aria-pressed",i>=0);
    }
    $("mixAll").disabled=count()===all.length;
    $("mixKeep").disabled=$("mixClear").disabled=$("saveMix").disabled=$("playMix").disabled=!count();
    $("mixEmpty").hidden=!!count();
    $("mixTotal").textContent="В подборке · "+count()+" / "+all.length;
    $("mixTiming").hidden=doc.cycle==="off" || count()<2;
    $("mixMode").disabled=count()<2;
    order.replaceChildren();
    items().forEach((p,i)=>{
      const li=document.createElement("li");
      li.dataset.id=p.id;
      li.append(thumbnail(p));
      li.draggable=true;
      li.ondragstart=e=>{moving=p.id;e.dataTransfer.setData("text/plain",p.id);};
      li.ondragend=()=>{moving=null;for(const row of order.children)row.classList.remove("drag-over");};
      li.ondragover=e=>{
        if(!moving)return;
        e.preventDefault();
        li.classList.add("drag-over");
      };
      li.ondragleave=()=>li.classList.remove("drag-over");
      li.ondrop=e=>{
        if(!moving)return;
        e.preventDefault();
        li.classList.remove("drag-over");
        move(moving,i,"edit");
        moving=null;
      };
      function button(action,label,hint,fn,disabled=false){
        const b=document.createElement("button");
        b.dataset.action=action;
        b.textContent=label;
        b.title=hint+" · "+p.name;
        b.setAttribute("aria-label",b.title);
        b.disabled=disabled;
        b.onclick=fn;
        li.append(b);
      }
      button("edit",p.name,"Настроить",()=>launch(p.id));
      button("up","↑","Выше",()=>move(p.id,i-1,"up"),i===0);
      button("down","↓","Ниже",()=>move(p.id,i+1,"down"),i===count()-1);
      button("remove","×","Убрать",()=>changeOrder(doc.order.filter(k=>k!==p.id),doc.order[i+1]??doc.order[i-1],"remove"));
      order.append(li);
    });
  }

  function load(){
    $("mixName").value=doc.name;
    $("mixMode").value=doc.cycle;
    $("mixSeconds").value=doc.duration;
    $("mixInterval").textContent=doc.duration+" с";
    $("mixFade").checked=doc.transition;
    renderOrder();
  }
  function show(){
    load();
    message(warning||"В ZIP войдут настройки выбранных сцен",!!warning);
    dialog.showModal();
  }
  function launch(id){
    if(!count())return;
    dialog.close();
    openPlayer(id);
  }
  for(const p of all){
    const button=document.createElement("button");
    button.append(thumbnail(p),p.name);
    button.dataset.id=p.id;
    button.onclick=()=>toggle(p.id);
    cards.append(button);
  }
  // Keep the active draft separate from named snapshots. Only selected
  // profiles belong to a copy. Editing a loaded copy never mutates the shelf.
  const shelfKey="prismatic-shelf-v1";
  let previous;
  function section(library){
    $("mixSelection").hidden=library;
    $("mixLibrary").hidden=!library;
    $("mixShelf").setAttribute("aria-pressed",library);
    $("mixBrowse").setAttribute("aria-pressed",!library);
    cards.closest("section").scrollTop=0;
    if(library)renderShelf();
  }
  function checkpoint(){
    previous=structuredClone(doc);
    $("mixUndo").hidden=false;
  }
  function replaceDraft(copy){
    checkpoint();
    const next=readMixDocument(copy,ids);
    for(const id of ids)if(!next.order.includes(id) && doc.profiles[id])next.profiles[id]=doc.profiles[id];
    doc=next;
    persist();
    load();
    section(false);
    message(warning||"Подборка загружена",!!warning);
  }
  $("mixUndo").onclick=()=>{
    if(!previous)return;
    doc=previous;
    previous=null;
    $("mixUndo").hidden=true;
    persist();
    load();
    section(false);
  };
  function snapshots(){
    const raw=JSON.parse(localStorage.getItem(shelfKey)??"[]");
    return raw.map(record=>readMixDocument(record,ids));
  }
  function storeShelf(list){
    localStorage.setItem(shelfKey,JSON.stringify(list));
    section(true);
  }
  function idea(name,order,duration,speed,period,spin,impulses){
    const profiles=Object.fromEntries(order.map((id,i)=>[id,{
      speed,spin:i%2?-spin:spin,markings:false,
      guide:{pilot:"scene",period,impulses}
    }]));
    return {format:mixFormat,name,order,duration,cycle:"ordered",transition:true,profiles};
  }
  const ideas=[
    idea("Ночная орбита",["ecliptic","undertow","lightguide","updraft"],120,9,38,1,false),
    idea("Механика удара",["clavier","ferro","nodes","exploded","quicksilver"],30,26,7,4,true),
    idea("Сквозь туман",["blind","overcity","dropout","decoy","suspend"],75,15,20,0,true)
  ];
  function renderShelf(){
    function row(copy,saved){
      const entry=document.createElement("article");
      const summary=document.createElement("div"),title=document.createElement("strong"),details=document.createElement("p");
      title.textContent=copy.name;
      details.textContent=copy.order.map(id=>presetsById.get(id).name).join(" · ");
      summary.append(title,details);
      const use=document.createElement("button");
      use.textContent="Открыть";
      use.className="button";
      use.setAttribute("aria-label","Открыть · "+copy.name);
      use.onclick=()=>replaceDraft(copy);
      entry.append(thumbnail(presetsById.get(copy.order[0])),summary,use);
      if(saved){
        const remove=document.createElement("button");
        remove.dataset.remove="";
        remove.textContent="×";
        remove.className="button";
        remove.setAttribute("aria-label","Удалить копию · "+copy.name);
        remove.onclick=()=>{
          if(!confirm("Удалить из библиотеки копию «"+copy.name+"»?"))return;
          try{
            storeShelf(snapshots().filter(item=>item.name!==copy.name));
            message("Копия удалена");
          }catch{message("Не удалось удалить копию",true);}
        };
        entry.append(remove);
      }
      return entry;
    }
    $("mixIdeas").replaceChildren(...ideas.map(item=>row(item,false)));
    $("mixCopies").replaceChildren();
    try{
      const list=snapshots();
      $("mixTip").hidden=!!list.length;
      $("mixCopies").append(...list.map(item=>row(item,true)));
    }catch{message("Библиотека недоступна. Скачайте ZIP.",true);}
  }
  $("mixKeep").onclick=()=>{
    if(!count())return;
    try{
      const list=snapshots();
      const copy=readMixDocument(doc,ids);
      const name=copy.name.trim()||items()[0].name+" · "+count();
      copy.name=name;
      if(list.some(item=>item.name===name) && !confirm("Обновить сохранённую копию «"+name+"»?"))return;
      storeShelf([copy,...list.filter(item=>item.name!==name)]);
      message("Копия сохранена в этом браузере");
    }catch{message("Не удалось сохранить копию. Скачайте ZIP.",true);}
  };
  $("mixBrowse").onclick=()=>section(false);
  $("mixShelf").onclick=()=>section(true);
  $("makeMix").onclick=show;
  $("closeMix").onclick=()=>dialog.close();
  $("mixAll").onclick=()=>changeOrder([...new Set([...doc.order,...ids])]);
  $("mixClear").onclick=()=>{
    checkpoint();
    changeOrder([]);
    message(warning||"Список очищен",!!warning);
  };
  $("mixName").oninput=e=>{doc.name=e.target.value;persist();};
  $("mixMode").onchange=e=>{doc.cycle=e.target.value;persist();renderOrder();};
  $("mixSeconds").oninput=e=>{
    doc.duration=+e.target.value;
    $("mixInterval").textContent=doc.duration+" с";
    persist();
  };
  $("mixFade").onchange=e=>{doc.transition=e.target.checked;persist();};
  $("playMix").onclick=()=>launch();
  $("saveMix").onclick=()=>{
    if(!count())return;
    try{
      const {blob,folder}=mixArchive(doc,items());
      const url=URL.createObjectURL(blob);
      download(url,folder+".zip");
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      message("ZIP готов. Распакуйте папку в projects/myprojects.");
    }catch(error){message("Сборка не удалась. "+error.message,true);}
  };
  $("openMix").onclick=()=>$("mixFile").click();
  $("mixFile").onchange=async e=>{
    const file=e.target.files[0];
    e.target.value="";
    if(!file)return;
    try{
      const next=readMixDocument(await readArchiveData(file,"playlist.json",4*1024*1024),ids);
      if((count() || next.order.some(id=>doc.profiles[id])) &&
        !confirm("Заменить подборку и настройки входящих в неё сцен данными из ZIP?"))return;
      replaceDraft(next);
    }catch(error){message("Не удалось открыть подборку. "+error.message,true);}
  };
  updateButton();
  return {
    items,show,
    addButton(id){
      const b=document.createElement("button");
      b.dataset.include=id;
      b.onclick=()=>toggle(id);
      mark(b);
      return b;
    },
    get settings(){return {cycle:doc.cycle,duration:doc.duration,transition:doc.transition};},
    get title(){return doc.name.trim()||"Моя подборка";},
    profile:id=>doc.profiles[id],
    save(id,values){
      if(!presetsById.has(id))return;
      if(values)doc.profiles[id]=mixProfile(values);
      else delete doc.profiles[id];
      persist();
    }
  };
}
