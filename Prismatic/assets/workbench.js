"use strict";

// Project the same triangles that go to the renderer. The nearest hit wins,
// so the open center of a ring remains available for selecting another part.
function partPicker(event,forced=-1) {
  const s = viewSettings(), w = art.clientWidth, h = art.clientHeight;
  const {span,wide,framing,yaw,pitch,roll} = flightView(w,h,time,s);
  const {cos,sin} = Math;
  const short = Math.min(w,h), zoom = .65+.007*s.zoom;
  const angle = (s.angle/100-.5)*1.8;
  const scale = short*zoom*span*framing/12;
  const rotate = (x,y,a) => [x*cos(a)-y*sin(a), x*sin(a)+y*cos(a)];
  const [mx,my] = brush.warpPoint(event.clientX/w,event.clientY/h);
  const [u,v] = rotate((mx-.5)*w-h*(s.x-50)*.008,
    (my-.5)*h-h*(s.y-50)*.007,angle);
  const cx = [16,17].includes(s.layout) ? .133*wide : 0;
  const cy = s.layout===20 ? span*.022 : .013*sin(time*.4)-(s.layout===16?.111:0);
  const px = (u-zoom*(short*cx+w*s.modelX/200))/scale;
  const py = -(v-zoom*(short*cy+h*s.modelY/200))/scale;
  function project(x,y,z) {
    [x,z]=rotate(x,z,yaw);
    [y,z]=rotate(y,z,pitch);
    [x,y]=rotate(x,y,roll);
    return [x-px,y-py,z];
  }
  let index=forced, depth=-Infinity;
  if(forced<0) s.parts.forEach((part,i) => {
    if (part.hidden) return;
    const data = part.asset ? meshLibrary.get(part.asset)?.vertices : flightMesh({...s,model:6,parts:[part]});
    if(!data) return;
    const stride=part.asset?11:7, t=part.asset && modelTransform(part);
    function vertex(j) {
      const x=data[j],y=data[j+1],z=data[j+2];
      return t?project(t[0]*x+t[4]*y+t[8]*z+t[12],t[1]*x+t[5]*y+t[9]*z+t[13],
        t[2]*x+t[6]*y+t[10]*z+t[14]):project(x,y,z);
    }
    for(let j=0;j<data.length;j+=3*stride) {
      const [x,y,z]=vertex(j), [a,b,c]=vertex(j+stride), [d,e,f]=vertex(j+2*stride);
      const det=(b-e)*(x-d)+(d-a)*(y-e);
      if(Math.abs(det)<1e-9) continue;
      const l=((e-b)*d+(a-d)*e)/det, m=((y-e)*d-(x-d)*e)/det;
      if(l<0 || m<0 || l+m>1) continue;
      const hit=l*z+m*c+(1-l-m)*f;
      if(hit>depth) { depth=hit; index=i; }
    }
  });
  if(index<0) return null;
  const p=state.parts[index];
  return {index, move(clientX,clientY) {
    const [tx,ty]=brush.warpPoint(clientX/w,clientY/h);
    const dx=(tx-mx)*w, dy=(ty-my)*h;
    let [x,y]=rotate(dx*10/scale,dy*10/scale,angle);
    [x,y]=rotate(x,-y,-roll);
    let z;
    [y,z]=rotate(y,0,-pitch);
    [x,z]=rotate(x,z,-yaw);
    return {x:p.x+x, y:p.y+y, z:p.z+z};
  }};
}

