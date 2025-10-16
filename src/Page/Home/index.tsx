import { Camera, Video, Zap } from "lucide-react";
import React from "react";
import "./home.scss";

const Home = () => {
  const handleNavigate = (path: string) => {
    // Sử dụng window.location hoặc react-router-dom navigate
    window.location.href = path;
  };

  return (
    <div className="home-container">
      <div className="background-gradient"></div>

      <div className="content-wrapper">
        <header className="hero-section">
          <div className="hero-icon">🍓</div>
          <h1 className="hero-title">YOLO 11 Strawberry Detection</h1>
          <p className="hero-subtitle">
            Hệ thống nhận diện chất lượng dâu tây thông minh
          </p>
          <p className="hero-description">
            Sử dụng công nghệ AI tiên tiến để phát hiện và phân loại dâu tây
            Ripe (chín) và Unripe (chưa chín) với độ chính xác cao
          </p>
        </header>

        <div className="features-grid">
          <div
            className="feature-card camera-card"
            onClick={() => handleNavigate("/image")}
          >
            <div className="card-icon-wrapper">
              <Camera className="card-icon" size={48} />
            </div>
            <h2 className="card-title">Camera & Upload</h2>
            <p className="card-description">
              Chụp ảnh trực tiếp từ camera hoặc tải ảnh lên để phát hiện dâu tây
            </p>
            <div className="card-features">
              <span className="feature-tag">📸 Camera</span>
              <span className="feature-tag">📤 Upload</span>
              <span className="feature-tag">🎯 Detection</span>
            </div>
            <button className="card-button">
              Bắt đầu
              <span className="button-arrow">→</span>
            </button>
          </div>

          <div
            className="feature-card realtime-card"
            onClick={() => handleNavigate("/realtime")}
          >
            <div className="card-icon-wrapper">
              <Zap className="card-icon" size={48} />
            </div>
            <h2 className="card-title">Real-time Detection</h2>
            <p className="card-description">
              Phát hiện dâu tây theo thời gian thực với webcam, hiển thị kết quả
              ngay lập tức
            </p>
            <div className="card-features">
              <span className="feature-tag">⚡ Real-time</span>
              <span className="feature-tag">🎥 Webcam</span>
              <span className="feature-tag">📊 Live Stats</span>
            </div>
            <button className="card-button">
              Khởi động
              <span className="button-arrow">→</span>
            </button>
          </div>

          <div className="feature-card video-card disabled">
            <div className="card-icon-wrapper">
              <Video className="card-icon" size={48} />
            </div>
            <h2 className="card-title">Video Upload</h2>
            <p className="card-description">
              Tải video lên để phân tích và phát hiện dâu tây trong toàn bộ
              video
            </p>
            <div className="card-features">
              <span className="feature-tag">🎬 Video</span>
              <span className="feature-tag">📈 Analysis</span>
              <span className="feature-tag">💾 Export</span>
            </div>
            <button className="card-button" disabled>
              Sắp ra mắt
              <span className="button-arrow">→</span>
            </button>
          </div>
        </div>

        <footer className="home-footer">
          <div className="footer-stats">
            <div className="stat-item">
              <div className="stat-number">99%</div>
              <div className="stat-label">Độ chính xác</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">&lt;100ms</div>
              <div className="stat-label">Thời gian xử lý</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">2</div>
              <div className="stat-label">Phân loại</div>
            </div>
          </div>
          <p className="footer-text">
            Powered by YOLOv11 • FastAPI • React TypeScript
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Home;
