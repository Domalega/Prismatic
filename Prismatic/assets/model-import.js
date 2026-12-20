"use strict";

// Static triangle lists in model space. Each vertex holds position, normal,
// texture coordinates and linear RGB. Assets never contain executable scripts.
function meshBuilder() {
  let data = new Float32Array(11 * 3072), used = 0;
  const groups = [], images = [];
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  function triangle(a,b,c, image=-1) {
    if (used >= 320000 * 33) throw Error("Больше 320 000 треугольников. Упростите сетку в Blender.");
    if (used + 33 > data.length) {
      const next = new Float32Array(Math.min(data.length*2,320000*33));
      next.set(data);
      data=next;
    }
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
    const vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    const length=Math.hypot(nx,ny,nz);
    if (!length) return;
    if (groups.at(-1)?.image!==image) {
      if(groups.length>=2048) throw Error("Слишком много групп материалов.");
      groups.push({first:used/11,count:0,image});
    }
    groups.at(-1).count+=3;
    for (const p of [a,b,c]) {
      const l=Math.hypot(p[3],p[4],p[5]);
      for (let k=0;k<3;k++) {
        min[k]=Math.min(min[k],p[k]);
        max[k]=Math.max(max[k],p[k]);
        data[used+k]=p[k];
        data[used+3+k]=l?p[3+k]/l:[nx,ny,nz][k]/length;
      }
      for(let k=6;k<11;k++) data[used+k]=p[k];
      used+=11;
    }
  }
  function finish() {
    const span=Math.max(...max.map((v,k)=>v-min[k]));
    if(!used || !(span>0)) throw Error("В модели нет видимых треугольников.");
    for(let i=0;i<used;i+=11) for(let j=0;j<3;j++)
      data[i+j]=(data[i+j]-(min[j]+max[j])/2)/span;
    const vertices=data.slice(0,used);
    if(!vertices.every(Number.isFinite)) throw Error("Некорректные координаты модели.");
    return {vertices,groups,images};
  }
  return {triangle,finish,images};
}

function parseOBJ(text) {
  const mesh=meshBuilder(), points=[], normals=[];
  function get(list,token) {
    const i=Number(token);
    const value=list[i<0?list.length+i:i-1];
    if (!value) throw Error("Некорректный индекс OBJ.");
    return value;
  }
  for(const line of text.split(/\r?\n/)) {
    const row=line.split("#",1)[0].trim();
    if(!/^(v|vn|f)\s/.test(row)) continue;
    const [tag,...tokens]=row.split(/\s+/);
    if(tag!=="f") {
      const v=tokens.map(Number);
      if(v.length<3 || !v.every(Number.isFinite)) throw Error("Ошибка координат OBJ.");
      if(points.length+normals.length>=1500000) throw Error("Слишком много вершин OBJ.");
      (tag==="v"?points:normals).push(v);
      continue;
    }
    const face=tokens.map(ref=>{
      const [index,,normal]=ref.split("/");
      const p=get(points,index), n=normal?get(normals,normal):[0,0,0];
      return [...p.slice(0,3),...n.slice(0,3),0,0,...(p.length>=6?p.slice(3,6):[.72,.75,.81])];
    });
    for(let i=2;i<face.length;i++) mesh.triangle(face[0],face[i-1],face[i]);
  }
  return mesh.finish();
}

// glTF matrices use column-major order. Bake the node hierarchy once, keeping
// the whole file as one movable object. Normals use the inverse transpose.
function nodeMatrix(node) {
  if(node.matrix) return node.matrix;
  const [x,y,z,w]=node.rotation??[0,0,0,1];
  const [a,b,c]=node.scale??[1,1,1];
  return [
    a*(1-2*(y*y+z*z)),a*2*(x*y+w*z),a*2*(x*z-w*y),0,
    b*2*(x*y-w*z),b*(1-2*(x*x+z*z)),b*2*(y*z+w*x),0,
    c*2*(x*z+w*y),c*2*(y*z-w*x),c*(1-2*(x*x+y*y)),0,
    ...(node.translation??[0,0,0]),1,
  ];
}

