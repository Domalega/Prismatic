"use strict";

// Keep geometry out of the undo stack and localStorage. Copies share one
// immutable asset. The ZIP carries the visible assets, not the source files.
const meshLibrary = new Map();

function modelTransform(p) {
  const [x,y,z]=[p.rx,p.ry,p.rz].map(v=>v*Math.PI/180);
  const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
  const size=p.w/10;
  const matrix=[e*c,f*c,d,0, -e*d*b-f*a,-f*d*b+e*a,c*b,0,
    -e*d*a+f*b,-f*d*a-e*b,c*a,0, p.x/10,p.y/10,p.z/10,1];
  for(let i=0;i<12;i++) matrix[i]*=size*(p.flip && i>=8?-1:1);
  return matrix;
}

function modelBytes(asset) {
  return asset.vertices.byteLength+asset.images.reduce((n,img)=>n+img.bytes.byteLength,0);
}

function checkModelBudget(parts,library) {
  const ids=new Set();
  let bytes=0, triangles=0, pixels=0;
  for(const p of parts) {
    if(!p.asset) continue;
    const asset=library.get(p.asset);
    if(!asset) throw Error("Нет данных модели «"+p.name+"». Откройте исходный ZIP.");
    triangles+=asset.vertices.length/33;
    if(ids.has(p.asset)) continue;
    ids.add(p.asset);
    bytes+=modelBytes(asset);
    pixels+=asset.images.reduce((n,i)=>n+i.bitmap.width*i.bitmap.height,0);
  }
  if(triangles>640000 || bytes>48*1024*1024 || pixels>33554432)
    throw Error("Лимит сцены — 640 000 треугольников, 48 МБ сеток и изображений, 32 Мп текстур.");
}

async function prepareAsset(asset) {
  const {vertices,groups,images}=asset;
  if(!(vertices instanceof Float32Array) || !vertices.length || vertices.length%33 ||
    vertices.length>320000*33 || !vertices.every(Number.isFinite) ||
    !Array.isArray(groups) || groups.length>2048 || !Array.isArray(images) || images.length>64)
    throw Error("Проверьте сетку и материалы модели.");
  let end=0;
  for(const g of groups) {
    if(g.first!==end || !Number.isInteger(g.count) || g.count<3 || g.count%3 ||
      !Number.isInteger(g.image) || g.image< -1 || g.image>=images.length)
      throw Error("Некорректная группа материалов.");
    end+=g.count;
  }
  if(end*11!==vertices.length) throw Error("Ошибка размера сетки.");
  let pixels=0;
  for(const image of images) {
    if(!["image/png","image/jpeg"].includes(image.mime)) throw Error("Нужны текстуры PNG или JPEG.");
    const bitmap=await createImageBitmap(new Blob([image.bytes],{type:image.mime}),
      {premultiplyAlpha:"none",colorSpaceConversion:"none"});
    pixels+=bitmap.width*bitmap.height;
    if(bitmap.width>4096 || bitmap.height>4096 || pixels>33554432) {
      bitmap.close();
      throw Error("Уменьшите текстуры до 4096 × 4096 и 32 Мп в сумме.");
    }
    image.bitmap=bitmap;
  }
  return asset;
}

function packedAssets(parts) {
  function encode(view) {
    const bytes=new Uint8Array(view.buffer,view.byteOffset,view.byteLength);
    let binary="";
    for(let i=0;i<bytes.length;i+=16384) binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(binary);
  }
  checkModelBudget(parts,meshLibrary);
  const result={};
  for(const {asset:id} of parts) {
    if(!id || Object.hasOwn(result,id)) continue;
    const {vertices,groups,images}=meshLibrary.get(id);
    result[id]={vertices:encode(vertices),groups,images:images.map(({bytes,mime})=>({bytes:encode(bytes),mime}))};
  }
  return result;
}

async function unpackAssets(parts,packed) {
  const result=new Map();
  function decode(value) {
    const binary=atob(value), out=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++) out[i]=binary.charCodeAt(i);
    return out;
  }
  for(const {asset:id} of parts) {
    if(!id || result.has(id)) continue;
    const record=packed?.[id];
    if(!record || !Array.isArray(record.images) || record.images.length>64 ||
       typeof record.vertices!=="string" || record.vertices.length>320000*33*4*4/3)
      throw Error("В сцене отсутствует или повреждён файл модели.");
    const asset={vertices:new Float32Array(decode(record.vertices).buffer),groups:record.groups,
      images:record.images.map(i=>({bytes:decode(i.bytes),mime:i.mime}))};
    result.set(id,await prepareAsset(asset));
    checkModelBudget([...result.keys()].map(asset=>({asset})),result);
  }
  checkModelBudget(parts,result);
  return result;
}

