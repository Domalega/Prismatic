const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url");
// Optional --archives also refreshes the packaged player and each gallery
// download. Preserve the editable scene, folder, and original preview bytes.
async function buildArchives(page,root,dir,options,portable){
  const Zip=require("jszip");
  const output=path.dirname(dir);
  const bundle=new Zip();
  // The working copy keeps its listing. The portable ZIP can safely
  // coexist with it in myprojects and has no Workshop association.
  const folderName=path.basename(dir)+" Interactive/";
  bundle.file(folderName+"project.json",JSON.stringify(portable.project,null,2),{createFolders:false});
  bundle.file(folderName+"scene.js",portable.code,{createFolders:false});
  bundle.file(folderName+"index.html",fs.readFileSync(path.join(dir,"index.html")),{createFolders:false});
  bundle.file(folderName+"preview.jpg",Buffer.from(portable.cover.split(",")[1],"base64"),{createFolders:false});
  const pending=new Map();
  pending.set(path.join(output,"signal-02.zip"),await bundle.generateAsync({type:"nodebuffer",compression:"DEFLATE"}));
  await page.goto(pathToFileURL(path.join(root,"index.html")).href);
  const testPage=await page.context().browser().newPage({viewport:{width:720,height:405}});
  const errors=[];
  testPage.on("pageerror",e=>errors.push(e.message));
  for(const {value:id} of options){
    const file=path.join(output,id+".zip");
    const zip=await Zip.loadAsync(fs.readFileSync(file),{checkCRC32:true});
    const source=zip.file(/\/scene\.json$/)[0];
    const scene=JSON.parse(await source.async("string"));
    const folder=source.name.slice(0,-"scene.json".length);
    const {project,code}=await page.evaluate(({scene,id})=>{
      if(scene.settings.layout!==presets.find(p=>p.id===id).settings.layout)throw Error(id);
      const project=sceneProject(scene.name,scene.settings);
      return {project,code:sceneScript(project,scene)};
    },{scene,id});
    zip.file(folder+"project.json",JSON.stringify(project,null,2),{createFolders:false});
    zip.file(folder+"scene.js",code,{createFolders:false});
    const bytes=await zip.generateAsync({type:"nodebuffer",compression:"STORE"});
    const packed=await Zip.loadAsync(bytes,{checkCRC32:true});
    const html=await packed.file(folder+"index.html").async("string");
    await testPage.goto("about:blank");
    await testPage.setContent(html.replace('<script src="scene.js"></script>',""));
    await testPage.addScriptTag({content:await packed.file(folder+"scene.js").async("string")});
    await testPage.mouse.click(360,165);
    await testPage.evaluate(async id=>{
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if(!signalInput.sample(.05,state)?.cursor[3] || renderer.gl.getError() || !$("error").hidden)
        throw Error(id+" "+$("error").textContent);
    },id);
    if(errors.length)throw Error(errors.join(", "));
    pending.set(file,bytes);
  }
  await testPage.close();
  for(const [file,bytes] of pending)fs.writeFileSync(file,bytes);
  console.log("Built",pending.size,"ZIPs");
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const page=await browser.newPage({viewport:{width:960,height:540}});
    const root=path.resolve(__dirname,"..");
    const dir=path.join(root,"wallpapers","Prismatic - Signal 02");
    const open=file=>page.goto(pathToFileURL(file).href);
    await open(path.join(root,"index.html"));
    const {project,code,cover,portable}=await page.evaluate(()=>{
      const series=collections.find(g=>g.id==="series").items.map(({id,name,settings})=>({
        id,name,settings:{...base,...settings,density:95,grain:Math.round(settings.grain*1.55),animate:true,autoRandom:false,fps:60}
      }));
      const scenes=series.filter(p=>isSignal(p.settings.layout) || isStudy(p.settings.layout));
      const project={title:"Prismatic // Marathon #2",type:"web",file:"index.html",preview:"preview.jpg",
        contentrating:"Everyone",tags:["Sci-Fi","Game"],
        description:`Снег летит вверх. В тишине раскрывается корпус корабля. Сигнал повторяется.

[b]PRISMATIC // MARATHON #2[/b]
12 интерактивных сцен в одних обоях. Выберите «Линьку», «Петлю памяти» или «Узлы тишины» и поверните объект, чтобы рассмотреть его с другой стороны.

[b]Управление[/b]
Ведите курсор, чтобы притянуть ртуть, раскрыть корпус или выбрать высоту среза. Щёлкните для форсажа, перемотки ленты или волны на воде.
Потяните с зажатой левой кнопкой, чтобы повернуть модель. Двойной щелчок вернёт исходный ракурс. Реакцию на курсор и вращение можно отключить отдельно.

[b]Настройки[/b]
29 палитр и собственные цвета. Настройте зерно, износ поверхности, яркость, маркировку, скорость анимации и вращение.
Для автоматического движения выберите «Авторский путь». Включите смену сцен по порядку или в случайной последовательности. При желании включите «Реакцию на звук». В тишине обычная анимация продолжается.

Неофициальная фанатская работа по мотивам Marathon.`,
        general:{supportsaudioprocessing:true,properties:{
          ...signalProperties(),
          ...playlistProperties(),
          scene:{type:"combo",text:"Сцена",value:scenes[0].id,order:0,
          options:scenes.map(p=>({label:p.name,value:p.id}))}}}};
      const props=project.general.properties;
      props.palette={type:"combo",text:"Цветовая схема",order:1,value:"original",options:[
        {label:"Исходная палитра сцены",value:"original"},{label:"Свои цвета",value:"custom"},
        ...Object.entries(paletteNames).map(([value,label])=>({value,label}))]};
      let order=2;
      function slider(key,label,auto=false){
        const [name,min,max]=ranges[key];
        const initial=auto?min-1:scenes[0].settings[key];
        props[key.toLowerCase()]={type:"slider",text:label||name,
          min:auto?initial:min,max,value:initial,precision:0,order:order++};
      }
      slider("dirt",null,true);
      slider("grain",null,true);
      slider("brightness");
      props.monochrome={type:"bool",text:"Чёрно-белый режим",value:false,order:order++};
      for(const [key,text] of Object.entries(colors)){
        props["custom"+key]={type:"color",text,value:rgb(colorValues(palettes.Ash)[key]).join(" "),
          condition:"palette.value == 'custom'",order:order++};
      }
      slider("speed");
      slider("spin");
      props.markings={type:"bool",text:"Надписи и маркировка",value:true,order:order++};
      slider("markSeed","Вариант надписей",true);
      slider("markCount","Количество блоков");
      slider("markSize","Размер надписей");
      slider("markOpacity","Непрозрачность надписей");
      const start={settings:scenes[0].settings,time:0,orbit:0,warp:"",layers:[]};
      const code=sceneScript(project,start,scenes);
      const portable={project:structuredClone(project)};
      portable.project.title="Prismatic // Сигнал 02 · Интерактив";
      portable.project.description=project.description.replace("[b]PRISMATIC // MARATHON #2[/b]","[b]СИГНАЛ 02 + ТАУ КИТА[/b]")
        .replace("12 интерактивных","16 интерактивных")
        .replace("Потяните с зажатой","Удерживайте кнопку для усиления эффекта. Отпустите для запуска.\nПотяните с зажатой");
      portable.project.general.properties.scene.options=series.map(p=>({label:p.name,value:p.id}));
      portable.code=sceneScript(portable.project,start,series);
      const canvas=document.createElement("canvas");
      canvas.width=canvas.height=1024;
      const c=canvas.getContext("2d"), artboard=document.createElement("canvas");
      const render=createRenderer(artboard,createBrush(artboard,false,()=>{}));
      render.draw(1024,1024,1.2,{...scenes.find(p=>p.id==="moult").settings,modelX:0,modelY:0,modelScale:93});
      c.drawImage(artboard,0,0);
      const fade=c.createLinearGradient(0,0,0,1024);
      for(const [at,color] of [[0,"#090509ee"],[.26,"#09050900"],[.63,"#09050900"],[1,"#090509ff"]])fade.addColorStop(at,color);
      c.fillStyle=fade;c.fillRect(0,0,1024,1024);
      c.fillStyle="#e1ff16";c.fillRect(50,50,52,52);
      c.font="bold 44px Arial";c.fillText("PRISMATIC  //  02",126,93);
      c.font="bold 31px Consolas";c.fillText("12 SCENES",815,89);
      c.fillStyle="#fffbe9";c.font="1000 171px Arial Black,Arial";c.fillText("MARATHON",40,919,944);
      c.fillStyle="#e1ff16";c.fillRect(51,952,735,13);
      for(let x=805;x<976;x+=9)c.fillRect(x,949,x%4+2,20);
      const cover=canvas.toDataURL("image/jpeg",.94);
      // The unlinked edition has its own contact sheet in the WE library.
      c.fillStyle="#0a0a11";c.fillRect(0,0,1024,1024);
      for(const [i,id,t] of [[0,"quicksilver",5],[1,"undertow",.1],[2,"nodes",3.3]]){
        const preset=series.find(p=>p.id===id);
        render.draw(680,1024,t,{...preset.settings,modelX:0,modelY:0});
        c.drawImage(artboard,174,88,332,848,6+i*340,88,332,848);
      }
      render.dispose();
      c.fillStyle="#caff16";c.fillRect(0,0,1024,88);
      c.fillStyle="#0a0a11";c.font="900 45px Arial Black,Arial";
      c.fillText("PRISMATIC",30,61);
      c.font="bold 34px Consolas";c.fillText("INTERACTIVE / 16",674,56,320);
      c.fillStyle="#fff";c.font="900 108px Arial Black,Arial";
      c.fillText("SIGNAL",25,906);
      c.fillStyle="#caff16";c.fillText("02",480,906);
      c.font="bold 34px Consolas";c.fillText("SIGNAL 02   +   TAU CETI",29,995);
      for(let x=753;x<995;x+=8)c.fillRect(x,960,2+(x%7)%5,35);
      portable.cover=canvas.toDataURL("image/jpeg",.94);
      return {project,code,portable,cover};
    });
    fs.mkdirSync(dir,{recursive:true});
    const metadata=path.join(dir,"project.json");
    if(fs.existsSync(metadata)){
      const {workshopid}=JSON.parse(fs.readFileSync(metadata,"utf8"));
      if(workshopid)project.workshopid=workshopid;
    }
    fs.writeFileSync(path.join(dir,"preview.jpg"),Buffer.from(cover.split(",")[1],"base64"));
    fs.writeFileSync(path.join(dir,"project.json"),JSON.stringify(project,null,2));
    fs.writeFileSync(path.join(dir,"scene.js"),code);
    fs.writeFileSync(path.join(dir,"index.html"),'<!doctype html><html lang="ru"><meta charset="utf-8"><style>body{margin:0;overflow:hidden;background:#08080b;color:white}canvas{position:absolute;inset:0;width:100%;height:100%}#error{position:relative}</style><canvas id="art"></canvas><canvas id="graphics"></canvas><div id="error" hidden></div><script src="scene.js"></script></html>');
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await open(path.join(dir,"index.html"));
    const options=project.general.properties.scene.options;
    for(const {value,label} of [...options,options[0]]){
      await page.evaluate(async value=>{
        wallpaperPropertyListener.applyUserProperties({scene:{value}});
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        if(!document.getElementById("error").hidden||renderer.gl.getError()||state.layout!==signalScenes.find(s=>s.id===value).settings.layout)
          throw Error(value+" "+document.getElementById("error").textContent);
      },value);
      await page.evaluate(async value=>{
        const set=entries=>wallpaperPropertyListener.applyUserProperties(
          Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,{value:v}])));
        const original=signalScenes.find(s=>s.id===value).settings;
        const check=(ok,name)=>{if(!ok)throw Error(value+" "+name);};
        const frameDone=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        if(value!==signalScenes[0].id)check(state.dirt===0 && state.grain===84 && state.bg===signalPalettes.Ice.bg,"carry");
        wallpaperPropertyListener.applyUserProperties({...project.general.properties,scene:{value}});
        for(const k of ["grain","dirt","spin","speed","brightness","markSeed","markCount","markSize","markOpacity",...Object.keys(colors)])
          check(state[k]===original[k],"defaults "+k);
        const snapshot=changes=>{
          set(changes);
          renderer.draw(960,540,2,state);
          return art.toDataURL();
        };
        const clean=snapshot({dirt:0,grain:0});
        check(snapshot({dirt:100})!==clean,"dirt image");
        check(snapshot({dirt:0,grain:100})!==clean,"grain image");
        check(snapshot({grain:0,palette:"Ice"})!==clean,"palette image");
        for(const [palette,scheme] of Object.entries(signalPalettes)){
          set({palette});
          check(Object.keys(colors).every(k=>state[k]===scheme[k] && /^#[0-9a-f]{6}$/i.test(state[k])),palette);
        }
        set({palette:"custom",custombg:"0.5 0 1",customc4:"0 1 0",dirt:100,grain:0,markings:false});
        check(state.bg==="#8000ff" && state.c4==="#00ff00" && state.dirt===100 && !state.grain && !state.markings,"custom");
        await frameDone();
        set({palette:"Ice",dirt:0,grain:84,markings:true,markseed:42});
        await frameDone();
        check(state.markSeed===42 && $("error").hidden && !renderer.gl.getError(),"render");
      },value);
      const pose=()=>page.evaluate(()=>[state.yaw,state.pitch]);
      const initial=await pose();
      await page.mouse.move(400,220);
      await page.mouse.down();
      await page.mouse.move(535,310,{steps:4});
      await page.mouse.up();
      const rotated=await pose();
      if(rotated[0]!==initial[0]+45 || rotated[1]!==initial[1]+30)throw Error(value+" drag "+rotated);
      await page.mouse.dblclick(500,250);
      if(String(await pose())!==String(initial))throw Error(value+" reset");
      if(errors.length)throw Error(errors.join(", "));
      console.log(value,label);
    }
    if(process.argv.includes("--archives"))
      await buildArchives(page,root,dir,portable.project.general.properties.scene.options,portable);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
