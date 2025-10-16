import React, {
  useRef,
  useState,
  useEffect,
  ChangeEvent,
  DragEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import "./image.scss";

// Types
interface Detection {
  label: string;
  confidence: number;
  emoji: string;
}

interface DetectionResponse {
  image_url?: string;
  results?: Detection[];
}

interface StatusType {
  message: string;
  type: "loading" | "success" | "error" | "";
}

const ImagePage: React.FC = () => {
  const API_URL = process.env.REACT_APP_API_URL;
  const navigate = useNavigate();

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // States
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [resultImageUrl, setResultImageUrl] = useState<string>(
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23333' width='100' height='100'/%3E%3C/svg%3E"
  );
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [uploadStatus, setUploadStatus] = useState<StatusType>({
    message: "",
    type: "",
  });
  const [detections, setDetections] = useState<Detection[]>([]);
  const [stats, setStats] = useState({ ripe: 0, unripe: 0, total: 0 });
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);

  // Handle file upload box click
  const handleUploadBoxClick = () => {
    fileInputRef.current?.click();
  };

  // Handle file select
  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  // Handle drag events
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  // Process file
  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      showStatus("❌ Vui lòng chọn file ảnh", "error");
      return;
    }

    setSelectedFile(file);
    setFileName(`📄 ${file.name}`);

    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setPreviewUrl(e.target.result as string);
      }
    };
    reader.readAsDataURL(file);

    // Stop camera if running
    if (stream) {
      stopCamera();
    }

    resetResults();
  };

  // Start camera
  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      setStream(mediaStream);
      setIsCameraActive(true);
      setPreviewUrl("");
      setFileName("");
      setSelectedFile(null);
    } catch (error) {
      console.error("Camera error:", error);
      showStatus(`❌ Không thể bật camera: ${error}`, "error");
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  // Capture photo from camera
  const capturePhoto = async () => {
    if (!stream || !videoRef.current || !canvasRef.current) {
      showStatus("❌ Camera chưa bật", "error");
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;

    canvas.width = vw;
    canvas.height = vh;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0, vw, vh);

      const dataUrl = canvas.toDataURL("image/jpeg");
      setPreviewUrl(dataUrl);
      setFileName(`📷 Capture ${new Date().toLocaleTimeString()}`);

      canvas.toBlob(
        async (blob) => {
          if (!blob) {
            showStatus("❌ Lỗi chuyển ảnh", "error");
            return;
          }

          await uploadToBackend(blob, "capture.jpg");
        },
        "image/jpeg",
        0.9
      );
    }
  };

  // Upload image to backend
  const uploadImage = async () => {
    if (!selectedFile) return;
    await uploadToBackend(selectedFile, selectedFile.name);
  };

  // Common upload function
  const uploadToBackend = async (file: Blob, filename: string) => {
    try {
      showStatus("⏳ Đang xử lý...", "loading");

      const formData = new FormData();
      formData.append("file", file, filename);

      const response = await fetch(`${API_URL}/predict/image`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Server ${response.status}`);
      }

      const data: DetectionResponse = await response.json();

      if (data.image_url) {
        const imageUrl = data.image_url.startsWith("http")
          ? data.image_url
          : `${API_URL}${data.image_url}`;
        setResultImageUrl(imageUrl);
      } else {
        showStatus("⚠️ Server không trả ảnh kết quả", "error");
      }

      updateStats(data.results || []);
      showStatus("✅ Phát hiện xong", "success");
      setTimeout(() => setUploadStatus({ message: "", type: "" }), 1800);
    } catch (error) {
      console.error("Upload error:", error);
      showStatus(`❌ Lỗi: ${error}`, "error");
    }
  };

  // Update statistics
  const updateStats = (detectionResults: Detection[]) => {
    if (!detectionResults || detectionResults.length === 0) {
      setStats({ ripe: 0, unripe: 0, total: 0 });
      setDetections([]);
      return;
    }

    const ripe = detectionResults.filter((d) => d.label === "ripe").length;
    const unripe = detectionResults.filter((d) => d.label === "unripe").length;

    setStats({
      ripe,
      unripe,
      total: detectionResults.length,
    });

    setDetections(detectionResults);
  };

  // Reset results
  const resetResults = () => {
    setResultImageUrl(
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23333' width='100' height='100'/%3E%3C/svg%3E"
    );
    setUploadStatus({ message: "", type: "" });
    updateStats([]);
  };

  // Clear all
  const clearImage = () => {
    setSelectedFile(null);
    setFileName("");
    setPreviewUrl("");
    resetResults();

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    if (stream) {
      stopCamera();
    }
  };

  // Show status message
  const showStatus = (
    message: string,
    type: "loading" | "success" | "error"
  ) => {
    setUploadStatus({ message, type });
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  return (
    <div className="image-page">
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

      <div className="container">
        {/* Upload / Camera Section */}
        <div className="upload-section">
          <div className="section-title">📤 Upload Image / Camera</div>

          <div
            className={`upload-box ${isDragOver ? "dragover" : ""}`}
            onClick={handleUploadBoxClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="upload-icon">📁</div>
            <div className="upload-text">Kéo thả ảnh hoặc click để chọn</div>
            <div className="upload-hint">Hoặc bật camera bên dưới và chụp</div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            style={{ display: "none" }}
          />

          {previewUrl && (
            <img src={previewUrl} alt="Preview" className="preview-img" />
          )}

          {fileName && <div className="file-name">{fileName}</div>}

          {/* Camera */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="camera-stream"
            style={{ display: isCameraActive ? "block" : "none" }}
          />
          <canvas ref={canvasRef} style={{ display: "none" }} />

          <div className="controls">
            <button
              className="btn-primary"
              onClick={startCamera}
              disabled={isCameraActive}
            >
              ▶ Start Camera
            </button>
            <button
              className="btn-ghost"
              onClick={stopCamera}
              disabled={!isCameraActive}
            >
              ■ Stop Camera
            </button>
            <button
              className="btn-primary"
              onClick={capturePhoto}
              disabled={!isCameraActive}
            >
              📸 Capture & Detect
            </button>
            <button
              className="btn-primary"
              onClick={uploadImage}
              disabled={!selectedFile}
            >
              🚀 Upload & Detect
            </button>
            <button
              className="btn-danger"
              onClick={clearImage}
              disabled={!selectedFile && !previewUrl && !isCameraActive}
            >
              🗑️ Clear
            </button>
          </div>

          {uploadStatus.type && (
            <div className={`status ${uploadStatus.type}`}>
              {uploadStatus.message}
            </div>
          )}
        </div>

        {/* Result Section */}
        <div className="result-section">
          <div className="section-title">🎯 Detection Results</div>
          <img src={resultImageUrl} alt="Result" className="result-img" />

          <div className="stats">
            <div className="stat-box">
              <div className="stat-label">Ripe 🍓</div>
              <div className="stat-value">{stats.ripe}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Unripe 🍃</div>
              <div className="stat-value">{stats.unripe}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Total</div>
              <div className="stat-value">{stats.total}</div>
            </div>
          </div>

          <div style={{ marginTop: "12px" }}>
            <div
              style={{ fontWeight: "bold", marginBottom: "8px", color: "#333" }}
            >
              Kết quả phát hiện:
            </div>
            <div className="detections-list">
              {detections.length === 0 ? (
                <p style={{ color: "#999", textAlign: "center" }}>
                  Không có phát hiện
                </p>
              ) : (
                detections.map((det, index) => (
                  <div
                    key={index}
                    className={`detection-item ${
                      det.label === "ripe"
                        ? "detection-ripe"
                        : "detection-unripe"
                    }`}
                  >
                    <div>
                      <span className="detection-label">
                        {det.label.toUpperCase()}
                      </span>
                      <span className="emoji">{det.emoji || ""}</span>
                    </div>
                    <div className="detection-confidence">
                      {det.confidence}%
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImagePage;
