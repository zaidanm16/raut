import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useWorkspace } from "./workspace.js";
import { Masthead } from "./components/Masthead.jsx";
import { PhotoPreview } from "./components/PhotoPreview.jsx";
import { PhotoLibrary } from "./components/PhotoLibrary.jsx";
import { Editor } from "./components/Editor.jsx";
import { VideoExport, VideoPlayer } from "./components/Video.jsx";
import { Appearance } from "./components/Appearance.jsx";
import { Modal } from "./components/Controls.jsx";
import "./styles.css";

function App() {
  const workspace = useWorkspace();
  const picker = useRef(null);
  const [editorPhoto, setEditorPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [panel, setPanel] = useState("preview");

  useEffect(() => {
    const selector = "button:not(.row-select, .drag-handle, .eye-marker, .choice button, .settings-trigger, :disabled), .upload-button, .segment > span";
    function setOrigin(event) {
      if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
      const button = event.target.closest(selector);
      if (!button || button.contains(event.relatedTarget)) return;
      const rect = button.getBoundingClientRect();
      const x = Math.min(100, Math.max(0, (event.clientX - rect.left) / rect.width * 100));
      const y = Math.min(100, Math.max(0, (event.clientY - rect.top) / rect.height * 100));
      button.style.setProperty("--fill-x", `${x}%`);
      button.style.setProperty("--fill-y", `${y}%`);
    }
    document.addEventListener("pointerover", setOrigin);
    return () => document.removeEventListener("pointerover", setOrigin);
  }, []);

  function onImport() {
    setPanel("photos");
    picker.current.click();
  }
  async function previewVideo() {
    const info = `${workspace.ready.length} foto · ${workspace.duration} detik · 720 × 1280`;
    setPreview({ info });
    try {
      const url = await workspace.getVideo();
      setPreview(state => state ? { info, url } : null);
    } catch (error) {
      setPreview(state => state ? { info, error: error.message } : null);
    }
  }

  return <>
    <Masthead onImport={onImport} disabled={workspace.importDisabled} />
    <main>
      <nav className="workspace-nav" aria-label="Panel ruang kerja">
        {[["preview", "Pratinjau"], ["photos", "Foto"], ["settings", "Pengaturan"]].map(([key, label]) =>
          <button type="button" key={key} aria-pressed={panel === key} aria-controls={`panel-${key}`}
            onClick={() => setPanel(key)}>{label}</button>)}
      </nav>
      <div className="workspace" data-panel={panel}>
        <PhotoPreview key={workspace.current ? "photos" : "example"} photo={workspace.current} layout={workspace.appearance} playing={workspace.playing}
          frame={workspace.frame} count={workspace.ready.length} onPlay={workspace.play} onSeek={workspace.seek} busy={workspace.busy} />
        <div className="controls">
          <PhotoLibrary workspace={workspace} picker={picker} onSelect={id => { workspace.select(id); setPanel("preview"); }}
            onClear={() => { workspace.stop(); setConfirm(true); }}
            onEdit={photo => { workspace.stop(); setEditorPhoto(photo.id); }} />
          <div className="adjustments" id="panel-settings" tabIndex={0} aria-label="Pengaturan dan ekspor">
            <Appearance value={workspace.appearance} onChange={workspace.changeAppearance} disabled={workspace.busy} />
            <VideoExport workspace={workspace} onDownload={previewVideo} />
            <p className="status" role="status">{workspace.status}</p>
          </div>
        </div>
      </div>
    </main>
    {editorPhoto && <Editor id={editorPhoto} photos={workspace.ordered} appearance={workspace.appearance} onNavigate={setEditorPhoto} busy={workspace.busy} onSave={workspace.align} onClose={() => setEditorPhoto(null)} />}
    {preview && <VideoPlayer preview={preview} onClose={() => setPreview(null)} />}
    {confirm && <Modal label="Keluarkan semua foto?" onClose={() => setConfirm(false)}>
      <p className="confirm-copy">Raut akan mengosongkan sesi ini. File asli di perangkat tetap ada.</p>
      <div className="dialog-actions">
        <button type="button" onClick={() => setConfirm(false)}>Batal</button>
        <button type="button" className="primary" onClick={() => { setConfirm(false); workspace.remove(); }}>Keluarkan semua</button>
      </div>
    </Modal>}
  </>;
}

createRoot(document.getElementById("root")).render(<App />);
