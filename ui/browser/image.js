export const width = 720;
export const height = 1280;
export const eyeSpacing = .24;
const canvas = (w,h) => new OffscreenCanvas(w,h);

export async function captureDate(file) {
  const prefix = new Uint8Array(await file.slice(0,256*1024).arrayBuffer());
  const marker = [69,120,105,102,0,0];
  const start = prefix.findIndex((_,i)=>marker.every((byte,j)=>prefix[i+j]===byte));
  if (start < 0) return null;
  try {
    const tiff = new DataView(prefix.buffer,start+6);
    const little = tiff.getUint16(0) === 0x4949;
    if (tiff.getUint16(2,little)!==42) return null;
    function tags(position) {
      const entries = new Map();
      const length = tiff.getUint16(position,little);
      for(let i=0;i<length;i++) {
        const offset = position+2+i*12;
        entries.set(tiff.getUint16(offset,little), tiff.getUint32(offset+8,little));
      }
      return entries;
    }
    const root = tags(tiff.getUint32(4,little));
    const exif = root.get(0x8769);
    const date = (exif ? tags(exif).get(0x9003) : null) ?? root.get(0x9003);
    if (!date) return null;
    const value = new TextDecoder().decode(prefix.subarray(start+6+date,start+6+date+19));
    const found = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(value);
    return found ? `${found[1]}-${found[2]}-${found[3]}T${found[4]}` : null;
  } catch { return null; }
}

