import { BlobReader, BlobWriter, ZipReader } from "@zip.js/zip.js";
import { captureDate, photoBitmap, renderPhoto } from "./image.js";
import { detectEyes } from "./detector.js";

const maxPhoto = 30*1024**2;
export const maxPhotos = 1000;

export async function importPhoto(file, name, appearance, onModelError, skipDetection = false) {
  if (!/\.(jpe?g|png|webp)$/i.test(name)) throw Error("Gunakan foto JPG, PNG, atau WebP.");
  const [source,date] = await Promise.all([photoBitmap(file),captureDate(file)]);
  const bitmap = await createImageBitmap(source);
  let result;
  let frame;
  try {
    try {
      result = skipDetection ? {eyes:null,status:"Tandai kedua mata"} : await detectEyes(bitmap);
    } catch {
      onModelError("Deteksi otomatis tidak tersedia. Periksa koneksi untuk memuat model, atau tandai kedua mata sendiri.");
      result = { eyes:null, status:"Tandai kedua mata" };
    }
    if (result.eyes) {
      try {
        frame=await renderPhoto(bitmap,result.eyes,appearance).convertToBlob({type:"image/jpeg",quality:.88});
      } catch { result={eyes:null,status:"Posisi mata kurang jelas"}; }
    }
  } finally { bitmap.close(); }
  const original = URL.createObjectURL(source);
  return {
    id:crypto.randomUUID(), name, date, source, original,
    frame:frame?URL.createObjectURL(frame):null, ...result, version:0,
  };
}

export async function importZip(file, slots, perPhoto, onError) {
  if (file.size > 2*1024**3) throw Error("ZIP melebihi batas 2 GB.");
  const reader=new ZipReader(new BlobReader(file),{useWebWorkers:false});
  try {
    const entries=(await reader.getEntries()).filter(entry => !entry.directory &&
      /\.(jpe?g|png|webp)$/i.test(entry.filename) &&
      !entry.filename.split("/").includes("__MACOSX") &&
      !entry.filename.split("/").at(-1).startsWith("._"));
    if (!entries.length) throw Error("Tidak ada foto JPG, PNG, atau WebP di ZIP ini.");
    if (entries.length > slots) throw Error("ZIP ini akan membuat sesi melebihi 1.000 foto.");
    if (entries.reduce((sum,entry)=>sum+entry.uncompressedSize,0)>4*1024**3) throw Error("Total foto di ZIP melebihi 4 GB setelah diekstrak.");
    for(const [index,entry] of entries.entries()) {
      const name=entry.filename.split("/").at(-1);
      try {
        if (entry.uncompressedSize>maxPhoto) throw Error("Foto melebihi batas 30 MB.");
        if (entry.encrypted) throw Error("Ekstrak ZIP yang dilindungi sandi sebelum mengimpor.");
        const blob=await entry.getData(new BlobWriter(),{checkSignature:true});
        await perPhoto(blob,name,index,entries.length);
      } catch(error) { onError(`${name}: ${error.message}`); }
    }
  } finally { await reader.close(); }
}

export function releasePhoto(photo) {
  URL.revokeObjectURL(photo.original);
  if(photo.frame) URL.revokeObjectURL(photo.frame);
}

export async function renderBlob(photo, appearance) {
  const bitmap=await createImageBitmap(photo.source);
  try { return await renderPhoto(bitmap,photo.eyes,appearance).convertToBlob({type:"image/jpeg",quality:.91}); }
  finally { bitmap.close(); }
}
