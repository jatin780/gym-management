"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, X, Check } from "lucide-react";

export default function CameraPhotoCapture({ onCapture }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [facingMode, setFacingMode] = useState("environment");
  const [error, setError] = useState("");

  function stopStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  async function startCamera(mode = facingMode) {
    setError("");
    stopStream();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode },
        audio: false,
      });
      streamRef.current = stream;
      setOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch (err) {
      setOpen(false);
      setError(err?.message || "Camera access denied. Use file upload instead.");
    }
  }

  function handleSwitchCamera() {
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    startCamera(next);
  }

  function handleCapture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const size = 320;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const minDim = Math.min(vw, vh);
    const sx = (vw - minDim) / 2;
    const sy = (vh - minDim) / 2;

    ctx.drawImage(video, sx, sy, minDim, minDim, 0, 0, size, size);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);

    stopStream();
    setOpen(false);
    onCapture(dataUrl);
  }

  useEffect(() => {
    return () => stopStream();
  }, []);

  return (
    <div className="space-y-2">
      {!open ? (
        <button
          type="button"
          onClick={() => startCamera(facingMode)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-500/40 bg-orange-500/10 px-3 py-2 text-xs font-semibold text-orange-300 transition hover:bg-orange-500/20"
        >
          <Camera className="h-4 w-4" />
          Take Member Photo with Camera
        </button>
      ) : (
        <div className="space-y-2 rounded-xl border border-slate-700 bg-slate-900 p-2.5">
          <video
            ref={videoRef}
            playsInline
            muted
            className="aspect-square w-full rounded-lg bg-black object-cover"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCapture}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              <Check className="h-4 w-4" />
              Capture
            </button>
            <button
              type="button"
              onClick={handleSwitchCamera}
              title="Switch Front/Back Camera"
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                stopStream();
                setOpen(false);
              }}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-rose-400 hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      {error && <p className="text-[11px] text-amber-300">{error}</p>}
    </div>
  );
}