function reflect(context, bitmap, transform) {
  const w=bitmap.width,h=bitmap.height;
  const tile=canvas(w*2,h*2), t=tile.getContext("2d");
  for(let x=0;x<2;x++) for(let y=0;y<2;y++) {
    t.setTransform(x?-1:1,0,0,y?-1:1,x*2*w,y*2*h);
    t.drawImage(bitmap,0,0);
  }
  const inverse = new DOMMatrix(transform).inverse();
  const corners = [[0,0],[width,0],[0,height],[width,height]].map(([x,y])=>inverse.transformPoint({x,y}));
  const xs=corners.map(p=>p.x), ys=corners.map(p=>p.y);
  context.fillStyle=context.createPattern(tile,"repeat");
  context.fillRect(Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
  tile.width=1;
}

export function renderPhoto(bitmap, eyes, style) {
  if (!eyes || eyes.length!==2 || eyes.flat().some(value=>!Number.isFinite(value)||value<0||value>1)) {
    throw Error("Letakkan kedua penanda di dalam foto.");
  }
  const [a,b] = [...eyes].sort((a,b)=>a[0]-b[0]);
  const dx=(b[0]-a[0])*bitmap.width, dy=(b[1]-a[1])*bitmap.height;
  const distance=Math.hypot(dx,dy);
  if (distance < Math.min(bitmap.width,bitmap.height)*.025 || dx<distance*.25) throw Error("Tandai pusat kedua pupil pada wajah yang menghadap kamera.");
  const factor=width*eyeSpacing/distance*style.zoom/100;
  const c=dx/distance*factor, s=dy/distance*factor;
  const x=(a[0]+b[0])*bitmap.width/2, y=(a[1]+b[1])*bitmap.height/2;
  const transform=[c,-s,s,c,width/2-c*x-s*y,height*style.offset/100+s*x-c*y];
  const aligned=canvas(width,height), ctx=aligned.getContext("2d",{alpha:false});
  ctx.fillStyle="#14161e"; ctx.fillRect(0,0,width,height);
  if(style.fill==="blur") {
    const z=Math.max(width/bitmap.width,height/bitmap.height)*1.14;
    ctx.filter="blur(28px) brightness(.78)";
    ctx.drawImage(bitmap,(width-bitmap.width*z)/2,(height-bitmap.height*z)/2,bitmap.width*z,bitmap.height*z);
    ctx.filter="none";
  }
  ctx.setTransform(...transform);
  if(style.fill==="reflect") reflect(ctx,bitmap,transform);
  ctx.drawImage(bitmap,0,0);
  const out=canvas(width,height), target=out.getContext("2d",{alpha:false});
  const border=style.frame==="plain"||style.frame==="corners"?0:style.frameWidth;
  const inset=style.frame==="film"?2*border:border;
  target.fillStyle=style.frameColor; target.fillRect(0,0,width,height);
  if(style.frame==="rounded") {
    target.beginPath();target.roundRect(border,inset,width-2*border,height-2*inset,border*2);target.clip();
  }
  const n=style.strength/100, e=style.enhance/100;
  const filters = { none:"", mono:`grayscale(${n})`,warm:`sepia(${.55*n}) saturate(${1+.21*n})`,cool:`sepia(${.45*n}) hue-rotate(${160*n}deg)`,soft:`contrast(${1-.2*n}) saturate(${1-.3*n})` };
  const zoom=Math.max((width-2*border)/width,(height-2*inset)/height);
  const sw=(width-2*border)/zoom, sh=(height-2*inset)/zoom;
  target.filter=`${filters[style.filter]} brightness(${1+style.brightness/100}) contrast(${1+.23*e})`.trim();
  target.drawImage(aligned,(width-sw)/2,(height-sh)*.42,sw,sh,border,inset,width-2*border,height-2*inset);
  if (e) sharpen(target,border,inset,width-2*border,height-2*inset,e,style.frame==="rounded"?border*2:0);
  if (style.frame==="corners") drawCornerFrame(target,style.frameWidth,style.frameColor);
  return out;
}

function drawCornerFrame(context,length,color) {
  const margin=24;
  const right=width-margin;
  const bottom=height-margin;
  context.filter="none";
  context.strokeStyle=color;
  context.lineWidth=2;
  context.beginPath();
  context.moveTo(margin,margin+length);
  context.lineTo(margin,margin);
  context.lineTo(margin+length,margin);
  context.moveTo(right-length,margin);
  context.lineTo(right,margin);
  context.lineTo(right,margin+length);
  context.moveTo(right,bottom-length);
  context.lineTo(right,bottom);
  context.lineTo(right-length,bottom);
  context.moveTo(margin+length,bottom);
  context.lineTo(margin,bottom);
  context.lineTo(margin,bottom-length);
  context.stroke();
}

function sharpen(context,x,y,w,h,strength,radius) {
  const pixels=context.getImageData(x,y,w,h);
  const source=new Uint8ClampedArray(pixels.data);
  const row=w*4;
  for (let j=1;j<h-1;j++) for(let i=1;i<w-1;i++) {
    const cornerX=Math.max(0,radius-i,i-(w-radius-1));
    const cornerY=Math.max(0,radius-j,j-(h-radius-1));
    if (radius && Math.hypot(cornerX,cornerY)>radius-2) continue;
    for(let channel=0;channel<3;channel++) {
      const p=j*row+i*4+channel;
      pixels.data[p]=source[p]+strength*.32*(4*source[p]-source[p-4]-source[p+4]-source[p-row]-source[p+row]);
    }
  }
  context.putImageData(pixels,x,y);
}

export async function photoBitmap(file) {
  if (file.size>30*1024**2) throw Error("Foto melebihi batas 30 MB.");
  const source=await createImageBitmap(file).catch(()=>{throw Error("Foto tidak bisa dibuka. Gunakan JPG, PNG, atau WebP.");});
  try {
    if(source.width*source.height>60_000_000) throw Error("Foto melebihi 60 megapiksel.");
    const scale=Math.min(1,2000/Math.max(source.width,source.height));
    const resized=canvas(Math.max(1,Math.round(source.width*scale)),Math.max(1,Math.round(source.height*scale)));
    const ctx=resized.getContext("2d",{alpha:false});ctx.drawImage(source,0,0,resized.width,resized.height);
    return await resized.convertToBlob({type:"image/jpeg",quality:.92});
  } finally {source.close();}
}