function parseGLB(buffer) {
  const view=new DataView(buffer);
  const invalid=message=>{throw Error(message||"Повреждённый или неподдерживаемый GLB.");};
  const word=i=>view.getUint32(i,true);
  if(buffer.byteLength<28 || word(0)!==0x46546c67 || word(4)!==2 ||
    word(8)!==buffer.byteLength || word(16)!==0x4e4f534a) invalid();
  const bin=20+word(12);
  if(bin+8>buffer.byteLength || word(bin+4)!==0x004e4942 || bin+8+word(bin)>buffer.byteLength) invalid();
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,word(12))));
  if(doc.asset?.version!=="2.0" || doc.buffers?.[0]?.uri) invalid();
  if(doc.extensionsRequired?.some(k=>/draco|meshopt|basisu/.test(k)))
    invalid("Отключите сжатие геометрии и используйте PNG или JPEG в GLB.");
  const mesh=meshBuilder(), textures=new Map();
  const uint=v=>Number.isSafeInteger(v)&&v>=0;
  function region(index) {
    const b=doc.bufferViews?.[index], offset=b?.byteOffset??0;
    if(!b || b.buffer!==0 || !uint(offset) || !uint(b.byteLength) ||
       offset+b.byteLength>word(bin) || b.extensions?.EXT_meshopt_compression) invalid();
    return {start:bin+8+offset,length:b.byteLength,stride:b.byteStride};
  }
  function accessor(index,types) {
    const a=doc.accessors?.[index];
    if(!a || !types.includes(a.type) || !uint(a.count) || a.sparse) invalid();
    const regionInfo=region(a.bufferView);
    const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
    const format={5120:["getInt8",1,127],5121:["getUint8",1,255],
      5122:["getInt16",2,32767],5123:["getUint16",2,65535],
      5125:["getUint32",4,4294967295],5126:["getFloat32",4,1]}[a.componentType];
    if(!format) invalid();
    const [getter,size,max]=format;
    const offset=a.byteOffset??0, stride=regionInfo.stride??(size*n);
    if(!uint(stride)||!uint(offset)||stride<size*n||
      offset+(a.count-1)*stride+size*n>regionInfo.length) invalid();
    return {count:a.count, read(i,k=0) {
      if(!uint(i)||i>=a.count) invalid();
      const value=view[getter](regionInfo.start+offset+i*stride+k*size,true);
      return a.normalized?Math.max(-1,value/max):value;
    }};
  }
  function texture(info) {
    if(!info) return -1;
    const key=doc.textures?.[info.index]?.source;
    if(textures.has(key)) return textures.get(key);
    const img=doc.images?.[key];
    if(!img || !["image/jpeg","image/png"].includes(img.mimeType) || img.bufferView==null)
      invalid("Встройте текстуры PNG или JPEG в GLB.");
    const {start,length}=region(img.bufferView);
    const id=mesh.images.push({mime:img.mimeType,bytes:new Uint8Array(buffer.slice(start,start+length))})-1;
    textures.set(key,id);
    return id;
  }
  let triangles=0;
  function primitive(p,m) {
    if((p.mode??4)!==4) return;
    if(p.extensions?.KHR_draco_mesh_compression) invalid("Экспортируйте GLB без Draco.");
    const attr=p.attributes;
    const pos=accessor(attr.POSITION,["VEC3"]);
    const norm=attr.NORMAL==null?null:accessor(attr.NORMAL,["VEC3"]);
    const tint=attr.COLOR_0==null?null:accessor(attr.COLOR_0,["VEC3","VEC4"]);
    const indices=p.indices==null?null:accessor(p.indices,["SCALAR"]);
    const count=indices?.count??pos.count;
    if(count%3) invalid();
    triangles+=count/3;
    if(triangles>320000) invalid("Больше 320 000 треугольников. Упростите сетку в Blender.");
    const material=doc.materials?.[p.material]?.pbrMetallicRoughness;
    const color=material?.baseColorFactor??[1,1,1,1];
    const map=material?.baseColorTexture;
    const image=texture(map);
    const uv=map?accessor(attr["TEXCOORD_"+(map.texCoord??0)],["VEC2"]):null;
    const [a,b,c,,d,e,f,,g,h,j]=m;
    const cof=[e*j-f*h,f*g-d*j,d*h-e*g,c*h-b*j,a*j-c*g,b*g-a*h,b*f-c*e,c*d-a*f,a*e-b*d];
    const sign=Math.sign(a*cof[0]+b*cof[1]+c*cof[2]);
    function vertex(k) {
      const i=indices?indices.read(k):k;
      const x=pos.read(i),y=pos.read(i,1),z=pos.read(i,2);
      const out=[a*x+d*y+g*z+m[12],b*x+e*y+h*z+m[13],c*x+f*y+j*z+m[14],0,0,0,
        uv?.read(i)??0,uv?.read(i,1)??0];
      for(let r=0;r<3;r++) {
        if(norm) out[r+3]=sign*(cof[r]*norm.read(i)+cof[3+r]*norm.read(i,1)+cof[6+r]*norm.read(i,2));
        out.push(color[r]*(tint?.read(i,r)??1));
      }
      return out;
    }
    for(let i=0;i<count;i+=3)
      mesh.triangle(vertex(i),vertex(i+(sign<0?2:1)),vertex(i+(sign<0?1:2)),image);
  }
  const seen=new Set();
  function visit(index,parent,depth) {
    const node=doc.nodes?.[index];
    if(!node || depth>128 || seen.has(index)) invalid();
    seen.add(index);
    const local=nodeMatrix(node);
    if(local.length!==16 || !local.every(Number.isFinite)) invalid();
    const world=local.map((_,i)=>{
      const r=i%4,k=i-r;
      return parent[r]*local[k]+parent[r+4]*local[k+1]+parent[r+8]*local[k+2]+parent[r+12]*local[k+3];
    });
    if(node.mesh!=null) for(const p of doc.meshes[node.mesh].primitives) primitive(p,world);
    for(const child of node.children??[]) visit(child,world,depth+1);
  }
  const children=new Set(doc.nodes?.flatMap(n=>n.children??[]));
  const roots=doc.scenes?.[doc.scene??0]?.nodes??doc.nodes?.map((_,i)=>i).filter(i=>!children.has(i));
  for(const index of roots??[]) visit(index,nodeMatrix({}),0);
  return mesh.finish();
}

async function readModel(file) {
  const ext=file.name.split(".").pop().toLowerCase();
  if(!["obj","glb"].includes(ext)) throw Error("В Blender выберите экспорт glTF 2.0 → GLB или OBJ.");
  if(file.size>32*1024*1024) throw Error("Размер файла больше 32 МБ.");
  try {
    return ext==="glb"?parseGLB(await file.arrayBuffer()):parseOBJ(await file.text());
  } catch(error) {
    if(error instanceof TypeError || error instanceof RangeError || error instanceof SyntaxError)
      throw Error("Не удалось прочитать геометрию. Проверьте формат файла.");
    throw error;
  }
}
