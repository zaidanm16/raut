import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { BlobReader, BlobWriter, ZipWriter } from "@zip.js/zip.js";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({ channel: "chromium" });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, acceptDownloads: true });
  const outgoing = [];
  page.on("request", request => { if (request.method() === "POST") outgoing.push(request.url()); });
  const image = await readFile("public/contoh-selaras.webp");
  const zip = new ZipWriter(new BlobWriter(), { useWebWorkers: false });
  await zip.add("foto/di-dalam-zip.webp", new BlobReader(new Blob([image])));
  const archive = Buffer.from(await (await zip.close()).arrayBuffer());

  await page.goto(url);
  const [picker] = await Promise.all([
    page.waitForEvent("filechooser"), page.getByText("Pilih dari perangkat atau seret ke sini.").click(),
  ]);
  await picker.setFiles({ name:"contoh-selaras.webp", mimeType:"image/webp", buffer:image });
  await page.getByRole("button", { name:"contoh-selaras.webp", exact:true }).waitFor({timeout:60_000});
  await page.locator("#photo-input").setInputFiles({ name:"foto-uji.zip", mimeType:"application/zip", buffer:archive });
  await page.getByRole("button", {name:"di-dalam-zip.webp",exact:true}).waitFor();
  assert.equal(await page.getByText(/^Selaras otomatis/).count(),2);

  await page.getByRole("button", { name:"Geser di-dalam-zip.webp",exact:true })
    .dragTo(page.locator(".photo").first(), { targetPosition:{x:80,y:4} });
  await page.locator(".photo").first().getByText("di-dalam-zip.webp",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Koreksi di-dalam-zip.webp",exact:true}).click();
  const editor=page.getByRole("dialog",{name:"Selaraskan mata"});
  await editor.getByRole("img",{name:"Pratinjau hasil penyelarasan"}).waitFor();
  const marker=editor.getByRole("button",{name:"Penanda pupil 1"});
  const before=await marker.evaluate(node=>node.style.left);
  await marker.press("ArrowRight");
  assert.notEqual(await marker.evaluate(node=>node.style.left),before);
  await editor.getByRole("button",{name:"Simpan posisi mata"}).click();
  await editor.getByText("Posisi mata tersimpan.").waitFor();
  await editor.getByRole("button",{name:"Foto berikutnya"}).click();
  await editor.getByText("contoh-selaras.webp",{exact:true}).waitFor();
  await editor.getByRole("button",{name:"Tutup",exact:true}).click();
  await page.getByRole("button",{name:"Atur tampilan"}).click();
  await page.getByText("Sudut bulat",{exact:true}).click();
  await page.getByRole("button",{name:"Unduh MP4"}).click();
  await page.waitForFunction(()=>document.querySelector("video")?.readyState>=2);
  const info=await page.locator("video").evaluate(video=>[video.videoWidth,video.videoHeight]);
  assert.deepEqual(info,[720,1280]);
  await page.getByRole("textbox",{name:"Nama file MP4"}).fill("Setahun bersama Raut");
  const [download]=await Promise.all([
    page.waitForEvent("download"),page.getByRole("button",{name:"Simpan MP4"}).click(),
  ]);
  assert.equal(download.suggestedFilename(),"Setahun bersama Raut.mp4");
  assert.deepEqual(outgoing,[]);
  console.log("PASS: impor, ZIP, deteksi, pemindahan, frame, dan unduhan MP4 tanpa POST.");
} finally {
  await browser?.close();
  await server.close();
}
