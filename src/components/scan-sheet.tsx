"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "../shared/i18n";
import { scanCode } from "../shared/scan";
import { Icon } from "./icons";

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorClass = { new(options: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> };

/** The page a printed code opens, or null if it isn't one of ours. Only the short code is used, never another website's address. */
function ours(value: string) {
  try {
    const code = /^\/s\/([^/]+)$/.exec(new URL(value).pathname)?.[1].toLowerCase();
    return code && scanCode.test(code) ? `/s/${code}` : null;
  } catch { return null; }
}

/** Scans the next code inside the page where the phone's browser can; otherwise explains how to use the camera app. */
export function ScanSheet({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const dialog = useRef<HTMLDialogElement>(null), video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"starting" | "on" | "blocked" | "manual">("starting"), [wrong, setWrong] = useState(false);
  const close = useCallback(() => dialog.current?.close(), []);
  useEffect(() => {
    const element = dialog.current!;
    if (!element.open) element.showModal();
    let live = true, stream: MediaStream | undefined, timer: ReturnType<typeof setTimeout>;
    (async () => {
      const Barcode = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
      const works = !!Barcode && !!navigator.mediaDevices?.getUserMedia && (await Barcode.getSupportedFormats?.().catch((): string[] => []))?.includes("qr_code");
      if (!live) return;
      if (!works) return setState("manual");
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); }
      catch { if (live) setState("blocked"); return; }
      // The sheet may have been closed while the phone was asking for permission.
      if (!live || !video.current) { stream.getTracks().forEach(track => track.stop()); return; }
      video.current.srcObject = stream;
      await video.current.play().catch(() => {});
      if (!live) return;
      setState("on");
      const detector = new Barcode({ formats: ["qr_code"] });
      const look = async () => {
        const codes = await detector.detect(video.current!).catch(() => []);
        if (!live) return;
        const path = codes.map(code => ours(code.rawValue)).find(Boolean);
        if (path) { live = false; location.assign(path); return; }
        if (codes.length) setWrong(true);
        timer = setTimeout(look, 250);
      };
      void look();
    })();
    return () => { live = false; clearTimeout(timer); stream?.getTracks().forEach(track => track.stop()); };
  }, []);
  return <dialog ref={dialog} className="scan-sheet" aria-labelledby="scan-sheet-title" onClose={onClose} onClick={event => { if (event.target === dialog.current) close(); }}>
    <div><header><h2 id="scan-sheet-title">{t("list.scan")}</h2><button type="button" aria-label={t("list.close")} onClick={close}><Icon name="close" size={22}/></button></header>
      <video ref={video} muted playsInline hidden={state !== "on"}/>
      <p role="status">{state === "starting" ? t("scan.starting") : state === "on" ? t(wrong ? "scan.wrong" : "scan.point") : state === "blocked" ? t("scan.blocked") : t("scan.manual")}</p></div>
  </dialog>;
}