let meshDatabase;
function modelDatabase() {
  return meshDatabase??=new Promise((resolve,reject)=>{
    const open=indexedDB.open("prismatic-geometry",1);
    open.onupgradeneeded=()=>open.result.createObjectStore("meshes");
    open.onsuccess=()=>resolve(open.result);
    open.onerror=()=>reject(open.error);
  });
}

async function rememberAssets(records) {
  if(!records.size) return;
  const db=await modelDatabase();
  await new Promise((resolve,reject)=>{
    const tx=db.transaction("meshes","readwrite");
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error);
    for(const [id,{vertices,groups,images}] of records)
      tx.objectStore("meshes").put({vertices,groups,images:images.map(({mime,bytes})=>({mime,bytes}))},id);
  });
}

const persistentModels=new WeakSet();
async function storeModels(records) {
  try {
    await rememberAssets(records);
    records.forEach(asset=>persistentModels.add(asset));
  }
  catch { notify("Хранилище недоступно. Сохраните ZIP сцены до закрытия страницы."); }
  records.forEach((asset,id)=>meshLibrary.set(id,asset));
}

// Scene switches clear undo history. Release decoded data for other scenes
// only when IndexedDB can restore it later.
function releaseUnusedModels(parts) {
  const active=new Set(parts.map(p=>p.asset));
  for(const [id,asset] of meshLibrary) {
    if(!active.has(id) && persistentModels.has(asset)) {
      asset.images.forEach(image=>image.bitmap.close());
      meshLibrary.delete(id);
    }
  }
}

async function restoreAssets(parts) {
  for(const {asset:id,name} of parts) {
    if(!id || meshLibrary.has(id)) continue;
    const db=await modelDatabase();
    const record=await new Promise((resolve,reject)=>{
      const req=db.transaction("meshes").objectStore("meshes").get(id);
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    if(!record) throw Error("Не найдена модель «"+name+"». Откройте ZIP сцены.");
    meshLibrary.set(id,await prepareAsset(record));
    persistentModels.add(record);
  }
  checkModelBudget(parts,meshLibrary);
}

// Draw instances into the same depth and shadow buffers as the procedural
// hull. Changing the pose only changes uniforms, never the source VBO.
function createModelDrawer(gl,program,attributes) {
  const cache=new Map();
  const location=name=>gl.getUniformLocation(program,name);
  const model=location("modelMatrix"), imported=location("imported");
  const albedo=location("albedo"), textured=location("textured");
  const uv=gl.getAttribLocation(program,"modelUV"), color=gl.getAttribLocation(program,"modelColor");
  function upload(asset) {
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,asset.vertices,gl.STATIC_DRAW);
    const textures=asset.images.map(({bitmap})=>{
      const texture=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
      const pot=n=>(n&(n-1))===0;
      if(gl.blitFramebuffer || (pot(bitmap.width)&&pot(bitmap.height))) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      } else {
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      }
      return texture;
    });
    cache.set(asset,{buffer,textures});
    return cache.get(asset);
  }
  return function draw(parts) {
    const active=new Set();
    gl.uniform1i(imported,1);
    gl.uniform1i(albedo,4);
    gl.activeTexture(gl.TEXTURE4);
    gl.disableVertexAttribArray(attributes[2]);
    gl.enableVertexAttribArray(uv);
    gl.enableVertexAttribArray(color);
    parts.forEach((p,index)=>{
      if(!p.asset || p.hidden) return;
      const asset=meshLibrary.get(p.asset);
      if(!asset) return;
      active.add(asset);
      const gpu=cache.get(asset)??upload(asset);
      gl.bindBuffer(gl.ARRAY_BUFFER,gpu.buffer);
      gl.vertexAttribPointer(attributes[0],3,gl.FLOAT,false,44,0);
      gl.vertexAttribPointer(attributes[1],3,gl.FLOAT,false,44,12);
      gl.vertexAttribPointer(uv,2,gl.FLOAT,false,44,24);
      gl.vertexAttribPointer(color,3,gl.FLOAT,false,44,32);
      gl.vertexAttrib1f(attributes[2],16+8*index+(p.mat===-1?6:p.mat));
      gl.uniformMatrix4fv(model,false,modelTransform(p));
      for(const group of asset.groups) {
        const texture=p.mat===-1 && gpu.textures[group.image];
        gl.uniform1i(textured,!!texture);
        gl.bindTexture(gl.TEXTURE_2D,texture||null);
        gl.drawArrays(gl.TRIANGLES,group.first,group.count);
      }
    });
    for(const [asset,gpu] of cache) if(!active.has(asset)) {
      gl.deleteBuffer(gpu.buffer);
      for(const tex of gpu.textures) gl.deleteTexture(tex);
      cache.delete(asset);
    }
    gl.disableVertexAttribArray(uv);
    gl.disableVertexAttribArray(color);
    gl.uniform1i(imported,0);
  };
}
