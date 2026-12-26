import { useEffect, useRef, useState } from "react";

import { importPhoto, importZip, maxPhotos, releasePhoto, renderBlob } from "./browser/project.js";
import { canEncode, encodeVideo } from "./browser/video.js";
const natural = new Intl.Collator("id", { numeric: true, sensitivity: "base" });
const durationText = new Intl.NumberFormat("id", { maximumFractionDigits: 2 });
export const defaultAppearance = Object.freeze({
  frame: "plain", fill: "dark", filter: "none", strength: 70,
  zoom: 100, offset: 41, frameWidth: 24, frameColor: "#faf7f2", brightness: 0, enhance: 0,
});
export const minRate = .5;
export const maxRate = 30;
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function photoLook(appearance) {
  return Object.keys(defaultAppearance).some(key => appearance[key] !== defaultAppearance[key]);
}

export function photoUrl(photo, original = false) {
  return original || !photo.frame ? photo.original : photo.frame;
}

export function orderPhotos(photos, sort, manual) {
  if (sort === "import") return photos;
  if (sort === "manual") {
    const rank = new Map(manual.map((id, index) => [id, index]));
    return [...photos].sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) || 0);
  }
  return [...photos].sort((a, b) => {
    if (sort === "date" && a.date !== b.date) {
      if (!a.date || !b.date) return a.date ? -1 : 1;
      return a.date.localeCompare(b.date);
    }
    return natural.compare(a.name, b.name);
  });
}

