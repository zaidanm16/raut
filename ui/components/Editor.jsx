import React, { useEffect, useRef, useState } from "react";
import { Modal } from "./Controls.jsx";
import { clamp, photoUrl } from "../workspace.js";
import { renderBlob } from "../browser/project.js";
import { PhotoComparison } from "./PhotoComparison.jsx";

const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const pointStyle = ([x,y]) => ({left:`${x*100}%`,top:`${y*100}%`});
const shift = (point, step, distance) => point.map((value, axis) => clamp(value+step[axis]*distance,0,1));

export function Editor({ photos, id, appearance, onNavigate, onSave, onClose, busy }) {
  const position = photos.findIndex(photo => photo.id === id);
  const photo = photos[position];
  const [drafts, setDrafts] = useState({});
  const [destination, setDestination] = useState(null);
  const [confirmError, setConfirmError] = useState("");
  const [saving, setSaving] = useState(false);
  if (!photo) return null;

  function changeDraft(marks) { setDrafts(current => ({...current,[id]:marks})); }
  async function save(key, marks) {
    const saved = await onSave(key, marks);
    if (saved) setDrafts(current => {
      const next = {...current};
      delete next[key];
      return next;
    });
    return saved;
  }
  function navigate(next) {
    if (Object.hasOwn(drafts,id)) {
      setConfirmError("");
      setDestination(next);
    } else onNavigate(next);
  }
  function continueToNext() {
    onNavigate(destination);
    setDestination(null);
  }
  async function saveAndContinue() {
    if (saving || drafts[id]?.length !== 2) return;
    setSaving(true);
    setConfirmError("");
    try {
      if (await save(id,drafts[id])) continueToNext();
      else setConfirmError("Posisi mata belum tersimpan. Coba lagi.");
    } catch (error) {
      setConfirmError(error.message);
    } finally { setSaving(false); }
  }

  return <><Modal label="Selaraskan mata" className="eye-editor" onClose={onClose}>
    <nav className="editor-navigation" aria-label="Pindah foto">
      <button className="editor-nav-arrow editor-nav-prev" type="button" disabled={busy || position === 0}
        onClick={() => navigate(photos[position-1].id)} aria-label="Foto sebelumnya"><span aria-hidden="true" /></button>
      <div aria-live="polite"><strong>{photo.name}</strong><span>{position+1} / {photos.length}</span></div>
      <button className="editor-nav-arrow editor-nav-next" type="button" disabled={busy || position+1 === photos.length}
        onClick={() => navigate(photos[position+1].id)} aria-label="Foto berikutnya"><span aria-hidden="true" /></button>
    </nav>
    <EyeDraft key={id} photo={photo} marks={drafts[id] ?? photo.eyes ?? noMarks} appearance={appearance}
      dirty={Object.hasOwn(drafts,id)} busy={busy} onChange={changeDraft} onSave={save} />
  </Modal>
    {destination !== null && <Modal label="Simpan sebelum pindah foto?" className="editor-confirm"
      onClose={() => { if (!saving) setDestination(null); }}>
      <p className="confirm-copy">Posisi penanda baru belum dipakai di video. Jika dilanjutkan, draf tetap ada selama modal koreksi terbuka.</p>
      {drafts[id]?.length !== 2 && <p className="note">Tandai kedua pupil untuk bisa menyimpan.</p>}
      <p role="status" className="status">{confirmError}</p>
      <div className="dialog-actions">
        <button type="button" disabled={saving} onClick={() => setDestination(null)}>Batal</button>
        <button type="button" disabled={saving} onClick={continueToNext}>Lanjut tanpa menyimpan</button>
        <button type="button" className="primary" disabled={saving || drafts[id]?.length !== 2}
          onClick={saveAndContinue}>{saving ? "Menyimpan…" : "Simpan & lanjut"}</button>
      </div>
    </Modal>}
  </>;
}

