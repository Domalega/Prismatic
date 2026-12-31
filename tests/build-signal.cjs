const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url");
// Optional --archives also refreshes the packaged player and each gallery
// download. Preserve the editable scene, folder, and original preview bytes.
async function buildArchives(page,root,dir,options,portable){
  const Zip=require("jszip");
  const output=path.join(root,"wallpapers");
  const bundle=new Zip();
  // The working copy keeps its listing. The portable ZIP can safely
  // coexist with it in myprojects and has no Workshop association.
  const folderName=path.basename(dir)+" Interactive/";
  bundle.file(folderName+"project.json",JSON.stringify(portable.project,null,2),{createFolders:false});
  bundle.file(folderName+"scene.js",portable.code,{createFolders:false});
  bundle.file(folderName+"index.html",fs.readFileSync(path.join(dir,"index.html"),"utf8").replace('lang="en"','lang="ru"'),{createFolders:false});
  bundle.file(folderName+"preview.jpg",Buffer.from(portable.cover.split(",")[1],"base64"),{createFolders:false});
  const pending=new Map();
  pending.set(path.join(output,"signal-02.zip"),await bundle.generateAsync({type:"nodebuffer",compression:"DEFLATE"}));
  await page.goto(pathToFileURL(path.join(root,"index.html")).href);
  const testPage=await page.context().browser().newPage({viewport:{width:720,height:405}});
  const errors=[];
  testPage.on("pageerror",e=>errors.push(e.message));
  for(const {value:id} of options){
    const file=path.join(output,id+".zip");
    const snapshot={lightguide:2,ferro:2,ecliptic:5.7,clavier:6}[id];
    if(snapshot!==undefined){
      const {still,thumb,bytes}=await page.evaluate(async({id,t})=>{
        const preset=presets.find(p=>p.id===id);
        const state=mixSettings(preset);
        const canvas=document.createElement("canvas");
        const render=createRenderer(canvas,brush);
        let still,thumb;
        try{
          render.draw(1920,1080,t,state);
          if(render.gl.getError())throw Error("Render error "+id);
          still=canvas.toDataURL("image/jpeg",.95);
          const small=document.createElement("canvas");
          small.width=480;small.height=270;
          const ctx=small.getContext("2d");
          ctx.imageSmoothingQuality="high";
          ctx.drawImage(canvas,0,0,480,270);
          thumb=small.toDataURL("image/jpeg",.94);
        }finally{render.dispose();}
        const {blob}=wallpaperArchive(preset.name,{state,time:t,orbit:0,brush,graphics});
        const bytes=await new Promise(resolve=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(reader.result);
          reader.readAsDataURL(blob);
        });
        return {still,thumb,bytes};
      },{id,t:snapshot});
      const fromURL=data=>Buffer.from(data.split(",")[1],"base64");
      pending.set(file,fromURL(bytes));
      pending.set(path.join(output,id+".jpg"),fromURL(still));
      pending.set(path.join(root,"Prismatic","assets","presets",id+".jpg"),fromURL(thumb));
    }
    const zip=await Zip.loadAsync(pending.get(file)??fs.readFileSync(file),{checkCRC32:true});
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
  console.log("Built",options.length+1,"ZIPs");
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try {
    const page=await browser.newPage({viewport:{width:960,height:540}});
    const root=path.resolve(__dirname,"..");
    // Building the public downloads must leave the author's linked project alone.
    const parent=process.argv.includes("--archives")?
      fs.mkdtempSync(path.join(require("node:os").tmpdir(),"prismatic-build-")):path.join(root,"wallpapers");
    const dir=path.join(parent,"Prismatic - Signal 02");
    const open=file=>page.goto(pathToFileURL(file).href);
    await open(path.join(root,"index.html"));
    const {project,code,cover,portable}=await page.evaluate(()=>{
      const series=collections.find(g=>g.id==="series").items.map(({id,name,settings})=>({
        id,name,settings:{...base,...settings,density:95,grain:Math.round(settings.grain*1.55),animate:true,autoRandom:false,fps:60}
      }));
      const project=seriesProject(series);
      const props=project.general.properties;
      const start={settings:series[0].settings,time:0,orbit:0,warp:"",layers:[]};
      const portable={project:structuredClone(project)};
      portable.project.title="Prismatic // Сигнал 02 · Интерактив";
      portable.code=sceneScript(portable.project,start,series);
      project.title=`Prismatic // Signal 02 — ${series.length} Interactive Scenes`;
      project.description=`Draw a trail through liquid metal in Quicksilver, steer the moon over the water in Undertow, or send a ripple through Suspension. Each of the ${series.length} scenes responds differently to your mouse.

[b]Controls[/b]
Move the pointer to guide the scene. Click for a pulse, or hold still and release for a stronger effect. Drag to rotate the model. Double-click to reset the view.

[b]Playback[/b]
Choose one scene, cycle through the collection in order, or shuffle without repeats. Enable the built-in motion path for hands-free playback. Moving the mouse takes control again.

[b]Appearance and sound[/b]
Choose from 29 palettes or mix your own colors. Adjust grain, surface wear, brightness, labels and rotation. Audio response is optional and off by default. No music is included.`;
      project.tags=["Sci-Fi","Abstract"];
      const labels={
        reactive:"Mouse interaction",response:"Response strength (%)",linger:"Return delay (s)",
        soundmotion:"Audio response",soundgain:"Audio sensitivity (%)",dragrotate:"Drag to rotate",
        sensitivity:"Rotation sensitivity (%)",pilot:"Idle motion",period:"Motion cycle (s)",
        impulses:"Pulses along the path",cycle:"Scene order",duration:"Time per scene (s)",
        transition:"Fade between scenes",scene:"Scene",palette:"Color palette",dirt:"Surface wear",
        grain:"Film grain",brightness:"Brightness",monochrome:"Monochrome",custombg:"Background",
        speed:"Animation speed",spin:"Auto rotation (°/s)",markings:"Labels and markings",
        markseed:"Label variation",markcount:"Label count",marksize:"Label size",markopacity:"Label opacity"
      };
      const names={pole:"Pole Position",overcity:"City Above",moult:"Molting",quicksilver:"Quicksilver",
        updraft:"Updraft",exploded:"Exploded View",blind:"Blind Landing",tomogram:"Tomogram",
        blindspot:"Blind Spot",feedback:"Feedback Loop",nodes:"Nodes of Silence",suspend:"Suspension",
        dropout:"Signal Loss",undertow:"Undertow",decoy:"Decoy",bloom:"Bloom",
        lightguide:"Light Guide",ferro:"Ferrofield",ecliptic:"Ecliptic",clavier:"Clavier"};
      for(const [key,p] of Object.entries(props)){
        p.text=labels[key]??(/^customc[1-5]$/.test(key)?"Accent "+key.at(-1):null);
        if(!p.text)throw Error("Missing label "+key);
        for(const opt of p.options??[]){
          opt.label=key==="scene"?names[opt.value]:key==="palette"?
            ({original:"Scene default",custom:"Custom colors"}[opt.value]??opt.value):
            ({off:"Off",scene:"Built-in path",ordered:"In order",shuffle:"Shuffle without repeats"})[opt.value];
          if(!opt.label)throw Error("Missing option "+opt.value);
        }
      }
      const code=sceneScript(project,start,series);
      const canvas=document.createElement("canvas");
      canvas.width=canvas.height=1024;
      const c=canvas.getContext("2d"), artboard=document.createElement("canvas");
      const render=createRenderer(artboard,createBrush(artboard,false,()=>{}));
      c.fillStyle="#0a0a11";c.fillRect(0,0,1024,1024);
      for(const [i,id,t] of [[0,"lightguide",2],[1,"ferro",2],[2,"ecliptic",5.7]]){
        const preset=series.find(p=>p.id===id);
        render.draw(680,1024,t,{...preset.settings,modelX:0,modelY:0});
        c.drawImage(artboard,174,88,332,848,6+i*340,88,332,848);
      }
      render.dispose();
      c.fillStyle="#caff16";c.fillRect(0,0,1024,88);
      c.fillStyle="#0a0a11";c.font="900 45px Arial Black,Arial";
      c.fillText("PRISMATIC",30,61);
      c.font="bold 34px Consolas";c.fillText("INTERACTIVE / "+series.length,674,56,320);
      c.fillStyle="#fff";c.font="900 108px Arial Black,Arial";
      c.fillText("SIGNAL",25,906);
      c.fillStyle="#caff16";c.fillText("02",480,906);
      c.font="bold 34px Consolas";c.fillText("RESONANCE   /   TAU CETI",29,995);
      for(let x=753;x<995;x+=8)c.fillRect(x,960,2+(x%7)%5,35);
      portable.cover=canvas.toDataURL("image/jpeg",.94);
      return {project,code,portable,cover:portable.cover};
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
    fs.writeFileSync(path.join(dir,"index.html"),'<!doctype html><html lang="en"><meta charset="utf-8"><style>body{margin:0;overflow:hidden;background:#08080b;color:white}canvas{position:absolute;inset:0;width:100%;height:100%}#error{position:relative}</style><canvas id="art"></canvas><canvas id="graphics"></canvas><div id="error" hidden></div><script src="scene.js"></script></html>');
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
