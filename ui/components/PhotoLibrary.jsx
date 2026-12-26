import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Choice } from "./Controls.jsx";
import { photoUrl } from "../workspace.js";

export function PhotoLibrary({ workspace, picker, onEdit, onClear, onSelect }) {
  const { ordered, ready, sort, manual, progress, loaded, busy, modelError } = workspace;
  const [dragging, setDragging] = useState(false);
  const [dragged, setDragged] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const rows = useRef(new Map());
  const photoList = useRef(null);
  const activeDrag = useRef(null);
  const pointer = useRef(null);
  const scrollLoop = useRef(0);
  const [menu, setMenu] = useState(null);
  const menuNode = useRef(null);
  const positionCache = useRef(new Map());
  const sequence = ordered.map(photo => photo.id).join(",");
  const disabled = busy || !loaded;
  const sortOptions = [
    { value: "date", label: "Tanggal pengambilan" },
    { value: "name", label: "Nama file" },
    { value: "import", label: "Urutan masuk" },
    { value: "manual", label: "Urutan manual", disabled: !manual.length },
  ];
  function move(id, direction) {
    workspace.move(id, direction);
    requestAnimationFrame(() => {
      const row = rows.current.get(id);
      const target = row?.querySelector(direction < 0 ? ".move-up" : ".move-down");
      (target?.disabled ? row.querySelector(".row-select") : target)?.focus();
    });
  }
  useLayoutEffect(() => {
    const previous = positionCache.current;
    const next = new Map();
    for (const [id, row] of rows.current) {
      const top = row.offsetTop;
      next.set(id, top);
      if (previous.has(id) && previous.get(id) !== top) {
        row.getAnimations().forEach(animation => animation.cancel());
        row.animate([{ transform: `translateY(${previous.get(id) - top}px)` },
          { transform: "translateY(0)" }], { duration: 280, easing: "cubic-bezier(.2,.7,.3,1)" });
      }
    }
    positionCache.current = next;
  }, [sequence]);

  function startDrag(id, pointer = null) {
    setMenu(null);
    activeDrag.current = { id, pointer };
    setDragged(id);
    cancelAnimationFrame(scrollLoop.current);
    scrollLoop.current = requestAnimationFrame(scrollWhileDragging);
  }
  function clearDrag() {
    cancelAnimationFrame(scrollLoop.current);
    pointer.current = null;
    activeDrag.current = null;
    setDragged(null);
    setDropTarget(null);
  }
  function scrollWhileDragging() {
    if (!activeDrag.current) return;
    const point = pointer.current;
    const list = photoList.current;
    if (point && list) {
      const box = list.getBoundingClientRect();
      const top = Math.max(0, box.top);
      const bottom = Math.min(window.innerHeight, box.bottom);
      const y = point.y;
      if (bottom > top && point.x >= box.left && point.x <= box.right && y >= top - 24 && y <= bottom + 24) {
        const edge = Math.min(64, (bottom - top) / 3);
        const speed = y < top + edge ? -Math.min(24, (top + edge - y) * .38)
          : y > bottom - edge ? Math.min(24, (y - bottom + edge) * .38) : 0;
        if (speed) {
          const before = list.scrollTop;
          list.scrollTop += speed;
          if (before === list.scrollTop && (y < 64 || y > window.innerHeight - 64)) window.scrollBy(0, speed);
          const hitY = Math.max(top + 1, Math.min(bottom - 1, y));
          dropAt(document.elementFromPoint(point.x, hitY)?.closest(".photo"), hitY, false);
        }
      }
    }
    scrollLoop.current = requestAnimationFrame(scrollWhileDragging);
  }
  useEffect(() => () => cancelAnimationFrame(scrollLoop.current), []);
  function dropAt(row, y, commit) {
    if (!activeDrag.current || !row || !photoList.current?.contains(row)) {
      setDropTarget(null);
      return;
    }
    const id = row.dataset.photoId;
    const rect = row.getBoundingClientRect();
    const after = y > rect.top + rect.height / 2;
    if (commit) workspace.moveTo(activeDrag.current.id, id, after);
    else setDropTarget(previous => id === activeDrag.current.id ? null :
      previous?.id === id && previous.after === after ? previous : { id, after });
  }
  function moveTouch(event, commit) {
    if (activeDrag.current?.pointer !== event.pointerId) return;
    pointer.current = { x: event.clientX, y: event.clientY };
    const node = document.elementFromPoint(event.clientX, event.clientY);
    dropAt(node?.closest(".photo"), event.clientY, commit);
    if (commit) clearDrag();
  }
  function openMenu(event, id, keyboard = false) {
    if (disabled) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    setMenu({ id, trigger: rows.current.get(id)?.querySelector(".drag-handle") ?? event.currentTarget, x: keyboard ? rect.left : event.clientX,
      y: keyboard ? rect.bottom + 4 : event.clientY });
  }
  useLayoutEffect(() => {
    if (!menu) return;
    const node = menuNode.current;
    const box = node.getBoundingClientRect();
    node.style.left = `${Math.max(8, Math.min(menu.x, innerWidth - box.width - 8))}px`;
    node.style.top = `${Math.max(8, Math.min(menu.y, innerHeight - box.height - 8))}px`;
    (node.querySelector("button:not(:disabled)") ?? node).focus();
    function outside(event) { if (!node.contains(event.target)) setMenu(null); }
    function dismiss() { setMenu(null); }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", dismiss);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", dismiss);
    };
  }, [menu]);
  function menuMove(target, after) {
    workspace.moveTo(menu.id, target, after);
    requestAnimationFrame(() => {
      const row = rows.current.get(menu.id);
      row?.scrollIntoView({ block: "nearest" });
      row?.querySelector(".drag-handle")?.focus({ preventScroll: true });
    });
    setMenu(null);
  }
  return <section className="library" id="panel-photos" aria-labelledby="photos-title">
    <header className="section-head"><h2 id="photos-title">Foto</h2><span>{ordered.length ? `${ready.length}/${ordered.length} foto siap` : "Belum ada foto"}</span></header>
    <label htmlFor="photo-input" className={`dropzone${dragging ? " dragging" : ""}${ordered.length ? " populated" : ""}`}
      onDragOver={event => { event.preventDefault(); if (!workspace.importDisabled) setDragging(true); }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        if (!workspace.importDisabled) workspace.add(Array.from(event.dataTransfer.files));
      }}>
      <input id="photo-input" className="file-picker" type="file" ref={picker} multiple disabled={workspace.importDisabled}
        aria-label="Pilih foto atau ZIP dari perangkat" aria-describedby={!ordered.length ? "photo-input-hint photo-input-limits" : undefined}
        accept=".jpg,.jpeg,.png,.webp,.zip,image/jpeg,image/png,image/webp,application/zip"
        onChange={event => {
          const files = Array.from(event.currentTarget.files);
          event.currentTarget.value = "";
          workspace.add(files);
        }} />
      <span className="upload-button primary" aria-hidden="true">
        <span aria-hidden="true">+</span> Tambah foto atau ZIP
      </span>
      {!ordered.length && <>
        <span id="photo-input-hint" className="upload-hint">Pilih dari perangkat atau seret ke sini.</span>
        <small id="photo-input-limits">JPG, PNG, WebP hingga 30 MB per foto.<br />ZIP hingga 2 GB.</small>
      </>}
    </label>
    <p className="import-status" role="status">{progress?.label ?? workspace.importStatus}</p>
    {progress && <div className="import-progress">
      <div role="progressbar" aria-label="Progres impor foto"
        aria-valuenow={progress.ratio === null ? undefined : Math.round(progress.ratio * 100)}
        data-pending={progress.ratio === null}>
        <span style={{ width: `${(progress.ratio ?? 0) * 100}%` }} />
      </div>
    </div>}
    {modelError && <p className="notice">{modelError}</p>}
    {!!ordered.length && <>
      <div className="library-tools">
        <Choice label="Urutkan foto" value={sort} options={sortOptions} onChange={workspace.changeSort} disabled={disabled} />
        <button type="button" disabled={disabled} onClick={onClear}>Keluarkan semua</button>
      </div>
      <div className="photos" ref={photoList} onDragLeave={event => {
        if (activeDrag.current?.pointer == null && !event.currentTarget.contains(event.relatedTarget)) {
          pointer.current = null;
          setDropTarget(null);
        }
      }}>
        {ordered.map((photo, index) => <div key={photo.id} ref={node => {
          if (node) rows.current.set(photo.id, node);
          else rows.current.delete(photo.id);
        }} data-photo-id={photo.id} data-drop={dropTarget?.id === photo.id ? (dropTarget.after ? "after" : "before") : undefined}
          className={`photo${workspace.current?.id === photo.id ? " selected" : ""}${dragged === photo.id ? " dragged" : ""}`}
          onContextMenu={event => openMenu(event, photo.id)}
          onDragStart={event => {
            if (disabled || activeDrag.current?.pointer != null) { event.preventDefault(); return; }
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", photo.id);
            startDrag(photo.id);
          }}
          onDragOver={event => {
            if (!activeDrag.current) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            pointer.current = { x: event.clientX, y: event.clientY };
            dropAt(event.currentTarget, event.clientY, false);
          }}
          onDrop={event => {
            if (!activeDrag.current) return;
            event.preventDefault();
            dropAt(event.currentTarget, event.clientY, true);
            clearDrag();
          }}
          onDragEnd={clearDrag}>
          <button type="button" className="row-select" aria-label={photo.name} disabled={disabled}
            aria-current={workspace.current?.id === photo.id || undefined} onClick={() => onSelect(photo.id)}
            onKeyDown={event => {
              if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) openMenu(event, photo.id, true);
            }} />
          <button type="button" className="drag-handle" aria-label={`Geser ${photo.name}`}
            title="Seret. Gunakan tombol panah saat fokus untuk menggeser." disabled={disabled} draggable={!disabled}
            aria-haspopup="dialog" aria-expanded={menu?.id === photo.id}
            onClick={event => openMenu(event, photo.id, true)}
            onPointerDown={event => {
              if (event.pointerType === "mouse") return;
              event.currentTarget.setPointerCapture(event.pointerId);
              startDrag(photo.id, event.pointerId);
            }}
            onPointerMove={event => moveTouch(event, false)} onPointerUp={event => moveTouch(event, true)}
            onLostPointerCapture={() => { if (activeDrag.current?.pointer != null) clearDrag(); }}
            onKeyDown={event => {
              if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
              event.preventDefault();
              workspace.move(photo.id, event.key === "ArrowUp" ? -1 : 1);
            }}>⠿</button>
          <img alt="" loading="lazy" src={photoUrl(photo)} />
          <div className="photo-meta">
            <span className="photo-title" title={photo.name}>{photo.name}</span>
            <small>{photo.date && <span>{photo.date.slice(0, 10)} · </span>}
              <span className={photo.status === "Ada beberapa wajah" ? "photo-warning" : !photo.eyes ? "problem" : ""}>{photo.status}</span>
            </small>
          </div>
          <div className="photo-move">
            <button type="button" className="move-up" disabled={disabled || index === 0}
              aria-label={`Naikkan ${photo.name}`} onClick={() => move(photo.id, -1)}>↑</button>
            <button type="button" className="move-down" disabled={disabled || index === ordered.length - 1}
              aria-label={`Turunkan ${photo.name}`} onClick={() => move(photo.id, 1)}>↓</button>
          </div>
          <button type="button" disabled={disabled} aria-label={`Koreksi ${photo.name}`} onClick={() => onEdit(photo)}>Koreksi</button>
          <button type="button" disabled={disabled} aria-label={`Keluarkan ${photo.name}`} onClick={() => workspace.remove(photo.id)}>×</button>
        </div>)}
      </div>
      {menu && createPortal(<div className="photo-context" ref={menuNode} role="dialog" aria-label="Pindahkan foto" tabIndex={-1}
        onKeyDown={event => {
          if (event.key === "Escape") { event.preventDefault(); setMenu(null); menu.trigger.focus(); }
          if (event.key === "Tab") {
            const buttons = [...menuNode.current.querySelectorAll("button:not(:disabled)")];
            if (!buttons.length || event.shiftKey && document.activeElement === buttons[0] ||
                !event.shiftKey && document.activeElement === buttons.at(-1)) {
              event.preventDefault(); setMenu(null); menu.trigger.focus();
            }
          }
        }}>
        <strong>Pindahkan foto</strong>
        <button type="button" disabled={ordered[0].id === menu.id} onClick={() => menuMove(ordered[0].id, false)}>Paling atas</button>
        <button type="button" disabled={ordered.at(-1).id === menu.id} onClick={() => menuMove(ordered.at(-1).id, true)}>Paling bawah</button>
        <button type="button" disabled={!workspace.current || workspace.current.id === menu.id} onClick={() => menuMove(workspace.current.id, false)}>Sebelum foto terpilih</button>
        <button type="button" disabled={!workspace.current || workspace.current.id === menu.id} onClick={() => menuMove(workspace.current.id, true)}>Setelah foto terpilih</button>
      </div>, document.body)}
    </>}
  </section>;
}
