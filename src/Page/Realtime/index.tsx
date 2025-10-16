import React, { useEffect, useRef, useState } from "react";
import "./realtime.scss"; // optional, if you want to add custom styles
import { useNavigate } from "react-router-dom";

type Detection = {
  label: string;
  confidence: number; // 0..1 or 0..100 (we normalize)
  emoji?: string;
};

type Props = {
  apiUrl?: string;
  frameInterval?: number;
};

export default function RealtimePage({
  apiUrl = process.env.REACT_APP_API_URL,
  frameInterval = 200,
}: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [streamActive, setStreamActive] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [ripeCount, setRipeCount] = useState(0);
  const [unripeCount, setUnripeCount] = useState(0);
  const [fps, setFps] = useState(0);
  const [totalDetections, setTotalDetections] = useState(0);
  const [detections, setDetections] = useState<Detection[]>([]);
  const frameCountRef = useRef(0);
  const lastFpsTimeRef = useRef(Date.now());
  const intervalRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    // cleanup on unmount
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = s;

      if (!videoRef.current) return;
      videoRef.current.srcObject = s;
      await videoRef.current.play();

      // set canvas size once metadata available
      const w = videoRef.current.videoWidth || 640;
      const h = videoRef.current.videoHeight || 480;

      if (canvasRef.current) {
        canvasRef.current.width = w;
        canvasRef.current.height = h;
      }
      if (!offscreenCanvasRef.current) {
        offscreenCanvasRef.current = document.createElement("canvas");
      }
      offscreenCanvasRef.current.width = w;
      offscreenCanvasRef.current.height = h;

      setStreamActive(true);
      startStreamingLoop(videoRef.current);
    } catch (err) {
      console.error("Camera start error:", err);
      alert(
        "Không thể truy cập camera. Vui lòng cấp quyền hoặc kiểm tra thiết bị."
      );
    }
  };

  const stopCamera = () => {
    setStreamActive(false);
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
  };

  const startStreamingLoop = (videoEl: HTMLVideoElement) => {
    // Use setInterval to control frame sending rate. We also draw to visible canvas each cycle.
    if (intervalRef.current) window.clearInterval(intervalRef.current);

    const sendFrame = async () => {
      try {
        // draw to visible canvas
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

        // draw to offscreen for encoding
        const off = offscreenCanvasRef.current;
        if (!off) return;
        const offCtx = off.getContext("2d");
        if (!offCtx) return;
        offCtx.drawImage(videoEl, 0, 0, off.width, off.height);

        // toBlob is async
        await new Promise<void>((resolve) => {
          off.toBlob(
            async (blob) => {
              if (!blob) return resolve();

              const form = new FormData();
              form.append("file", blob, "frame.jpg");

              try {
                const resp = await fetch(`${apiUrl}/predict/frame`, {
                  method: "POST",
                  body: form,
                });
                if (!resp.ok) {
                  // non-blocking: log and continue
                  console.warn("Backend returned non-OK", resp.status);
                  return resolve();
                }
                const data = await resp.json();

                // update result image
                if (data.frame_base64) {
                  setResultImage(`data:image/jpeg;base64,${data.frame_base64}`);
                }

                // parse detections
                const dets: Detection[] = Array.isArray(data.detections)
                  ? data.detections.map((d: any) => ({
                      label: String(d.label || ""),
                      confidence: Number(d.confidence ?? d.score ?? 0),
                      emoji: d.emoji ?? (d.label === "ripe" ? "🍓" : ""),
                    }))
                  : [];

                setDetections(dets);
                setTotalDetections(dets.length);
                setRipeCount(dets.filter((d) => d.label === "ripe").length);
                setUnripeCount(dets.filter((d) => d.label === "unripe").length);
              } catch (err) {
                console.error("Network / parsing error:", err);
              }

              // FPS counting
              frameCountRef.current += 1;
              const now = Date.now();
              if (now - lastFpsTimeRef.current >= 1000) {
                setFps(frameCountRef.current);
                frameCountRef.current = 0;
                lastFpsTimeRef.current = now;
              }

              resolve();
            },
            "image/jpeg",
            0.8
          );
        });
      } catch (err) {
        console.error("sendFrame error:", err);
      }
    };

    intervalRef.current = window.setInterval(sendFrame, frameInterval);
  };

  return (
    <div className="realtimePage max-w-6xl mx-auto p-4">
      <div className="background-gradient"></div>
      <div
        className="header"
        style={{ display: "flex", alignItems: "center", gap: 12 }}
      >
        <button
          onClick={() => navigate("/")}
          aria-label="Trở về"
          style={{
            background: "transparent",
            border: "none",
            color: "var(--accent-1, #ff5878)",
            fontWeight: 800,
            cursor: "pointer",
            fontSize: 16,
          }}
        >
          ← Trở về
        </button>
        <div>
          <h1>🍓 YOLO 11 Strawberry Detection</h1>
          <p>
            Nhận diện chất lượng dâu tây - Ripe vs Unripe (Upload hoặc Chụp bằng
            camera)
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-4 flex flex-col md:flex-row gap-6">
        {/* Left: camera */}
        <div className="flex-1">
          <div className="font-semibold mb-2">📹 Webcam Feed</div>
          <div className="bg-gray-800 rounded-md overflow-hidden border-2 border-indigo-500">
            <video
              ref={videoRef}
              className="w-full h-auto"
              style={{ display: "none" }}
              playsInline
              muted
            />
            <canvas ref={canvasRef} className="w-full h-auto bg-black" />
          </div>

          <div className="flex gap-3 mt-3">
            <button
              className={`flex-1 py-2 rounded-md font-bold ${
                streamActive
                  ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                  : "bg-indigo-600 text-white"
              }`}
              onClick={startCamera}
              disabled={streamActive}
            >
              ▶ Start Camera
            </button>
            <button
              className={`flex-1 py-2 rounded-md font-bold ${
                !streamActive
                  ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                  : "bg-red-500 text-white"
              }`}
              onClick={stopCamera}
              disabled={!streamActive}
            >
              ⏹ Stop Camera
            </button>
          </div>

          <div className="mt-2 text-sm text-gray-600">
            Tip: Allow camera access, and ensure backend is running at{" "}
            <code className="bg-gray-100 px-1 rounded">{apiUrl}</code>
          </div>
        </div>

        {/* Right: results */}
        <div className=" flex-shrink-0">
          <div className="font-semibold mb-2">🎯 Detection Results</div>
          <div className="bg-gray-50 rounded-md p-2 border">
            <div className="w-full h-full rounded-md overflow-hidden bg-white border">
              {resultImage ? (
                <img
                  src={resultImage}
                  alt="result"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  Waiting for frames...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
