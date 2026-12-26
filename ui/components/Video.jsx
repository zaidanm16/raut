import React, { useEffect, useRef, useState } from "react";
import { Modal, Range } from "./Controls.jsx";
import { Segmented, SliderField } from "./Appearance.jsx";
import { clamp, maxRate, minRate } from "../workspace.js";

export function VideoExport({ workspace, onDownload }) {
  const [settings, setSettings] = useState(false);
  const { rate, seconds, timing, duration, ready, photos, loaded, busy, encoderReady } = workspace;
  const minSeconds = Math.max(.01, Math.ceil(ready.length / maxRate * 100) / 100);
  const maxSeconds = Math.max(minSeconds, ready.length ? ready.length / minRate : 120);
  const shownSeconds = clamp(timing.value, minSeconds, maxSeconds);
  const rateLabel = new Intl.NumberFormat("id", { maximumFractionDigits: 2 }).format(rate);
  const disabled = busy || !encoderReady || ready.length < 2;
  let note = "Tambahkan minimal dua foto untuk membuat video.";
  if (loaded && !encoderReady) note = "Browser ini tidak mendukung encode MP4 H.264. Coba Chrome atau Edge terbaru melalui HTTPS.";
  else if (photos.length >= 2 && ready.length < 2) note = "Selaraskan minimal dua foto untuk membuat video.";
  else if (ready.length >= 2 && ready.length < photos.length) note = `Video memakai ${ready.length} foto yang sudah selaras. Koreksi ${photos.length - ready.length} foto sisanya untuk memasukkannya.`;
  else if (ready.length >= 2) note = `Video memakai semua ${ready.length} foto sesuai urutan saat ini.`;

  return <section className="export" aria-labelledby="export-title">
    <header className="section-head"><h2 id="export-title">Simpan video</h2><span>MP4 · 9:16</span></header>
    <div className="export-settings">
      <div className="duration">Perkiraan durasi<strong>{duration} detik</strong></div>
      <button type="button" className="settings-trigger" aria-expanded={settings} aria-controls="video-settings"
        onClick={() => setSettings(!settings)}>Durasi &amp; kecepatan <span>{rateLabel} foto/detik <span aria-hidden="true">{settings ? "−" : "+"}</span></span></button>
      {settings && <div id="video-settings" className="settings-panel">
        <Segmented label="Atur berdasarkan" value={timing.mode} disabled={busy}
          options={[["rate", "Kecepatan"], ["duration", "Durasi"]]}
          onChange={mode => workspace.changeTiming({ mode, value: mode === "rate" ? rate : clamp(seconds || 10, minSeconds, maxSeconds) })} />
        {timing.mode === "rate" ?
          <SliderField label="Kecepatan video" value={rate} min={minRate} max={maxRate} step={.1} unit="foto/detik"
            onChange={value => workspace.changeTiming({ mode: "rate", value })} disabled={busy} /> :
          <SliderField label="Durasi target" value={shownSeconds} min={minSeconds} max={maxSeconds} step={.01} unit="detik"
            onChange={value => workspace.changeTiming({ mode: "duration", value })} disabled={busy} />}
      </div>}
    </div>
    <div className="export-actions">
      <button type="button" className="primary" disabled={disabled} onClick={onDownload}>Unduh MP4 <span aria-hidden="true">↓</span></button>
    </div>
    <p className="note">{note}</p>
  </section>;
}

function timestamp(seconds) {
  const safe = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

function defaultFileName() {
  const date = new Date();
  const pad = value => String(value).padStart(2, "0");
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(pad).join("");
  const time = [date.getHours(), date.getMinutes(), date.getSeconds()].map(pad).join("");
  return `raut-${day}-${time}.mp4`;
}

function mp4FileName(value, fallback) {
  const name = Array.from(value, character =>
    character.charCodeAt(0) < 32 || '<>:"/\\|?*'.includes(character) ? "-" : character,
  ).join("").trim().replace(/(?:\.mp4)+$/i, "").trim().replace(/[. ]+$/g, "");
  if (!name) return fallback;
  const reserved = /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(name);
  return `${reserved ? "_" : ""}${name}.mp4`;
}

export function VideoPlayer({ preview, onClose }) {
  const media = useRef(null);
  const surface = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [full, setFull] = useState(false);
  const [length, setLength] = useState(0);
  const [time, setTime] = useState(0);
  const [error, setError] = useState("");
  const [suggestedName] = useState(defaultFileName);
  const [fileName, setFileName] = useState(suggestedName);
  useEffect(() => {
    if (preview.url) media.current?.play().catch(() => {});
  }, [preview.url]);
  useEffect(() => {
    const node = surface.current;
    function syncFullscreen() { setFull(document.fullscreenElement === node); }
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      if (document.fullscreenElement === node) document.exitFullscreen().catch(() => {});
    };
  }, []);
  const available = !!preview.url && !error;
  function playPause() {
    const video = media.current;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }
  function save(event) {
    event.preventDefault();
    if (!preview.url) return;
    const link = document.createElement("a");
    link.href = preview.url;
    link.download = mp4FileName(fileName, suggestedName);
    link.click();
  }
  async function toggleFullscreen() {
    if (document.fullscreenElement === surface.current) {
      await document.exitFullscreen().catch(() => setFull(false));
    } else if (full) setFull(false);
    else if (surface.current.requestFullscreen) {
      await surface.current.requestFullscreen().catch(() => setFull(true));
    } else setFull(true);
  }
  return <Modal label="Pratinjau MP4" className={`video-dialog${full ? " expanded" : ""}`} onClose={onClose}>
    <div className="media-surface" ref={surface}>
    <div className="screening">
      {preview.url && <video ref={media} src={preview.url} playsInline preload="metadata" hidden={!available}
        aria-label="Video timelapse Raut"
        onLoadedMetadata={event => setLength(event.currentTarget.duration)}
        onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onError={() => setError("Browser tidak bisa memutar video ini. Unduh MP4 untuk membukanya di pemutar lain.")} />}
      {!available && <p className="video-message" role="status">{error || preview.error || "Membuat video…"}</p>}
    </div>
    {available && <div className="media-controls">
      <button type="button" className="icon-button" aria-label={playing ? "Jeda video" : "Putar video"} onClick={playPause}>{playing ? "Ⅱ" : "▷"}</button>
      <Range aria-label="Posisi pemutaran video" value={time} max={length} step="0.01" disabled={!length}
        onChange={value => { media.current.currentTime = value; setTime(value); }} />
      <output>{timestamp(time)} / {timestamp(length)}</output>
      <button type="button" className="icon-button" aria-label={full ? "Keluar dari layar penuh" : "Layar penuh"}
        aria-pressed={full} onClick={toggleFullscreen}>{full ? "↙" : "⛶"}</button>
    </div>}
    </div>
    <div className="screening-footer">
      <span className="note">{preview.info}</span>
    </div>
    <form className="video-download" onSubmit={save}>
      <label>Nama file MP4
        <input type="text" value={fileName} placeholder={suggestedName} maxLength={120}
          autoComplete="off" spellCheck={false} onChange={event => setFileName(event.target.value)} />
      </label>
      <button type="submit" className="primary" disabled={!preview.url}>Simpan MP4 <span aria-hidden="true">↓</span></button>
    </form>
  </Modal>;
}
