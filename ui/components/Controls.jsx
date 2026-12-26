import React, { useEffect, useId, useRef, useState } from "react";

export function Choice({ label, value, options, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef(null);
  const current = options.find(option => option.value === value);
  function dismiss() {
    setOpen(false);
    trigger.current?.focus();
  }
  return <div className="choice" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); dismiss(); }
  }}>
    <span className="field-label" id={id + "-label"}>{label}</span>
    <button type="button" className="choice-trigger" ref={trigger} disabled={disabled}
      aria-expanded={open && !disabled} aria-controls={id + "-options"}
      aria-labelledby={`${id}-label ${id}-value`} onClick={() => setOpen(!open)}>
      <span id={id + "-value"}>{current?.label}</span><span aria-hidden="true">⌄</span>
    </button>
    <div id={id + "-options"} className="choice-options" role="group" aria-labelledby={id + "-label"} hidden={!open || disabled}>
      {options.map(option => <button type="button" key={option.value} aria-pressed={option.value === value}
        disabled={option.disabled} onClick={() => { onChange(option.value); dismiss(); }}>
        <span>{option.label}</span><span aria-hidden="true">{option.value === value ? "✓" : ""}</span>
      </button>)}
    </div>
  </div>;
}

export function Range({ value, min = 0, max = 100, onChange, ...props }) {
  return <input {...props} className="styled-range" type="range" min={min} max={max === min ? min + 1 : max}
    value={value} onChange={event => onChange(Number(event.target.value))}
    style={{ "--progress": `${max > min ? (value - min) / (max - min) * 100 : 0}%` }} />;
}

export function Modal({ label, onClose, className = "", children }) {
  const dialog = useRef(null);
  const close = useRef(null);
  const id = useId();
  useEffect(() => {
    const node = dialog.current;
    const previous = document.activeElement;
    node.showModal();
    close.current.focus();
    return () => {
      node.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  return <dialog ref={dialog} className={className} aria-labelledby={id}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dialog-head">
      <h2 id={id}>{label}</h2>
      <button type="button" className="icon-button" aria-label="Tutup" ref={close} onClick={onClose}>×</button>
    </div>
    {children}
  </dialog>;
}
