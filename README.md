# 🚁 Drone Spoof Detection System

[![Version](https://img.shields.io/badge/version-2.4.1-blue)](https://github.com)
[![License](https://img.shields.io/badge/license-MIT-green)](https://opensource.org/licenses/MIT)
[![Python](https://img.shields.io/badge/python-3.8+-blue)](https://www.python.org/downloads/)
[![Status](https://img.shields.io/badge/status-production%20ready-brightgreen)](https://github.com)

> **Real-time GPS Spoofing Detection & Drone Security Monitoring Platform**

---

## 📋 Overview

The Drone Spoof Detection System is a comprehensive, real-time cybersecurity platform designed to identify and neutralize GPS spoofing attacks targeting unmanned aerial vehicles (UAVs).

Built with Python, JavaScript, and WebSocket technology, it continuously monitors drone telemetry data, applies anomaly detection algorithms, and provides an intuitive dashboard for operators to respond to threats in real-time.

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
┌─────────────────────────────────────────────────────────────────┐
│ PRESENTATION LAYER │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│ │ Map │ │ Alerts │ │ Drones │ │Analytics │ │
│ │ View │ │ Panel │ │ Database │ │ Charts │ │
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
└─────────────────────────────────────────────────────────────────┘
▲
│ WebSocket (ws://localhost:8765)
▼
┌─────────────────────────────────────────────────────────────────┐
│ DETECTION ENGINE │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ • Rule-based Detection (40%) │ │
│ │ • ML Detection - Random Forest (60%) │ │
│ │ • Replay Attack Detection │ │
│ │ • Physics-based Anomaly Detection │ │
│ └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
▲
│
▼
┌─────────────────────────────────────────────────────────────────┐
│ DATA ACQUISITION LAYER │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│ │ GPS │ │Telemetry │ │ Signal │ │ Attack │ │
│ │ Data │ │ Streams │ │ Strength │ │ Scenarios│ │
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
└─────────────────────────────────────────────────────────────────┘



---

## 🚀 Quick Start

### Prerequisites

- **Python 3.8+** ([Download](https://www.python.org/downloads/))
- Modern web browser (Chrome, Firefox, Edge)
- Git ([Download](https://git-scm.com/downloads/))

### Installation

1. **Clone the repository**

git clone https://github.com/warshia-rubab/drone-spoof-detection-system.git
cd drone-spoof-detection-system


2. Install dependencies

pip install -r requirements.txt
Launch the system

Windows:


Double-click LAUNCH_DASHBOARD.bat
Linux/Mac:

bash
python websocket_bridge.py
Access the dashboard


Open your browser to: http://localhost:8080/login.html
🔐 Security
Changing the Password
Open login.html in a text editor



Save the file and restart the system

Security Recommendations for Production
□ Use strong authentication (multi-factor if possible)
☑ Enable HTTPS
☑ Restrict network access to trusted IPs
☑ Regular security updates
☑ Monitor access logs
☑ Use environment variables for sensitive data
🛡️ Detection Capabilities
Attack Scenarios Detected
Attack Type	Description	Detection Method
Slow Drift	Gradual GPS coordinate shift	Cumulative distance tracking
Sudden Jump	Instantaneous position change	Distance threshold (>30m)
Velocity Anomaly	Unrealistic speed changes	Speed threshold (>25 m/s)
Replay Attack	Replayed GPS signal patterns	Pattern repetition analysis
Multi-path Attack	Signal reflection errors	Signal consistency check
Detection Algorithm
The system uses an ensemble approach:

Rule-based Detection (40%): Signal strength, SNR, position jumps, velocity spikes

ML-based Detection (60%): Random Forest Classifier with 7 extracted features

Detection Accuracy: ~95% on test data

📊 Dashboard Views
Page	Description
Control Center	Simulation controls, filters, system status, and logs
Monitoring Map	Live tactical map with drone positions and threats
Active Drones	Tabular view of all drones with status and telemetry
Analytics	Detection rate charts, status distribution, threat analysis
Drone Details	Comprehensive per-drone telemetry and diagnostics
System Health	CPU, memory, and network performance monitoring
📁 Project Structure
text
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
🔌 API Endpoints
Endpoint	Method	Description
/api/status	GET	System status and health
/api/system/metrics	GET	CPU, memory, and detection metrics
/api/ml/info	GET	ML model information
/api/export/csv	GET	Export detection history as CSV
ws://localhost:8765	WebSocket	Real-time data stream
WebSocket Commands
json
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
🎮 Simulation Controls
Control	Description
Number of Drones	Fixed at 6 drones for optimal performance
Spoof Probability	0-100% chance of spoofing (default: 20%)
Update Frequency	Data refresh rate in seconds
Detection Algorithm	ML, Signature-based, Hybrid, Heuristic
🤝 Contributing
Fork the repository

Create a feature branch (git checkout -b feature/amazing-feature)

Commit changes (git commit -m 'Add amazing feature')

Push to branch (git push origin feature/amazing-feature)

Open a Pull Request

📝 License
This project is licensed under the MIT License - see the LICENSE file for details.

🙏 Acknowledgments
OpenStreetMap for map tiles

All open-source libraries used in this project

The cybersecurity community for inspiration

📞 Contact
Project Lead: Warshia Rubab
GitHub: @warshia-rubab
Email: warshiarubab9427@gmail.com

⭐ Star this repository if you find it useful!

Built with ❤️ for the cybersecurity community | Version 2.4.1

text

---

## 📋 What Changed

| Section | Before | After |
|---------|--------|-------|
| **Architecture** | Broken boxes | ✅ Fixed with proper code blocks |
| **Installation** | Missing code formatting | ✅ Added triple backticks |
| **Security** | `[ ]` without dash | ✅ Added `- [ ]` for checkboxes |
| **Tables** | Some were broken | ✅ All tables properly formatted |
| **Code blocks** | Missing language tags | ✅ Added `bash`, `json`, `javascript` |
| **Project Structure** | Checkboxes instead of files | ✅ Clean file list |

---

## ✅ Quick Fix: Just Copy & Paste

1. **Click the "Edit" button** (pencil icon) on your README.md
2. **Delete everything** currently in the editor
3. **Copy the entire fixed README** from above
4. **Paste it** into the editor
5. **Scroll down** and click **"Commit changes"**

---

## 🎯 After Fixing

Your README will look professional with:

- ✅ Properly formatted architecture diagram
- ✅ Clean code blocks with syntax highlighting
- ✅ Well-organized tables
- ✅ Professional checkboxes
- ✅ Consistent formatting throughout

---

**Just copy, paste, and commit!** 🚀