function createWorkbench() {
  let recording=false, stroke;
  let selected=-1, mode=0, signature, changing=false;
  const past=[], future=[];
  const keys=Object.keys(partRanges);
  const icons=[
    "M3 8l9-5 9 5v9l-9 5-9-5z M3 8l9 5 9-5 M12 13v9",
    "M2 17L21 4l-3 13-7-2-4 5z M2 17l9-2 10-11",
    "M12 2a10 10 0 1 0 .01 0 M12 6a6 6 0 1 0 .01 0",
    "M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6",
    "M2 6h20v12H2z M2 12h20 M9 6v12 M15 6v12",
    "M4 7h8l8-4v18l-8-4H4z M8 7v10 M12 7v10 M17 5v14",
  ];
  const snapshot = () => ({parts:state.parts, model:state.model, selected});
  function reset() {
    recording=false;
    past.length=future.length=0;
    selected=-1;
    changing=false;
  }
  function checkpoint() {
    past.push(snapshot());
    if(past.length>50) past.shift();
    future.length=0;
  }
  function undo(from,to) {
    if(!from.length) return;
    to.push(snapshot());
    const item=from.pop();
    selected=item.selected;
    updateSettings({parts:item.parts, model:item.model});
  }
  function edit(patch,i=selected) {
    updateSettings({parts:state.parts.map((p,j)=>j===i?{...p,...patch}:p),
      ...(patch.motion && !patch.motion.paused?{animate:true}:{})});
  }
  function add(...items) {
    const parts=[...state.parts,...items];
    if(parts.length>partLimit) return notify("Максимум 48 объектов в сцене");
    try { checkModelBudget(parts,meshLibrary); }
    catch(error) { return notify(error.message); }
    checkpoint();
    selected=parts.length-1;
    updateSettings({parts, model:flightModel(state)?state.model:6});
    $("partList").lastElementChild.scrollIntoView({block:"nearest"});
  }
  async function importFiles(files,replace=-1) {
    if(!files.length || $("importModels").disabled) return;
    $("partsTab").click();
    if(state.layout>20) return notify("Сначала выберите фон или откройте пустую сцену во вкладке 3D.");
    if(replace<0 && files.length+state.parts.length>partLimit) return notify("Максимум 48 объектов в сцене");
    $("importModels").disabled=$("insertShip").disabled=$("replaceModel").disabled=true;
    const initial=state.parts, layout=state.layout;
    const records=new Map(), additions=[];
    const occupied=!!flightModel(state);
    const cols=Math.ceil(Math.sqrt(files.length)),rows=Math.ceil(files.length/cols);
    const step=Math.min(48,96/cols, (occupied?44:78)/rows);
    try {
      for(const [i,file] of files.entries()) {
        $("importModels").textContent="Загрузка "+(i+1)+" / "+files.length;
        const asset=crypto.randomUUID();
        records.set(asset,await prepareAsset(await readModel(file)));
        const row=Math.floor(i/cols), count=Math.min(cols,files.length-row*cols);
        const x=(i%cols-(count-1)/2)*step;
        const y=((rows-1)/2-row)*step;
        const part={asset,kind:6,name:file.name,mat:-1,w:step*(occupied?.7:.95),x,y,z:0};
        if(replace>=0) {
          Object.assign(part,initial[replace],{asset,name:file.name});
        } else if(occupied) {
          part.y+=initial.length%2?-24:24;
          part.z=14;
          if(files.length===1) {
            const slots=[24,-24,0,38,-38].flatMap(y=>[0,32,-32,16,-16,44,-44].map(x=>({x,y})));
            const free=slots.find(pos=>(pos.x||pos.y) && initial.every(p=>p.hidden ||
              Math.hypot(p.x-pos.x,p.y-pos.y)>Math.min(22,(part.w+p.w)/2)));
            if(free) Object.assign(part,free);
          }
        }
        additions.push(part);
        checkModelBudget([...initial.filter((_,j)=>j!==replace),...additions],new Map([...meshLibrary,...records]));
      }
      if(initial!==state.parts || layout!==state.layout) throw Error("Сцена изменилась. Повторите импорт.");
      await storeModels(records);
      if(initial!==state.parts || layout!==state.layout) throw Error("Сцена изменилась. Повторите импорт.");
      if(replace<0) add(...additions);
      else {
        checkpoint();
        selected=replace;
        edit(additions[0]);
      }
    } catch(error) { notify(error.message); }
    finally {
      $("importModels").disabled=$("insertShip").disabled=$("replaceModel").disabled=false;
      $("importModels").textContent="＋ Импорт 3D";
    }
  }
  $("importModels").onclick=()=>$("modelFiles").click();
  $("replaceModel").onclick=()=>$("replacementFile").click();
  $("replacementFile").onchange=e=>{
    const file=e.target.files[0];
    e.target.value="";
    if(file && state.parts[selected]?.asset) importFiles([file],selected);
  };
  $("modelFiles").onchange=e=>{
    const files=Array.from(e.target.files);
    e.target.value="";
    importFiles(files);
  };
  for(let i=2;i<=5;i++) $("insertShip").add(new Option(modelNames[i],i));
  $("insertShip").onchange=e=>{
    const model=Number(e.target.value);
    e.target.value="";
    if(!model) return;
    const blob=flightGLB({...base,c4:state.c4,layout:20,model});
    importFiles([new File([blob],modelNames[model]+".glb")]);
  };
  document.addEventListener("dragover",e=>{
    if(e.dataTransfer.types.includes("Files")) e.preventDefault();
  });
  document.addEventListener("drop",e=>{
    if(!e.dataTransfer.files.length) return;
    e.preventDefault();
    if($("panel").hidden) $("openPanel").click();
    importFiles(Array.from(e.dataTransfer.files));
  });
  function remove() {
    if(!state.parts[selected]) return;
    checkpoint();
    const parts=state.parts.filter((_,i)=>i!==selected);
    selected=Math.min(selected,parts.length-1);
    updateSettings({parts});
  }
  function sync() {
    dirty=true;
    const parts=state.parts;
    $("partsUnavailable").hidden=state.layout<=20;
    $("workbench").hidden=state.layout>20;
    if(!parts[selected]) selected=parts.length-1;
    const current=parts[selected];
    $("replaceModel").hidden=!current?.asset;
    $("partCount").textContent="Объекты · "+parts.length;
    $("undoPart").disabled=!past.length;
    $("redoPart").disabled=!future.length;
    $("partInspector").hidden=!current;
    $("partHint").textContent = state.model===1 && parts.length
      ? "Модель скрыта. В «Сцене» выберите корпус или «Только мои детали»."
      : current ? "Тяните объект, чтобы переместить его. Тяните фон, чтобы повернуть всю сборку."
      : "Выберите форму выше. Детали можно добавлять к кораблю или соединять между собой.";
    const next=JSON.stringify(parts.map(p=>[p.kind,p.mat,p.hidden,p.name,!!p.motion&&!p.motion.paused]));
    if(signature!==next) {
      signature=next;
      $("partList").replaceChildren();
      parts.forEach((p,i)=>{
        const row=document.createElement("div");
        const item=document.createElement("button"), toggle=document.createElement("button");
        item.textContent=(i+1)+" · "+(p.name||partNames[p.kind])+(p.mat===-1?"":"  /  "+partMaterials[p.mat]);
        if(p.motion&&!p.motion.paused) item.textContent="▶ "+item.textContent;
        item.title=item.textContent;
        item.onclick=()=>{selected=i; sync();};
        toggle.textContent=p.hidden?"Показать":"Скрыть";
        toggle.onclick=()=>{checkpoint();edit({hidden:!p.hidden},i);};
        row.append(item,toggle);
        $("partList").append(row);
      });
    }
    for(const [i,row] of Array.from($("partList").children).entries())
      row.firstChild.setAttribute("aria-pressed",i===selected);
    if(!current) { recording=false; return; }
    const motion=current.motion??normalizeMotion();
    $("pathType").selectedIndex=motion.path;
    $("playMotion").textContent=state.animate?"Пауза всем":"Пуск всем";
    $("muteMotion").textContent=motion.paused?"Включить":"Отключить";
    $("muteMotion").disabled=$("clearMotion").disabled=!current.motion;
    $("drawPath").textContent=recording?"Отмена":"Нарисовать";
    $("pathHint").textContent=recording?"Зажмите кнопку мыши и нарисуйте петлю от модели. Esc — отмена.":
      motion.path?"Цикл при скорости сцены 20. Фаза задаёт стартовую точку.":"Выберите путь или задайте только вращение.";
    for(const key of Object.keys(motionRanges)) {
      const id="motion-"+key;
      $(id).parentElement.hidden=key.startsWith("d")?(!motion.path||motion.path===4):!key.startsWith("v")&&!motion.path;
      syncSlider(id,motion[key]);
    }
    sourceMaterial.disabled=sourceMaterial.hidden=!current.asset;
    $("partMat").value=current.mat;
    $("part-w").parentElement.querySelector("label").textContent=current.asset?"Масштаб":partRanges.w[0];
    keys.forEach((key,i)=>{
      $("part-"+key).parentElement.hidden=Math.floor(i/3)!==mode || !!current.asset && ["h","d"].includes(key);
      syncSlider("part-"+key,current[key]);
    });
  }
  function motionEdit(patch) {
    edit({motion:{...(state.parts[selected].motion??normalizeMotion()),...patch}});
  }
  $("pathType").onchange=e=>{checkpoint();motionEdit({path:e.target.selectedIndex});};
  $("playMotion").onclick=()=>updateSettings({animate:!state.animate});
  $("muteMotion").onclick=()=>{checkpoint();motionEdit({paused:!state.parts[selected].motion.paused});};
  $("clearMotion").onclick=()=>{checkpoint();recording=false;edit({motion:null});};
  $("drawPath").onclick=()=>{recording=!recording;sync();};
  for(const [key,range] of Object.entries(motionRanges)) {
    const id="motion-"+key;
    addSlider($(key.startsWith("v")?"spinControls":"pathControls"),id,range,range[3],value=>{
      if(!changing) checkpoint();
      changing=true;
      motionEdit({[key]:value});
    });
    $(id).onchange=()=>{changing=false;};
  }
  partNames.forEach((name,kind)=>{
    const button=document.createElement("button");
    button.className="button";
    button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[kind]+'"/></svg>';
    button.append(name);
    button.onclick=()=>{
      const [w,h,d]=[[32,12,12],[32,19,6],[5,42,42],[30,16,16],[32,18,2],[16,16,16]][kind];
      const n=state.parts.length;
      add({kind,w,h,d,x:(n%4)*5,y:n?10:0,z:flightModel(state)&&flightModel(state)!==6?18:0,
        mat:[2,3,3,1,1,1][kind],ry:kind===2?-50:0});
    };
    $("primitives").append(button);
  });
  const sourceMaterial=new Option("Из файла",-1);
  $("partMat").add(sourceMaterial);
  partMaterials.forEach((name,i)=>$("partMat").add(new Option(name,i)));
  $("partMat").onchange=e=>{checkpoint(); edit({mat:Number(e.target.value)});};
  $("copyPart").onclick=()=>{
    const p=state.parts[selected];
    add({...p,x:p.x+(p.x>44?-6:6),y:p.y+(p.y>44?-6:6),hidden:false});
  };
  $("mirrorPart").onclick=()=>{
    const p=state.parts[selected];
    add({...p,z:-p.z,rx:-p.rx,ry:-p.ry,flip:!p.flip,hidden:false});
    if(!p.z && !p.ry && !p.rx) notify("Копия на той же оси. Сдвиньте её по Z.");
  };
  for(const [id,yaw,pitch] of [["partFront",0,0],["partTop",0,90],["partIso",-30,24]]) {
    $(id).onclick=()=>{
      time=0;
      updateSettings({yaw,pitch,roll:state.layout===17?-10:-1,spin:0,animate:false});
    };
  }
  $("deletePart").onclick=remove;
  $("undoPart").onclick=()=>undo(past,future);
  $("redoPart").onclick=()=>undo(future,past);
  const modes=Array.from($("partModes").children);
  modes.forEach((button,i)=>{
    button.setAttribute("aria-pressed",i===mode);
    button.onclick=()=>{
      mode=i;
      modes.forEach(b=>b.setAttribute("aria-pressed",b===button));
      sync();
    };
  });
  for(const key of keys) {
    addSlider($("partControls"),"part-"+key,partRanges[key],0,value=>{
      if(!changing) checkpoint();
      changing=true;
      edit({[key]:value});
    });
    $("part-"+key).onchange=()=>{changing=false;};
  }
  window.addEventListener("keydown",e=>{
    if(e.key==="Escape" && recording) { recording=false;sync(); }
    if($("partsPanel").hidden || e.target.matches('input[type="text"],textarea')) return;
    if((e.ctrlKey || e.metaKey) && e.code==="KeyZ") {
      e.preventDefault();
      (e.shiftKey?$("redoPart"):$("undoPart")).click();
    }
    if(e.key==="Delete") remove();
  });
  let drag;
  art.addEventListener("pointerdown",e=>{
    if($("partsPanel").hidden || !flightModel(state) || drag || e.shiftKey || e.altKey || e.button!==0) return;
    const hit=partPicker(e,recording?selected:-1);
    if(!hit) return;
    e.stopImmediatePropagation();
    selected=hit.index;
    if(state.spin) updateSettings({spin:0});
    sync();
    $("partList").children[selected].scrollIntoView({block:"nearest"});
    drag={id:e.pointerId,hit};
    if(recording) {
      const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      svg.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:20";
      const line=document.createElementNS(svg.namespaceURI,"polyline");
      line.setAttribute("style","fill:none;stroke:#b7adff;stroke-width:3;stroke-linecap:round");
      svg.append(line);
      document.body.append(svg);
      stroke={svg,line,points:[[0,0,0]],pixels:[[e.clientX,e.clientY]],base:state.parts[selected]};
    }
    art.setPointerCapture(e.pointerId);
  });
  art.addEventListener("pointermove",e=>{
    if(drag?.id!==e.pointerId) return;
    if(stroke) {
      const [x,y]=stroke.pixels.at(-1);
      if(Math.hypot(x-e.clientX,y-e.clientY)<4) return;
      stroke.pixels.push([e.clientX,e.clientY]);
      stroke.line.setAttribute("points",stroke.pixels.join(" "));
      const pos=drag.hit.move(e.clientX,e.clientY);
      stroke.points.push(["x","y","z"].map(k=>Math.max(-100,Math.min(100,pos[k]-stroke.base[k]))));
      return;
    }
    if(!drag.changed) checkpoint();
    drag.changed=true;
    edit(drag.hit.move(e.clientX,e.clientY));
  });
  art.addEventListener("lostpointercapture",()=>{
    drag=null;
    if(!stroke) return;
    const {svg,points,base}=stroke;
    svg.remove();
    stroke=null;
    if(recording && state.parts[selected]===base && points.length>2) {
      const count=Math.min(64,points.length);
      checkpoint();
      motionEdit({path:4,paused:false,points:Array.from({length:count},(_,i)=>
        points[Math.round(i*(points.length-1)/(count-1))])});
    }
    recording=false;
    sync();
  });
  return {sync,reset,get selected(){return selected;}};
}
