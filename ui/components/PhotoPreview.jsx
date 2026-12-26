import React, { useEffect, useState } from "react";
import { defaultAppearance, photoLook, photoUrl } from "../workspace.js";
import { alignedExample, originalExample } from "../browser/assets.js";
import { eyeSpacing } from "../browser/image.js";
import { renderBlob } from "../browser/project.js";
import { Range } from "./Controls.jsx";
import { PhotoComparison } from "./PhotoComparison.jsx";

// The example is already framed. Anchor its adjustments to the default output coordinates.
const exampleEyes = [
  [(1 - eyeSpacing) / 2, defaultAppearance.offset / 100],
  [(1 + eyeSpacing) / 2, defaultAppearance.offset / 100],
];

export function PhotoPreview({ photo, layout, playing, frame, count, onPlay, onSeek, busy }) {
  const [split, setSplit] = useState(null);
  const example = !photo;
  const compare = example || Boolean(photo.eyes && !playing);
  const position = compare ? split ?? (example ? 46 : 0) : 0;
  const [styled, setStyled] = useState(null);
  const hasLook = photoLook(layout);
  useEffect(() => {
    if (!hasLook || (photo && !photo.eyes)) return;
    let cancelled = false;
    let url;
    const timer = setTimeout(async () => {
      try {
        const input = photo ?? { source: await (await fetch(alignedExample)).blob(), eyes: exampleEyes };
        if (cancelled) return;
        const blob = await renderBlob(input, layout);
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setStyled({ photo, layout, url });
      } catch { /* Keep the unstyled preview if rendering fails. */ }
    }, playing ? 0 : 120);
    return () => { cancelled = true; clearTimeout(timer); if (url) URL.revokeObjectURL(url); };
  }, [photo, layout, hasLook, playing]);
  const after = hasLook && styled?.photo === photo && styled?.layout === layout ? styled.url : photo ? photoUrl(photo) : alignedExample;
  const before = photo ? photoUrl(photo, true) : originalExample;

  return <section className="viewer" id="panel-preview" aria-labelledby="preview-title">
    <header className="section-head"><h2 id="preview-title">Pratinjau</h2><span>{example ? "Contoh penyelarasan" : "9:16 · 720p"}</span></header>
    <div className="stage">
      <PhotoComparison before={before} after={after} position={position} onSlide={setSplit}
        enabled={compare} playing={playing} guides={layout.frame !== "corners"} imageId="preview" sliderId="compare" hintId="compare-hint"
        alt={photo ? `${photo.eyes ? "Hasil penyelarasan" : "Foto asli"} ${photo.name}` : "Potret contoh setelah diselaraskan"} />
    </div>
    {compare && <p id="compare-hint" className="compare-hint">Geser pembatas untuk membandingkan foto asli dan hasilnya.</p>}
    <div className="transport">
      <button id="play" type="button" disabled={busy || count < 2} onClick={onPlay}>{playing ? "Jeda" : "Putar foto"}</button>
      <Range id="seek" max={Math.max(0, count - 1)} value={Math.max(0, frame)} onChange={onSeek}
        aria-label="Pilih foto untuk pratinjau" disabled={busy || count < 2} />
      <output id="position">{frame >= 0 ? frame + 1 : "–"} / {count}</output>
    </div>
  </section>;
}