export function useWorkspace() {
  const [photos, setPhotos] = useState([]);
  const [manual, setManual] = useState([]);
  const [sort, setSort] = useState("date");
  const [selected, setSelected] = useState(null);
  const [timing, setTiming] = useState({ mode: "rate", value: 10 });
  const [appearance, setAppearance] = useState(defaultAppearance);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState("");
  const [importStatus, setImportStatus] = useState("");
  const [progress, setProgress] = useState(null);
  const [encoderReady, setEncoderReady] = useState(false);
  const [modelError, setModelError] = useState("");
  const operation = useRef(false);
  const localPhotos = useRef(new Map());
  const playback = useRef(null);
  const video = useRef(null);

  const ordered = orderPhotos(photos, sort, manual);
  const ready = ordered.filter(photo => photo.eyes);
  const current = photos.find(photo => photo.id === selected) ?? ordered[0];
  const frame = ready.findIndex(photo => photo.id === current?.id);
  const rate = timing.mode === "rate" ? timing.value : clamp(ready.length / timing.value, minRate, maxRate);
  const seconds = ready.length / rate;
  const duration = durationText.format(seconds);
  const key = JSON.stringify([rate, appearance, ready.map(photo => [photo.id, photo.version])]);

  function stop() {
    clearInterval(playback.current);
    playback.current = null;
    setPlaying(false);
  }

  useEffect(() => {
    canEncode().then(supported => {
      setEncoderReady(supported);
      setLoaded(true);
    });
    const assets = localPhotos.current;
    return () => {
      clearInterval(playback.current);
      if (video.current) URL.revokeObjectURL(video.current.url);
      for (const photo of assets.values()) releasePhoto(photo);
    };
  }, []);

  useEffect(() => {
    if (video.current && video.current.key !== key) {
      URL.revokeObjectURL(video.current.url);
      video.current = null;
    }
  }, [key]);

  async function run(task) {
    if (operation.current) return;
    operation.current = true;
    stop();
    setBusy(true);
    try {
      return await task();
    } finally {
      operation.current = false;
      setBusy(false);
    }
  }

  async function add(files) {
    if (!files.length || operation.current) return;
    await run(async () => {
      setImportStatus("");
      setModelError("");
      setProgress({ label: "Menyiapkan foto…", ratio: null });
      let added=0;
      let unavailable=false;
      const failures=[];
      const perPhoto = async (file,name,index,count) => {
        setProgress({label:`Memproses ${name}${count>1?` (${index+1}/${count})`:""}…`, ratio:index/count});
        const photo=await importPhoto(file,name,defaultAppearance,message=>{unavailable=true;setModelError(message);},unavailable);
        localPhotos.current.set(photo.id,photo);
        setPhotos(list=>[...list,photo]);
        setManual(list=>list.length?[...list,photo.id]:list);
        setSelected(id=>id??photo.id);
        added++;
      };
      try {
        for(const [index,file] of files.entries()){
          try {
            const slots=maxPhotos-localPhotos.current.size;
            if(!slots) throw Error("Maksimal 1.000 foto per sesi.");
            if(/\.zip$/i.test(file.name)) await importZip(file,slots,perPhoto,message=>failures.push(message));
            else await perPhoto(file,file.name,index,files.length);
          } catch(error){failures.push(`${file.name}: ${error.message}`);}
        }
        const summary=added?`${added} foto ditambahkan.`:"Belum ada foto yang ditambahkan.";
        setImportStatus(failures.length?`${summary} ${failures.length} file gagal. ${failures.slice(0,3).join(" · ")}`:summary);
      } finally {setProgress(null);}
    });
  }

  async function remove(id) {
    try {
      await run(async () => {
        for (const photo of id ? [localPhotos.current.get(id)].filter(Boolean) : localPhotos.current.values()) {
          releasePhoto(photo);
          localPhotos.current.delete(photo.id);
        }
        const remaining = id ? photos.filter(photo => photo.id !== id) : [];
        const order = id ? manual.filter(key => key !== id) : [];
        setPhotos(remaining);
        setManual(order);
        if (sort === "manual" && !order.length) setSort("date");
        if (!id || selected === id) setSelected(null);
        if (!id) {
          setStatus("");
          setImportStatus("");
        }
      });
    } catch (error) { setStatus(error.message); }
  }

  function moveTo(id, target, after = false) {
    const ids = ordered.map(photo => photo.id);
    const from = ids.indexOf(id);
    if (operation.current || from < 0 || !ids.includes(target) || id === target) return;
    stop();
    ids.splice(from, 1);
    const to = ids.indexOf(target) + Number(after);
    ids.splice(to, 0, id);
    setManual(ids);
    setSort("manual");
    setStatus(`${ordered[from].name} sekarang di posisi ${to + 1} dari ${ids.length}.`);
  }

  function move(id, direction) {
    const from = ordered.findIndex(photo => photo.id === id);
    const neighbor = ordered[from + direction];
    if (from >= 0 && neighbor) moveTo(id, neighbor.id, direction > 0);
  }

  function select(id) { stop(); setSelected(id); }
  function seek(index) { select(ready[index]?.id); }
  function play() {
    if (playing) return stop();
    if (ready.length < 2 || operation.current) return;
    let index = frame < 0 || frame === ready.length - 1 ? 0 : frame;
    setPlaying(true);
    setSelected(ready[index++].id);
    playback.current = setInterval(() => {
      if (index >= ready.length) return stop();
      setSelected(ready[index++].id);
    }, 1000 / rate);
  }

  async function align(id, eyes) {
    return run(async () => {
      const old = localPhotos.current.get(id);
      const photo = { ...old, eyes, status:"Selaras manual", version:old.version+1 };
      photo.frame = URL.createObjectURL(await renderBlob(photo,defaultAppearance));
      if(old.frame) URL.revokeObjectURL(old.frame);
      localPhotos.current.set(id,photo);
      setPhotos(list => list.map(entry => entry.id === id ? photo : entry));
      setSelected(photo.id);
      return photo;
    });
  }

  async function getVideo() {
    return run(async () => {
      if (video.current?.key === key) return video.current.url;
      const url = URL.createObjectURL(await encodeVideo(ready,rate,appearance));
      video.current = { key, url };
      return url;
    });
  }

  return {
    photos, ordered, ready, current, frame, rate, seconds, duration, sort, manual, playing, loaded, busy, status, progress,
    timing, appearance, encoderReady, modelError, add, remove, move, moveTo, align, select, seek, play, stop, getVideo, setStatus,
    importStatus, importDisabled: busy,
    changeTiming: value => { stop(); setTiming(value); },
    changeAppearance: value => { stop(); setAppearance(value); },
    changeSort: value => { stop(); setSort(value); },
  };
}
