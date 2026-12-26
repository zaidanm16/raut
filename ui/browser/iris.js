import { assetPath, selfHostedRuntime } from "./assets.js";

const runtime = selfHostedRuntime ? assetPath("runtime/iris/") :
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/";
const model = selfHostedRuntime ? assetPath("runtime/iris/face_landmarker.task") :
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let engine;
async function load() {
  const { FaceLandmarker, FilesetResolver } = await import(/* @vite-ignore */ runtime + "vision_bundle.mjs");
  const files = await FilesetResolver.forVisionTasks(runtime + "wasm");
  return FaceLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: model, delegate: "CPU" },
    runningMode: "IMAGE", numFaces: 1,
  });
}

export async function refineIrises(bitmap, eyes, face, w, h) {
  engine ??= load().catch(() => null);
  const detector = await engine;
  if (!detector) return null;

  const left = Math.max(0, (face.x-face.w*.18)/w);
  const top = Math.max(0, (face.y-face.h*.18)/h);
  const right = Math.min(1, (face.x+face.w*1.18)/w);
  const bottom = Math.min(1, (face.y+face.h*1.18)/h);
  if (right <= left || bottom <= top) return null;
  const cropWidth = (right-left)*bitmap.width;
  const cropHeight = (bottom-top)*bitmap.height;
  const scale = Math.min(1, 512/Math.max(cropWidth,cropHeight));
  const crop = document.createElement("canvas");
  crop.width = Math.max(1, Math.round(cropWidth*scale));
  crop.height = Math.max(1, Math.round(cropHeight*scale));
  crop.getContext("2d").drawImage(bitmap,left*bitmap.width,top*bitmap.height,cropWidth,cropHeight,0,0,crop.width,crop.height);
  const landmarks = detector.detect(crop).faceLandmarks[0];
  if (!landmarks?.[473] || !landmarks[468]) return null;
  const refined = [468,473].map(index => [
    left+landmarks[index].x*(right-left), top+landmarks[index].y*(bottom-top),
  ]).sort((a,b)=>a[0]-b[0]);
  const originals = [...eyes].sort((a,b)=>a[0]-b[0]);
  const distance = (a,b) => Math.hypot((a[0]-b[0])*bitmap.width,(a[1]-b[1])*bitmap.height);
  const tolerance = distance(originals[0],originals[1])*.24;
  return refined.every((point,index)=>point.every(v=>v>=0&&v<=1) && distance(point,originals[index])<=tolerance) ? refined : null;
}
