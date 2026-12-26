import React, { useId, useState } from "react";
import { clamp, defaultAppearance } from "../workspace.js";
import { Range } from "./Controls.jsx";

export function SliderField({ label, value, min, max, step = 1, unit = "", onChange, disabled }) {
  const [draft, setDraft] = useState(null);
  const id = useId();
  const format = new Intl.NumberFormat("id", { maximumFractionDigits: 2 });
  function commit() {
    if (draft !== null && draft.trim() && Number.isFinite(Number(draft))) {
      onChange(clamp(Number(draft), min, max));
    }
    setDraft(null);
  }
  return <div className="slider-field">
    <label htmlFor={id}>{label}</label>
    <div className="slider-value">
      <input type="number" id={id} inputMode="decimal" min={min} max={max} step={step} disabled={disabled}
        value={draft ?? Number(value.toFixed(2))} onChange={event => setDraft(event.target.value)}
        onBlur={commit} onKeyDown={event => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") setDraft(null);
        }} />
      {unit && <span aria-hidden="true">{unit}</span>}
    </div>
    <Range value={value} min={min} max={max} step={step} disabled={disabled} onChange={onChange}
      aria-label={`${label} (slider)`} aria-valuetext={`${format.format(value)} ${unit}`.trim()} />
  </div>;
}

export function Segmented({ label, options, value, onChange, disabled }) {
  const group = useId();
  return <fieldset className="segments" disabled={disabled}>
    <legend>{label}</legend>
    <div className="segment-options">
      {options.map(([key, text]) => <label key={key} className="segment">
        <input type="radio" name={group} value={key} checked={value === key} onChange={() => onChange(key)} />
        <span>{text}</span>
      </label>)}
    </div>
  </fieldset>;
}

export function Appearance({ value, onChange, disabled }) {
  const [expanded, setExpanded] = useState(false);
  const set = key => next => onChange({ ...value, [key]: next });
  return <section className="appearance" aria-labelledby="appearance-title">
    <header className="section-head">
      <h2 id="appearance-title">Tampilan video</h2>
      <button type="button" className="disclosure-button" aria-expanded={expanded} aria-controls="appearance-options"
        onClick={() => setExpanded(!expanded)}>{expanded ? "Tutup" : "Atur tampilan"} <span aria-hidden="true">{expanded ? "−" : "+"}</span></button>
    </header>
    {expanded && <div id="appearance-options" className="appearance-options" aria-label="Pengaturan tampilan">
      <Segmented label="Frame" value={value.frame} disabled={disabled} onChange={set("frame")}
        options={[["plain", "Polos"], ["border", "Bingkai"], ["rounded", "Sudut bulat"], ["film", "Film"], ["corners", "Garis sudut"]]} />
      {value.frame !== "plain" && <>
        <SliderField label={value.frame === "corners" ? "Panjang garis sudut" : "Tebal frame"} value={value.frameWidth} min={8} max={72} unit="px" onChange={set("frameWidth")} disabled={disabled} />
        <label className="frame-color">Warna frame <input type="color" value={value.frameColor} onChange={event => set("frameColor")(event.target.value)} disabled={disabled} /></label>
      </>}
      <Segmented label="Area kosong" value={value.fill} disabled={disabled} onChange={set("fill")}
        options={[["dark", "Gelap"], ["reflect", "Pantulan"], ["blur", "Buram"]]} />
      <p className="note">Pantulan dan buram mengisi area kosong dengan piksel dari foto.</p>
      <SliderField label="Zoom wajah" value={value.zoom} min={70} max={150} unit="%" onChange={set("zoom")} disabled={disabled} />
      <SliderField label="Posisi mata dari atas" value={value.offset} min={30} max={55} unit="%" onChange={set("offset")} disabled={disabled} />
      <Segmented label="Filter" value={value.filter} disabled={disabled} onChange={set("filter")}
        options={[["none", "Asli"], ["mono", "Hitam putih"], ["warm", "Hangat"], ["cool", "Dingin"], ["soft", "Lembut"]]} />
      {value.filter !== "none" && <SliderField label="Kekuatan filter" value={value.strength} min={0} max={100} unit="%" onChange={set("strength")} disabled={disabled} />}
      <SliderField label="Kecerahan" value={value.brightness} min={-40} max={40} unit="%" onChange={set("brightness")} disabled={disabled} />
      <SliderField label="Ketajaman dan kontras" value={value.enhance} min={0} max={100} unit="%" onChange={set("enhance")} disabled={disabled} />
      <button type="button" className="reset-appearance" disabled={disabled} onClick={() => onChange(defaultAppearance)}>Reset tampilan</button>
    </div>}
  </section>;
}
