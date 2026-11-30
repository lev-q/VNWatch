import { useEffect, useRef, useState } from "react";
import { M } from "@vnwatch/shared";
import { Notice } from "../components";

export function VisualCamera({
  onCapture,
}: {
  onCapture: (photo: File) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let closed = false;
    let stream: MediaStream | undefined;
    async function open() {
      try {
        const camera = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (closed || !video.current) {
          camera.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = camera;
        video.current.srcObject = camera;
        await video.current.play();
      } catch {
        if (!closed) setError(M.ANH_CAMERA_LOI);
      }
    }
    void open();
    return () => {
      closed = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);
  function capture() {
    const frame = video.current;
    if (!frame?.videoWidth) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      1440 / Math.max(frame.videoWidth, frame.videoHeight),
    );
    canvas.width = Math.round(frame.videoWidth * scale);
    canvas.height = Math.round(frame.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) return setError(M.ANH_CAMERA_LOI);
    context.drawImage(frame, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob && video.current)
          onCapture(new File([blob], "dong-ho.jpg", { type: "image/jpeg" }));
        else if (video.current) setError(M.ANH_CAMERA_LOI);
      },
      "image/jpeg",
      0.9,
    );
  }
  return (
    <div className="stack">
      {error && <Notice error>{error}</Notice>}
      <video
        className="image-preview"
        ref={video}
        playsInline
        muted
        hidden={!!error}
        onCanPlay={() => setReady(true)}
      />
      <button
        type="button"
        className="outline"
        disabled={!ready || !!error}
        onClick={capture}
      >
        Chụp ảnh
      </button>
    </div>
  );
}
