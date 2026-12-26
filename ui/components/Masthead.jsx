import React, { useRef } from "react";
import desktopFirst from "../assets/cover-desktop-1.webp";
import desktopSecond from "../assets/cover-desktop-2.webp";
import desktopThird from "../assets/cover-desktop-3.webp";
import mobileFirst from "../assets/cover-mobile-1.webp";
import mobileSecond from "../assets/cover-mobile-2.webp";
import mobileThird from "../assets/cover-mobile-3.webp";

const stills = [
  [desktopFirst, mobileFirst, 110, 105],
  [desktopSecond, mobileSecond, 210, 146],
  [desktopThird, mobileThird, 110, 105],
];

export function Masthead({ onImport, disabled }) {
  const movement = useRef({ x: null, letter: null });
  function flipLetter(event) {
    const letter = event.target.closest("[data-letter]");
    if (!letter) return;
    const previous = movement.current;
    if (previous.letter === letter) return;
    const direction = previous.x === null || event.clientX >= previous.x ? 1 : -1;
    movement.current = { x: event.clientX, letter };
    letter.getAnimations().forEach(animation => animation.cancel());
    letter.animate([
      { transform: "rotateY(0deg)" },
      { transform: `rotateY(${direction * 180}deg)`, offset: .5 },
      { transform: `rotateY(${direction * 360}deg)` },
    ], { duration: 460, easing: "cubic-bezier(.22,.8,.32,1)" });
  }
  return <header className="masthead">
    <div className="masthead-index">
      <span>Studio timelapse wajah</span>
      <span className="local"><i aria-hidden="true" /> Foto tidak disimpan di server</span>
    </div>
    <div className="masthead-body">
      <h1 className="wordmark" aria-label="Raut">
        <span className="wordmark-letters" aria-hidden="true" onPointerMove={flipLetter}
          onPointerLeave={() => { movement.current = { x: null, letter: null }; }}>
          {Array.from("RAUT", letter => <span key={letter} data-letter>{letter}</span>)}
        </span>
      </h1>
      <div className="masthead-stills" aria-hidden="true">
        {stills.map(([desktop, mobile, width, height]) => <picture key={desktop}>
          <source media="(max-width: 799px)" srcSet={mobile} />
          <img src={desktop} alt="" width={width} height={height} />
        </picture>)}
      </div>
      <div className="masthead-copy">
        <p><span>Setahun dalam satu <span className="cover-type">wajah.</span> Raut menjaga posisi mata tetap selaras dari foto pertama hingga terakhir.</span></p>
        <button type="button" className="masthead-cta primary" disabled={disabled} onClick={onImport}>
          Tambah foto <span className="arrow-relay" aria-hidden="true"><span>↗</span><span>↗</span></span>
        </button>
      </div>
    </div>
  </header>;
}
