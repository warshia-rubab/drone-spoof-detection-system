
# 🚁 Drone Spoof Detection System

[![Version](https://img.shields.io/badge/version-2.4.1-blue)](https://github.com)
[![License](https://img.shields.io/badge/license-MIT-green)](https://opensource.org/licenses/MIT)
[![Python](https://img.shields.io/badge/python-3.8+-blue)](https://www.python.org/downloads/)
[![Status](https://img.shields.io/badge/status-production%20ready-brightgreen)](https://github.com)

> **Real-time GPS Spoofing Detection & Drone Security Monitoring Platform**

> ## 🎥 Live Demo

[![Watch the Demo](https://img.youtube.com/vi/jDQBIIoBVy4/0.jpg)](https://youtu.be/jDQBIIoBVy4)

*Click the image above to watch the full demo walkthrough*

---

### 📹 Demo Walkthrough

| Timestamp | Feature |
|-----------|---------|
| 0:00 | System Overview & Login |
| 0:30 | Dashboard & Simulation Controls |
| 1:00 | Starting Drone Monitoring |
| 1:30 | Live Map with Drone Tracking |
| 2:00 | Threat Detection & Alerts |
| 3:00 | Drone Details View |
| 4:00 | Analytics & Charts |
| 5:00 | System Health Monitor |

📹 **Full Video**: [Watch on YouTube](https://youtu.be/jDQBIIoBVy4)

---

## 📋 Overview

The Drone Spoof Detection System is a comprehensive, real-time cybersecurity platform designed to identify and neutralize GPS spoofing attacks targeting unmanned aerial vehicles (UAVs).

Built with Python, JavaScript, and WebSocket technology, it continuously monitors drone telemetry data, applies anomaly detection algorithms, and provides an intuitive dashboard for operators to respond to threats in real-time.

---
### 🎯 Key Features

| Feature | Description |
|---------|-------------|
| **Live Monitoring Map** | Real-time drone tracking with color-coded threat indicators |
| **ML-Powered Detection** | Random Forest classifier with ~95% accuracy |
| **Threat Alerts** | Instant notifications with probability scoring |
| **Active Drones Database** | Tabular view of all drones with status and telemetry |
| **Detection Analytics** | Time-series charts and threat level analysis |
| **System Health Monitor** | CPU, memory, and network performance gauges |
| **Replay Attack Detection** | Pattern repetition analysis for advanced threats |

---


## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐        │
│  │   Map    │ │  Alerts  │ │  Drones  │ │Analytics │        │
│  │   View   │ │  Panel   │ │ Database │ │  Charts  │        │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘        │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │ WebSocket (ws://localhost:8765)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DETECTION ENGINE                            │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │  • Rule-based Detection (40%)                          │  │
│  │  • ML Detection - Random Forest (60%)                  │  │
│  │  • Replay Attack Detection                             │  │
│  │  • Physics-based Anomaly Detection                     │  │
│  └─────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DATA ACQUISITION LAYER                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐        │
│  │   GPS    │ │Telemetry │ │  Signal  │ │  Attack  │        │
│  │   Data   │ │  Streams │ │ Strength │ │  Scenarios│        │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘        │
└─────────────────────────────────────────────────────────────────┘
```


---


## 🚀 Quick Start

### Prerequisites

- **Python 3.8+** ([Download](https://www.python.org/downloads/))
- Modern web browser (Chrome, Firefox, Edge)
- Git ([Download](https://git-scm.com/downloads/))

### Installation

```
1. **Clone the repository**


git clone https://github.com/warshia-rubab/drone-spoof-detection-system.git
cd drone-spoof-detection-system

2. Install dependencies

pip install -r requirements.txt

3. Launch the system

Windows:

Double-click LAUNCH_DASHBOARD.bat

Linux/Mac:

python websocket_bridge.py


4. Access the dashboard

Open your browser to: http://localhost:8080/login.html

🔐 Security

1. Changing the Password

2. Open login.html in a text editor

3. Save the file and restart the system

Security Recommendations for Production

☑ Enable HTTPS

☑ Restrict network access to trusted IPs

☑ Regular security updates

☑ Monitor access logs

☑ Use environment variables for sensitive data

```

---

## 🛡️ Detection Capabilities

### Attack Scenarios Detected

| Attack Type | Description | Detection Method |
|-------------|-------------|------------------|
| **Slow Drift** | Gradual GPS coordinate shift | Cumulative distance tracking |
| **Sudden Jump** | Instantaneous position change | Distance threshold (>30m) |
| **Velocity Anomaly** | Unrealistic speed changes | Speed threshold (>25 m/s) |
| **Replay Attack** | Replayed GPS signal patterns | Pattern repetition analysis |
| **Multi-path Attack** | Signal reflection errors | Signal consistency check |

### Detection Algorithm

The system uses an **ensemble approach**:

- **Rule-based Detection (40%)**: Signal strength, SNR, position jumps, velocity spikes
- **ML-based Detection (60%)**: Random Forest Classifier with 7 extracted features
- **Detection Accuracy**: ~95% on test data
  
---


## 📊 Dashboard Views

| Page | Description |
|------|-------------|
| **Control Center** | Simulation controls, filters, system status, and logs |
| **Monitoring Map** | Live tactical map with drone positions and threats |
| **Active Drones** | Tabular view of all drones with status and telemetry |
| **Analytics** | Detection rate charts, status distribution, threat analysis |
| **Drone Details** | Comprehensive per-drone telemetry and diagnostics |
| **System Health** | CPU, memory, and network performance monitoring |

---


## 📁 Project Structure

```
drone-spoof-detection-system/
├── websocket_bridge.py          # WebSocket server & API endpoints
├── spoof_simulator.py           # Attack scenario simulator
├── Detection_engine.py          # Core detection logic
├── ml_detection.py              # ML-based detection model
├── main.html                    # Main dashboard interface
├── login.html                   # Authentication portal
├── cyber_dashboard.js           # Dashboard core functionality
├── dashboard_additions.js       # Additional features & GPS handling
├── alert_manager.js             # Alert management system
├── cyber_styles.css             # Cyber-themed styling
├── LAUNCH_DASHBOARD.bat         # Windows one-click launcher
├── Project Documentations.pdf   # Full project documentation
├── requirements.txt             # Python dependencies
├── LICENSE                      # MIT License
└── README.md                    # This file
```

---


## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/status` | GET | System status and health |
| `/api/system/metrics` | GET | CPU, memory, and detection metrics |
| `/api/ml/info` | GET | ML model information |
| `/api/export/csv` | GET | Export detection history as CSV |
| `ws://localhost:8765` | WebSocket | Real-time data stream |



### WebSocket Commands

```
// Start simulation
{
  "command": "start",
  "num_drones": 6,
  "spoof_rate": 20,
  "duration": 60
}

// Stop simulation
{
  "command": "stop"
}

// Subscribe to topics
{
  "type": "subscribe",
  "topics": ["drones", "alerts", "telemetry", "system"]
}

```

---

## 🎮 Simulation Controls

| Control | Description | Default Value |
|---------|-------------|---------------|
| **Number of Drones** | Fixed at 6 drones for optimal performance | 6 |
| **Spoof Probability** | 0-100% chance of spoofing | 20% |
| **Update Frequency** | Data refresh rate in seconds | 2s |
| **Detection Algorithm** | ML, Signature-based, Hybrid, Heuristic | ML |
| **Simulation Duration** | How long the simulation runs | 60s |
| **Drone Speed Range** | Speed variation for realistic movement | 10-30 m/s |
| **Altitude Range** | Flight altitude variation | 50-150m |

---

🤝 Contributing

1. Fork the repository

2. Create a feature branch (git checkout -b feature/amazing-feature)

3. Commit changes (git commit -m 'Add amazing feature')

4. Push to branch (git push origin feature/amazing-feature)

5. Open a Pull Request

---

📝 License
This project is licensed under the MIT License - see the LICENSE file for details.

---

🙏 Acknowledgments

1. OpenStreetMap for map tiles

2. All open-source libraries used in this project

3. The cybersecurity community for inspiration
   
---

📞 Contact

Project Lead: Warshia Rubab

GitHub: @warshia-rubab

Email: warshiarubab9427@gmail.com

---

⚠️ Disclaimer
This system is designed for educational and research purposes to demonstrate GPS spoofing detection concepts. It is not a substitute for professional security solutions. Always follow proper security practices and consult with cybersecurity professionals for production deployments.

---

⭐ Star this repository if you find it useful!

Built with ❤️ for the cybersecurity community | Version 2.4.1

**You're all set!** 🎉

---
