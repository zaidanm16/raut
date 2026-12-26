import { renderPhoto, width, height } from "./image.js";
import { assetPath, selfHostedRuntime } from "./assets.js";

const framerate=30;
const config={codec:"avc1.42001f",width,height,bitrate:3_500_000,framerate,avc:{format:"avc"},latencyMode:"quality"};

export async function canEncode() {
  if (!globalThis.VideoEncoder || !globalThis.VideoFrame || !globalThis.OffscreenCanvas) return false;
  try { return (await VideoEncoder.isConfigSupported(config)).supported; }
  catch { return false; }
}

export async function encodeVideo(photos, rate, appearance) {
  const moduleUrl=selfHostedRuntime ? assetPath("runtime/mp4/mp4-muxer.mjs") : "https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.mjs";
  const { Muxer, ArrayBufferTarget }=await import(/* @vite-ignore */ moduleUrl).catch(()=>{
    throw Error("Komponen MP4 gagal dimuat. Periksa koneksi, lalu coba lagi.");
  });
  const target=new ArrayBufferTarget();
  const muxer=new Muxer({target,video:{codec:"avc",width,height},fastStart:"in-memory"});
  let failure;
  const encoder=new VideoEncoder({
    output(chunk,meta) {
      try { muxer.addVideoChunk(chunk,meta); } catch(error) { failure=error; }
    },
    error(error) { failure=error; },
  });
  try {
    encoder.configure(config);
    for (const [index,photo] of photos.entries()) {
      const bitmap=await createImageBitmap(photo.source);
      let image;
      try { image=renderPhoto(bitmap,photo.eyes,appearance); }
      finally { bitmap.close(); }
      const first=Math.round(index/rate*framerate), end=Math.round((index+1)/rate*framerate);
      for(let i=first;i<end;i++) {
        if (failure) throw failure;
        if (encoder.encodeQueueSize>=8) await encoder.flush();
        const timestamp=Math.round(i*1e6/framerate);
        const frame=new VideoFrame(image,{timestamp,duration:Math.round((i+1)*1e6/framerate)-timestamp});
        try { encoder.encode(frame,{keyFrame:i%60===0}); } finally { frame.close(); }
      }
      image.width=1;
    }
    await encoder.flush();
    if (failure) throw failure;
    muxer.finalize();
    return new Blob([target.buffer],{type:"video/mp4"});
  } finally {
    if (encoder.state!=="closed") encoder.close();
  }
}
