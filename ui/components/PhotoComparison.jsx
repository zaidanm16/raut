import React from "react";
import { Range } from "./Controls.jsx";

export function PhotoComparison({
  before, after, alt, position, onSlide, enabled = true, playing = false, guides = false,
  imageId, sliderId, hintId,
}) {
  return <div className="viewfinder" data-comparing={enabled} data-show-before={enabled && position >= 12}
    data-show-after={enabled && position <= 88} style={{ "--split": `${position}%` }}>
    <div className="portrait-layers">
      <img key={playing ? "playback" : after} className={playing ? "" : "preview-entrance"} id={imageId}
        src={after} alt={alt} width="720" height="1280" />
      {enabled && <div className="before-layer"><img className="before-preview" src={before} alt="" width="720" height="1280" /></div>}
    </div>
    {guides && <div className="viewfinder-corners" aria-hidden="true"><i /><i /><i /><i /></div>}
    <span className="compare-label before-label" aria-hidden="true">Asli</span>
    <span className="compare-label after-label" aria-hidden="true">Selaras</span>
    <div className="compare-divider" aria-hidden="true"><span>↔</span></div>
    <Range id={sliderId} data-comparison="" value={position} onChange={onSlide} disabled={!enabled}
      aria-label="Bandingkan foto asli dan hasil penyelarasan" aria-describedby={hintId}
      aria-valuetext={`${position}% asli, ${100-position}% selaras`} />
  </div>;
}