const noMarks = [];
function EyeDraft({ photo, marks, appearance, dirty, busy, onChange, onSave }) {
  const [cursor, setCursor] = useState(null);
  const [status, setStatus] = useState("");
  const [preview, setPreview] = useState({url:null,error:""});
  const [split, setSplit] = useState(0);
  const image = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    if (marks.length !== 2) {
      setPreview({url:null,error:""});
      return;
    }
    let cancelled = false, url;
    const timer = setTimeout(async () => {
      try {
        const blob = await renderBlob({...photo,eyes:marks},appearance);
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setPreview({url,error:""});
      } catch (error) {
        if (!cancelled) setPreview({url:null,error:error.message});
      }
    }, 90);
    return () => { cancelled=true; clearTimeout(timer); if (url) URL.revokeObjectURL(url); };
  }, [photo,marks,appearance]);

  function add(point) {
    if (busy) return;
    if (marks.length === 2) {
      const nearest = marks.map(mark=>Math.hypot(mark[0]-point[0],mark[1]-point[1]));
      setMark(nearest[0]<=nearest[1]?0:1,point);
    } else onChange([...marks,point]);
    setStatus("");
  }

  function setMark(index, point) {
    onChange(marks.map((mark,i)=>i===index?point:mark));
    setStatus("");
  }

  async function save() {
    try {
      if (await onSave(photo.id, marks)) setStatus("Posisi mata tersimpan.");
    } catch (error) { setStatus(error.message); }
  }

  return <>
    <p id="editor-help">Seret penanda ke pusat pupil, atau klik foto untuk menaruh penanda. Gunakan panah saat penanda fokus untuk menggesernya sedikit.</p>
    <div className="editor-panes">
      <div className="editor-pane">
        <h3>Foto asli</h3>
        <div id="edit-surface" tabIndex={0} aria-label="Tandai kedua pupil" aria-describedby="editor-help"
          onClick={event => {
            const box = image.current.getBoundingClientRect();
            if (box.width && box.height) add([clamp((event.clientX-box.left)/box.width,0,1),clamp((event.clientY-box.top)/box.height,0,1)]);
          }}
          onKeyDown={event => {
            if (event.target !== event.currentTarget) return;
            const point = cursor ?? [.5,.41];
            if (event.key === "Enter") { event.preventDefault(); add(point); }
            else if (Object.hasOwn(arrows,event.key)) { event.preventDefault(); setCursor(shift(point,arrows[event.key],.01)); }
          }}>
          <img ref={image} id="original" src={photoUrl(photo,true)} alt="Foto asli untuk dikoreksi" draggable={false}/>
          {marks.map((point,index)=><button type="button" key={index} className="eye-marker" style={pointStyle(point)}
            aria-label={`Penanda pupil ${index+1}`} disabled={busy}
            onClick={event=>event.stopPropagation()}
            onPointerDown={event=>{
              if(event.button!==0) return;
              event.stopPropagation();
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,point};
            }}
            onPointerMove={event=>{
              const state=drag.current;
              if(busy || state?.id!==event.pointerId) return;
              const box=image.current.getBoundingClientRect();
              setMark(index,[clamp(state.point[0]+(event.clientX-state.x)/box.width,0,1),
                clamp(state.point[1]+(event.clientY-state.y)/box.height,0,1)]);
            }}
            onLostPointerCapture={()=>{drag.current=null;}}
            onKeyDown={event=>{
              if(!Object.hasOwn(arrows,event.key) || busy) return;
              event.preventDefault();
              setMark(index,shift(point,arrows[event.key],event.shiftKey ? .01 : .002));
            }}/>)}
          {cursor && <span className="marker cursor" style={pointStyle(cursor)} aria-hidden="true"/>}
        </div>
      </div>
      <div className="editor-pane">
        <h3>Asli / Selaras</h3>
        <div className="editor-result">
          {preview.url ? <PhotoComparison after={preview.url} before={photoUrl(photo,true)}
            position={split} onSlide={setSplit} alt="Pratinjau hasil penyelarasan" /> :
            <p>{preview.error || (marks.length<2 ? "Tandai kedua pupil untuk melihat hasilnya." : "Menyiapkan pratinjau…")}</p>}
        </div>
      </div>
    </div>
    <p role="status" className="status editor-status">{status || (dirty ? "Perubahan belum disimpan." : "")}</p>
    <div className="dialog-actions">
      <button type="button" disabled={busy || !marks.length} onClick={()=>{onChange([]);setStatus("");}}>Hapus penanda</button>
      <button type="button" className="primary" disabled={busy || marks.length!==2 || Boolean(preview.error)} onClick={save}>Simpan posisi mata</button>
    </div>
  </>;
}
