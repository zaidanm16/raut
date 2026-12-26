import { assetPath, selfHostedRuntime } from "./assets.js";
import { refineIrises } from "./iris.js";

const size = 640;
const runtime = selfHostedRuntime ? assetPath("runtime/onnx/") : "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
let engine;

async function setup() {
  const ort = await import(/* @vite-ignore */ runtime + "ort.wasm.min.mjs");
  ort.env.wasm.wasmPaths = runtime;
  ort.env.wasm.numThreads = 1;
  const session = await ort.InferenceSession.create(assetPath("models/face_detection_yunet_2023mar.onnx"), { executionProviders: ["wasm"] });
  return { ort, session };
}

function overlap(a,b) {
  const shared = Math.max(0, Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)) *
    Math.max(0, Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
  return shared / (a.w*a.h+b.w*b.h-shared);
}

export async function detectEyes(bitmap) {
  engine ??= setup().catch(error => { engine = null; throw error; });
  const { ort, session } = await engine;
  const scale = size / Math.max(bitmap.width, bitmap.height);
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = new OffscreenCanvas(size,size);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(bitmap,0,0,w,h);
  const rgba = context.getImageData(0,0,size,size).data;
  const area = size * size;
  const input = new Float32Array(area * 3);
  for (let i=0;i<area;i++) {
    input[i] = rgba[4*i+2]; input[area+i] = rgba[4*i+1]; input[2*area+i] = rgba[4*i];
  }
  const tensor = new ort.Tensor("float32", input, [1,3,size,size]);
  const output = await session.run({ [session.inputNames[0]]: tensor });
  const candidates = [];
  for (const stride of [8,16,32]) {
    const cols = size / stride;
    const cls = output[`cls_${stride}`].data, obj = output[`obj_${stride}`].data;
    const bbox = output[`bbox_${stride}`].data, kps = output[`kps_${stride}`].data;
    for (let i=0;i<cls.length;i++) {
      const confidence = Math.sqrt(Math.min(1,Math.max(0,cls[i])) * Math.min(1,Math.max(0,obj[i])));
      if (!(confidence >= .8)) continue;
      const x = i % cols, y = Math.floor(i / cols);
      const bw = Math.exp(bbox[4*i+2]) * stride, bh = Math.exp(bbox[4*i+3]) * stride;
      const eyes = [0,2].map(offset => [
        (x+kps[10*i+offset])*stride/w, (y+kps[10*i+offset+1])*stride/h,
      ]);
      if (eyes.flat().some(value => !Number.isFinite(value) || value < 0 || value > 1)) continue;
      candidates.push({ x:(bbox[4*i]+x)*stride-bw/2, y:(bbox[4*i+1]+y)*stride-bh/2, w:bw,h:bh,eyes,confidence });
    }
  }
  candidates.sort((a,b)=>b.confidence-a.confidence);
  if (!candidates.length) return { eyes:null, status:"Wajah tidak ditemukan" };
  if (candidates.slice(1).some(candidate => overlap(candidate,candidates[0]) <= .3)) return { eyes:null, status:"Ada beberapa wajah" };
  const face = candidates[0];
  const irises = await refineIrises(bitmap, face.eyes, face, w, h).catch(() => null);
  return { eyes:irises ?? face.eyes, status:irises ? "Selaras otomatis · Iris" : "Selaras otomatis" };
}
