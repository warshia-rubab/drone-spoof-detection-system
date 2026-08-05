/**
 * CYBER DASHBOARD - MAIN JAVASCRIPT
 * Multi-page navigation and effects
 */

// ============================================
// GLOBAL STATE
// ============================================
const CyberDashboard = {
    currentPage: 'control-center',
    isMonitoring: false,
    drones: {},
    alerts: [],
    charts: {},
    monitoringInterval: null,
    detectionStats: {
        normal: 0,
        suspicious: 0,
        spoofed: 0,
        total: 0
    },
    // WebSocket connection
    websocket: null,
    wsConnected: false,
    wsPort: 8765,
    reconnectAttempts: 0,
    maxReconnectAttempts: 5,
    reconnectDelay: 3000,
    // Map configuration
    map: null,
    mapMarkers: {},
    mapInitialized: false,
    // Session data for autosave
    sessionData: {
        droneCount: 5,
        spoofRate: 20,
        updateFreq: 2,
        algorithm: 'ml',
        lastSession: null
    }
};
// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing Cyber Dashboard...');
    
    // Load saved session data
    loadSessionData();
    
    // Initialize Matrix Background
    initMatrixBackground();
    
    // Initialize WebSocket Connection
    connectWebSocket();
    
    // Initialize Charts
    initCharts();
    
    // Setup Event Listeners
    setupEventListeners();
    
    // Initialize System Log
    initSystemLog();
    
    // Start system animations
    startSystemAnimations();
    
    // Setup autosave
    setupAutosave();
    
    console.log('✅ Cyber Dashboard Ready');
});

// ============================================
// WEBSOCKET CONNECTION
// ============================================
function connectWebSocket() {
    const ports = [8765, 8766, 8777, 8788, 8799];
    let portIndex = 0;
    
    function tryConnect(port) {
        addSystemLog(`Attempting WebSocket connection on port ${port}...`, 'info');
        
        try {
            CyberDashboard.websocket = new WebSocket(`ws://localhost:${port}`);
            CyberDashboard.wsPort = port;
            
            CyberDashboard.websocket.onopen = function(event) {
                console.log('✅ WebSocket connected on port', port);
                CyberDashboard.wsConnected = true;
                CyberDashboard.reconnectAttempts = 0;
                
                updateConnectionStatus(true);
                addSystemLog(`WebSocket connected on port ${port}`, 'success');
                
                // Subscribe to topics
                subscribeToTopics(['drones', 'alerts', 'telemetry', 'system']);
                
                showNotification('Connected to backend server', 'success');
            };
            
            CyberDashboard.websocket.onmessage = function(event) {
                try {
                    const data = JSON.parse(event.data);
                    handleWebSocketMessage(data);
                } catch (e) {
                    console.error('Error parsing WebSocket message:', e);
                }
            };
            
            CyberDashboard.websocket.onerror = function(error) {
                console.error('WebSocket error on port', port, ':', error);
                
                // Try next port
                if (portIndex < ports.length - 1) {
                    portIndex++;
                    setTimeout(() => tryConnect(ports[portIndex]), 1000);
                } else {
                    addSystemLog('Failed to connect to WebSocket server', 'error');
                    updateConnectionStatus(false);
                    scheduleReconnect();
                }
            };
            
            CyberDashboard.websocket.onclose = function(event) {
                console.log('WebSocket disconnected');
                CyberDashboard.wsConnected = false;
                updateConnectionStatus(false);
                addSystemLog('WebSocket connection closed', 'warning');
                
                scheduleReconnect();
            };
            
        } catch (error) {
            console.error('WebSocket connection error:', error);
            if (portIndex < ports.length - 1) {
                portIndex++;
                setTimeout(() => tryConnect(ports[portIndex]), 1000);
            }
        }
    }
    
    // Start connection attempt
    tryConnect(ports[portIndex]);
}

function subscribeToTopics(topics) {
    if (!CyberDashboard.wsConnected || !CyberDashboard.websocket) return;
    
    const message = {
        type: 'subscribe',
        topics: topics
    };
    
    CyberDashboard.websocket.send(JSON.stringify(message));
    console.log('Subscribed to topics:', topics);
}

function scheduleReconnect() {
    if (CyberDashboard.reconnectAttempts >= CyberDashboard.maxReconnectAttempts) {
        addSystemLog('Max reconnection attempts reached', 'error');
        showNotification('Unable to connect to server. Please check if backend is running.', 'error');
        return;
    }
    
    CyberDashboard.reconnectAttempts++;
    addSystemLog(`Reconnecting in ${CyberDashboard.reconnectDelay/1000} seconds... (Attempt ${CyberDashboard.reconnectAttempts})`, 'info');
    
    setTimeout(() => {
        connectWebSocket();
    }, CyberDashboard.reconnectDelay);
}

function updateConnectionStatus(connected) {
    const statusElement = document.getElementById('system-status');
    if (statusElement) {
        if (connected) {
            statusElement.innerHTML = '<span class="pulse-dot green"></span> OPERATIONAL';
        } else {
            statusElement.innerHTML = '<span class="pulse-dot red"></span> DISCONNECTED';
        }
    }
}

function handleWebSocketMessage(data) {
    console.log('📨 WebSocket message received:', data);
    console.log('📋 Message type:', data.type);
    
    switch(data.type) {
        case 'system':
            addSystemLog(data.message, 'info');
            break;
            
        case 'drone_update':
            console.log('🔄 Drone update received');
            updateDroneData(data.data);
            break;
            
        case 'alert':
            console.log('🚨 Alert received');
            handleBackendAlert(data.data);
            break;
            
        case 'telemetry':
            console.log('📊 Telemetry received');
            updateTelemetry(data.data);
            break;
            
        case 'system_status':
            console.log('⚙️ System status received');
            updateSystemStatus(data.data);
            break;
            
        case 'subscription_confirmed':
            addSystemLog(`Subscribed to ${data.topic}`, 'success');
            break;
            
        case 'command_response':
            handleCommandResponse(data);
            break;
            
        case 'pong':
            console.log('🏓 Pong received');
            break;
        
        case 'gps_data':
            // Handle GPS data from backend simulation
            console.log('🛰️ GPS DATA RECEIVED');
            console.log('📦 Full data:', data);
            handleGPSData(data);  // Pass entire data object (GPS data is spread in it)
            break;
        
        case 'started':
            // Simulation started confirmation
            console.log('▶️ Simulation started');
            addSystemLog(`Simulation started: ${data.scenario} for ${data.duration}s`, 'success');
            showNotification('Simulation running', 'success');
            break;
        
        case 'stopped':
            // Simulation stopped confirmation
            console.log('⏹️ Simulation stopped');
            addSystemLog('Simulation stopped by backend', 'info');
            break;
        
        case 'completed':
            // Simulation completed
            console.log('✅ Simulation completed');
            addSystemLog(data.message || 'Simulation completed', 'success');
            showNotification('Simulation completed', 'info');
            // Auto-stop on frontend
            stopSimulation();
            break;
        
        case 'error':
            // Error from backend
            console.error('❌ Backend error:', data.message);
            addSystemLog('Backend error: ' + data.message, 'error');
            showNotification('Error: ' + data.message, 'error');
            break;
            
        default:
            console.log('Unknown message type:', data.type);
    }
}
function updateDroneData(droneData) {
    // Update drone in local state
    if (Array.isArray(droneData)) {
        droneData.forEach(drone => {
            CyberDashboard.drones[drone.id] = drone;
        });
    } else {
        CyberDashboard.drones[droneData.id] = droneData;
    }
    
    updateStats();
    updateMap();
    updateDroneTable();
}

function handleGPSData(gpsData) {
    console.log('📡 RAW GPS DATA RECEIVED:', gpsData);
    
    // Get drone ID from GPS data (sent by backend)
    const droneId = gpsData.drone_id || 'drone_unknown';
    
    console.log(`🎯 Processing drone: ${droneId}`);
    
    // FIXED: Map longitude to BOTH lon AND lng for compatibility
    const drone = {
        id: droneId,
        lat: gpsData.latitude,
        lon: gpsData.longitude,
        lng: gpsData.longitude,  // ← Leaflet map needs 'lng'
        altitude: gpsData.altitude || 0,
        speed: gpsData.speed || 0,
        heading: gpsData.heading || 0,
        status: gpsData.status || 'normal',
        spoofed: gpsData.spoofing_detected || false,
        threat_level: gpsData.threat_level || 'none',
        spoof_probability: gpsData.spoof_probability || 0,
        attack_type: gpsData.attack_type || 'none',
        timestamp: gpsData.timestamp || new Date().toISOString(),
        // ADDED: Missing UI fields with sensible defaults
        battery: 85 - (Math.random() * 10),  // Simulated battery drain
        signalStrength: 90 - (Math.random() * 20),  // Simulated signal
        lastUpdate: new Date()
    };
    
    console.log('✅ PROCESSED DRONE DATA:', drone);
    
    // Add to drone list (each drone gets unique ID)
    CyberDashboard.drones[droneId] = drone;
    
    console.log(`📊 Total drones now: ${Object.keys(CyberDashboard.drones).length}`);
    
    // Update detection stats
    if (drone.spoofed || drone.status === 'spoofed') {
        CyberDashboard.detectionStats.spoofed++;
        CyberDashboard.detectionStats.total++;
        
        // Create alert for spoofing
        createAlert(droneId, `⚠️ SPOOFING DETECTED! Attack: ${drone.attack_type}`, 'critical');
        console.log('🚨 SPOOFING ALERT CREATED');
    } else {
        CyberDashboard.detectionStats.normal++;
        CyberDashboard.detectionStats.total++;
    }
    
    // Update UI - CRITICAL for visibility
    console.log('🔄 Updating UI components...');
    updateStats();
    updateMap();
    updateDroneTable();
    
    console.log('✅ GPS data fully processed and UI updated');
    // Update threat chart immediately on GPS updates
if (typeof updateThreatChart === 'function') {
    updateThreatChart();
}

}

function handleBackendAlert(alertData) {
    createAlert(alertData.droneId || alertData.drone_id, alertData.message, alertData.severity);
}

function updateTelemetry(telemetryData) {
    // Update telemetry displays if on relevant page
    console.log('Telemetry update:', telemetryData);
}

function updateSystemStatus(statusData) {
    console.log('System status update:', statusData);
}

function handleCommandResponse(data) {
    console.log('Command response:', data);
    if (data.status === 'processed') {
        addSystemLog(`Command executed: ${data.command}`, 'success');
    } else if (data.status === 'unknown_command') {
        addSystemLog(`Unknown command: ${data.command}`, 'error');
    }
}

function sendWebSocketCommand(command, params = {}) {
    if (!CyberDashboard.wsConnected || !CyberDashboard.websocket) {
        showNotification('Not connected to server', 'warning');
        return;
    }
    
    const message = {
        type: 'command',
        command: command,
        params: params
    };
    
    CyberDashboard.websocket.send(JSON.stringify(message));
}

// ============================================
// MATRIX BACKGROUND EFFECT
// ============================================
function initMatrixBackground() {
    const canvas = document.getElementById('matrix-bg');
    const ctx = canvas.getContext('2d');
    
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*()';
    const fontSize = 14;
    const columns = canvas.width / fontSize;
    const drops = [];
    
    for (let i = 0; i < columns; i++) {
        drops[i] = Math.random() * canvas.height;
    }
    
    function drawMatrix() {
        ctx.fillStyle = 'rgba(5, 8, 17, 0.05)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#00ff41';
        ctx.font = fontSize + 'px monospace';
        
        for (let i = 0; i < drops.length; i++) {
            const text = chars.charAt(Math.floor(Math.random() * chars.length));
            ctx.fillText(text, i * fontSize, drops[i] * fontSize);
            
            if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
                drops[i] = 0;
            }
            drops[i]++;
        }
    }
    
    setInterval(drawMatrix, 50);
    
    // Resize handler
    window.addEventListener('resize', () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    });
}

// ============================================
// NAVIGATION
// ============================================
function navigateToPage(pageName) {
    // Hide all pages
    document.querySelectorAll('.page-content').forEach(page => {
        page.classList.remove('active');
    });
    
    // Remove active from all nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Show selected page
    const targetPage = document.getElementById('page-' + pageName);
    if (targetPage) {
        targetPage.classList.add('active');
        CyberDashboard.currentPage = pageName;
    }
    
    // Set active nav item
    const navItem = document.querySelector(`[data-page="${pageName}"]`);
    if (navItem) {
        navItem.classList.add('active');
    }
    
    // Log navigation
    addSystemLog(`Navigated to ${pageName.toUpperCase().replace('-', ' ')}`, 'info');
    
    // Trigger page-specific actions
    handlePageLoad(pageName);
}

function handlePageLoad(pageName) {
    switch(pageName) {
        case 'monitoring-map':
            if (CyberDashboard.isMonitoring) {
                updateMap();
            }
            break;
        case 'analytics':
            updateCharts();
            break;
        case 'drone-details':
            populateDroneSelector();
            break;
        case 'system-health':
            updateHealthGauges();
            break;
    }
}

// ============================================
// EVENT LISTENERS
// ============================================
function setupEventListeners() {
    // Spoof rate slider
    const spoofRateSlider = document.getElementById('spoof-rate');
    const spoofRateValue = document.getElementById('spoof-rate-value');
    
    if (spoofRateSlider) {
        spoofRateSlider.addEventListener('input', function() {
            spoofRateValue.textContent = this.value;
        });
    }
    
    // Mobile menu toggle
    const menuToggle = document.querySelector('.menu-toggle');
    const sideNav = document.getElementById('sideNav');
    
    if (menuToggle && sideNav) {
        menuToggle.addEventListener('click', () => {
            sideNav.classList.toggle('open');
        });
    }
}

// ============================================
// SIMULATION CONTROLS
// ============================================
function startSimulation() {
    if (CyberDashboard.isMonitoring) {
        showNotification('Monitoring already active', 'warning');
        return;
    }
    
    // Check if WebSocket is connected
    if (!CyberDashboard.wsConnected || !CyberDashboard.websocket) {
        showNotification('Backend not connected! Please wait or check if server is running.', 'error');
        addSystemLog('Cannot start: WebSocket not connected', 'error');
        return;
    }
    
    const droneCount = parseInt(document.getElementById('drone-count').value) || 5;
    const spoofRate = parseInt(document.getElementById('spoof-rate').value) || 20;
    const duration = 60;
    
    console.log('🚀 STARTING SIMULATION:');
    console.log(`   Drones: ${droneCount}`);
    console.log(`   Spoof Rate: ${spoofRate}%`);
    
    CyberDashboard.isMonitoring = true;
    CyberDashboard.mapCentered = false;
    
    // CLEAR previous drones - CRITICAL!
    CyberDashboard.drones = {};
    CyberDashboard.detectionStats = { normal: 0, suspicious: 0, spoofed: 0, total: 0 };
    
    // Update UI
    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;
    document.getElementById('system-status').innerHTML = '<span class="pulse-dot green"></span> MONITORING';
    
    // Log start
    addSystemLog(`MONITORING: ${droneCount} drones (${spoofRate}% spoof rate) in Islamabad/Rawalpindi`, 'success');
    
    // Send START command with drone count AND spoof rate
    const startCommand = {
        command: 'start',
        num_drones: droneCount,
        spoof_rate: spoofRate,
        duration: duration
    };
    
    try {
        CyberDashboard.websocket.send(JSON.stringify(startCommand));
        addSystemLog('Start command sent to backend', 'info');
        showNotification(`Deploying ${droneCount} drones (${spoofRate}% spoofed)...`, 'info');
        
        // Auto-navigate to map with multiple center attempts
        setTimeout(() => {
            navigateToPage('monitoring-map');
            // Attempt 1: after 1.5s
            setTimeout(() => {
                if (typeof centerMapOnDrones === 'function') {
                    centerMapOnDrones();
                }
            }, 1500);
            // Attempt 2: after 3s (retry)
            setTimeout(() => {
                if (typeof centerMapOnDrones === 'function') {
                    centerMapOnDrones();
                }
            }, 3000);
        }, 1000);
        
    } catch (error) {
        console.error('Error sending start command:', error);
        addSystemLog('Failed to send start command: ' + error.message, 'error');
        showNotification('Failed to start simulation', 'error');
        
        // Reset UI
        CyberDashboard.isMonitoring = false;
        document.getElementById('startBtn').disabled = false;
        document.getElementById('stopBtn').disabled = true;
        document.getElementById('system-status').innerHTML = '<span class="pulse-dot green"></span> OPERATIONAL';
    }
}

function stopSimulation() {
    if (!CyberDashboard.isMonitoring) {
        return;
    }
    
    CyberDashboard.isMonitoring = false;
    
    // Send STOP command to backend
    if (CyberDashboard.wsConnected && CyberDashboard.websocket) {
        try {
            const stopCommand = {
                command: 'stop'
            };
            CyberDashboard.websocket.send(JSON.stringify(stopCommand));
            addSystemLog('Stop command sent to backend', 'info');
        } catch (error) {
            console.error('Error sending stop command:', error);
            addSystemLog('Failed to send stop command: ' + error.message, 'error');
        }
    }
    
    // Clear interval
    if (CyberDashboard.monitoringInterval) {
        clearInterval(CyberDashboard.monitoringInterval);
    }
    
    // Update UI
    document.getElementById('startBtn').disabled = false;
    document.getElementById('stopBtn').disabled = true;
    document.getElementById('system-status').innerHTML = '<span class="pulse-dot green"></span> OPERATIONAL';
    
    // Log stop
    addSystemLog('MONITORING TERMINATED', 'warning');
    
    showNotification('Monitoring stopped', 'info');
}

// ============================================
// DRONE GENERATION & UPDATES
// ============================================
// DISABLED: This function generated FAKE drones locally
// We now use ONLY real drones from the backend via WebSocket
/*
function generateDrones(count, spoofRate) {
    CyberDashboard.drones = {};
    
    for (let i = 0; i < count; i++) {
        const droneId = `DRONE-${String(i + 1).padStart(3, '0')}`;
        const isSpoofed = Math.random() * 100 < spoofRate;
        
        CyberDashboard.drones[droneId] = {
            id: droneId,
            lat: 37.7749 + (Math.random() - 0.5) * 0.1,
            lng: -122.4194 + (Math.random() - 0.5) * 0.1,
            altitude: Math.random() * 200 + 50,
            speed: isSpoofed ? Math.random() * 500 : Math.random() * 60 + 10,
            heading: Math.random() * 360,
            battery: Math.random() * 100,
            status: isSpoofed ? 'spoofed' : 'normal',
            lastUpdate: new Date(),
            signalStrength: Math.random() * 100
        };
        
        if (isSpoofed) {
            createAlert(droneId, 'SPOOFING DETECTED', 'critical');
        }
    }
    
    updateStats();
}
*/

function updateDrones(spoofRate) {
    Object.keys(CyberDashboard.drones).forEach(droneId => {
        const drone = CyberDashboard.drones[droneId];
        
        // Update position
        drone.lat += (Math.random() - 0.5) * 0.001;
        drone.lng += (Math.random() - 0.5) * 0.001;
        
        // Update other parameters
        drone.altitude += (Math.random() - 0.5) * 5;
        drone.heading = (drone.heading + (Math.random() - 0.5) * 10) % 360;
        drone.battery = Math.max(0, drone.battery - Math.random() * 0.5);
        drone.signalStrength = Math.max(20, Math.min(100, drone.signalStrength + (Math.random() - 0.5) * 10));
        
        // Check for spoofing
        if (drone.status !== 'spoofed' && Math.random() * 100 < spoofRate / 10) {
            drone.status = 'spoofed';
            drone.speed = Math.random() * 500;
            createAlert(droneId, 'SPOOFING DETECTED', 'critical');
        }
        
        drone.lastUpdate = new Date();
    });
}

// ============================================
// MAP UPDATES
// ============================================
function updateMap() {
    const mapContainer = document.getElementById('map');
    if (!mapContainer) return;
    
    // Set proper map background and styling
    mapContainer.style.background = 'linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%)';
    mapContainer.style.position = 'relative';
    mapContainer.style.overflow = 'hidden';
    
    // Add grid overlay for tactical feel
    if (!document.getElementById('map-grid')) {
        const grid = document.createElement('div');
        grid.id = 'map-grid';
        grid.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-image: 
                linear-gradient(rgba(0, 255, 65, 0.1) 1px, transparent 1px),
                linear-gradient(90deg, rgba(0, 255, 65, 0.1) 1px, transparent 1px);
            background-size: 50px 50px;
            pointer-events: none;
        `;
        mapContainer.appendChild(grid);
    }
    
    // Add center crosshair
    if (!document.getElementById('map-crosshair')) {
        const crosshair = document.createElement('div');
        crosshair.id = 'map-crosshair';
        crosshair.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            width: 40px;
            height: 40px;
            transform: translate(-50%, -50%);
            border: 2px solid rgba(0, 255, 65, 0.3);
            border-radius: 50%;
            pointer-events: none;
        `;
        crosshair.innerHTML = `
            <div style="position: absolute; top: 50%; left: 0; width: 100%; height: 1px; background: rgba(0, 255, 65, 0.3);"></div>
            <div style="position: absolute; top: 0; left: 50%; width: 1px; height: 100%; background: rgba(0, 255, 65, 0.3);"></div>
        `;
        mapContainer.appendChild(crosshair);
    }
    
    // Clear existing drone markers (but keep grid and crosshair)
    const existingMarkers = mapContainer.querySelectorAll('.drone-marker');
    existingMarkers.forEach(marker => marker.remove());
    
    // Add drone markers
    const droneCount = Object.keys(CyberDashboard.drones).length;
    if (droneCount === 0) return;
    
    Object.values(CyberDashboard.drones).forEach((drone, index) => {
        const marker = document.createElement('div');
        marker.className = `drone-marker ${drone.status}`;
        
        // Calculate position (spread drones across the map)
        const mapWidth = mapContainer.offsetWidth;
        const mapHeight = mapContainer.offsetHeight;
        
        // Use lat/lng if available, otherwise distribute evenly
        let posX, posY;
        if (drone.lat && drone.lng) {
            // Map lat/lng to screen coordinates (simplified)
            posX = ((drone.lng + 122.4194) / 0.1) * mapWidth;
            posY = ((37.7749 - drone.lat) / 0.1) * mapHeight;
        } else {
            // Distribute drones in a circle pattern
            const angle = (index / droneCount) * Math.PI * 2;
            const radius = Math.min(mapWidth, mapHeight) * 0.3;
            posX = mapWidth / 2 + Math.cos(angle) * radius;
            posY = mapHeight / 2 + Math.sin(angle) * radius;
        }
        
        // Ensure markers stay within bounds
        posX = Math.max(20, Math.min(mapWidth - 20, posX));
        posY = Math.max(20, Math.min(mapHeight - 20, posY));
        
        marker.style.cssText = `
            position: absolute;
            left: ${posX}px;
            top: ${posY}px;
            width: 16px;
            height: 16px;
            border-radius: 50%;
            border: 2px solid ${getStatusColor(drone.status)};
            background: ${getStatusColor(drone.status)};
            box-shadow: 0 0 15px ${getStatusColor(drone.status)}, 0 0 30px ${getStatusColor(drone.status)};
            cursor: pointer;
            transform: translate(-50%, -50%);
            transition: all 0.3s ease;
            z-index: 10;
        `;
        
        // Add pulsing animation for spoofed drones
        if (drone.status === 'spoofed') {
            marker.style.animation = 'pulse-danger 1s infinite';
        }
        
        // Drone ID label
        const label = document.createElement('div');
        label.style.cssText = `
            position: absolute;
            top: -25px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(10, 14, 39, 0.9);
            border: 1px solid ${getStatusColor(drone.status)};
            padding: 2px 8px;
            border-radius: 3px;
            font-size: 10px;
            color: ${getStatusColor(drone.status)};
            white-space: nowrap;
            pointer-events: none;
            font-weight: 700;
        `;
        label.textContent = drone.id;
        marker.appendChild(label);
        
        // Add click handler
        marker.title = `${drone.id} - ${drone.status.toUpperCase()}`;
        marker.onclick = () => showDroneDetails(drone.id);
        
        // Hover effect
        marker.onmouseenter = function() {
            this.style.transform = 'translate(-50%, -50%) scale(1.5)';
            this.style.zIndex = '100';
        };
        marker.onmouseleave = function() {
            this.style.transform = 'translate(-50%, -50%) scale(1)';
            this.style.zIndex = '10';
        };
        
        mapContainer.appendChild(marker);
    });
}

function getStatusColor(status) {
    switch(status) {
        case 'normal': return '#00ff41';
        case 'suspicious': return '#ffaa00';
        case 'spoofed': return '#ff0055';
        default: return '#00d9ff';
    }
}

// ============================================
// DRONE TABLE
// ============================================
function updateDroneTable() {
    const tbody = document.getElementById('drones-table-body');
    if (!tbody) return;
    
    if (Object.keys(CyberDashboard.drones).length === 0) {
        tbody.innerHTML = `
            <tr class="no-data">
                <td colspan="8">
                    <i class="fas fa-inbox"></i>
                    <p>NO ACTIVE DRONES</p>
                    <small>Start monitoring to populate this list</small>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = Object.values(CyberDashboard.drones).map(drone => `
        <tr onclick="showDroneDetails('${drone.id}')">
            <td><strong>${drone.id}</strong></td>
            <td>
                <span class="badge" style="background: ${getStatusColor(drone.status)}; color: #0a0e27;">
                    ${drone.status.toUpperCase()}
                </span>
            </td>
            <td>${drone.lat.toFixed(4)}, ${drone.lng.toFixed(4)}</td>
            <td>${drone.altitude.toFixed(1)} m</td>
            <td>${drone.speed.toFixed(1)} km/h</td>
            <td>${drone.battery.toFixed(1)}%</td>
            <td>
                <div style="width: 60px; height: 6px; background: #0a0e27; border-radius: 3px; overflow: hidden;">
                    <div style="width: ${getThreatLevel(drone)}%; height: 100%; background: ${getStatusColor(drone.status)};"></div>
                </div>
            </td>
            <td>
                <button class="icon-btn" onclick="event.stopPropagation(); showDroneDetails('${drone.id}')">
                    <i class="fas fa-info-circle"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function getThreatLevel(drone) {
    if (drone.status === 'spoofed') return 100;
    if (drone.status === 'suspicious') return 60;
    return 20;
}

// ============================================
// ALERTS
// ============================================
function createAlert(droneId, message, severity) {
    const alert = {
        id: Date.now(),
        droneId,
        message,
        severity,
        timestamp: new Date()
    };
    
    CyberDashboard.alerts.unshift(alert);
    
    // Update alert count
    updateAlertCount();
    
    // Update alerts list
    updateAlertsList();
    
    // Add to system log
    addSystemLog(`${droneId}: ${message}`, 'error');
    
    // Show notification
    showNotification(`${droneId}: ${message}`, severity);
}

function updateAlertCount() {
    const threatCount = CyberDashboard.alerts.filter(a => a.severity === 'critical').length;
    document.getElementById('threat-count').textContent = threatCount;
    document.getElementById('alert-badge').textContent = CyberDashboard.alerts.length;
}

function updateAlertsList() {
    const container = document.getElementById('alerts-container');
    if (!container) return;
    
    if (CyberDashboard.alerts.length === 0) {
        container.innerHTML = `
            <div class="no-alerts">
                <i class="fas fa-shield-alt"></i>
                <p>NO ACTIVE THREATS</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = CyberDashboard.alerts.slice(0, 10).map(alert => `
        <div class="alert-item-cyber ${alert.severity}">
            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                <strong>${alert.droneId}</strong>
                <span style="font-size: 11px; color: #6b7280;">
                    ${formatTime(alert.timestamp)}
                </span>
            </div>
            <div style="color: #e0e0e0;">${alert.message}</div>
        </div>
    `).join('');
}

// ============================================
// STATS
// ============================================
function updateStats() {
    const stats = {
        total: Object.keys(CyberDashboard.drones).length,
        normal: 0,
        suspicious: 0,
        spoofed: 0
    };
    
    Object.values(CyberDashboard.drones).forEach(drone => {
        stats[drone.status]++;
    });
    
    CyberDashboard.detectionStats = stats;
    
    // Update header stats
    document.getElementById('active-drones-count').textContent = stats.total;
        if (typeof updateThreatChart === 'function') {
        updateThreatChart();
    }

}

// ============================================
// CHARTS
// ============================================
function initCharts() {
    // Detection Rate Chart
    const detectionCtx = document.getElementById('detection-chart');
    if (detectionCtx) {
        CyberDashboard.charts.detection = new Chart(detectionCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Detection Rate',
                    data: [],
                    borderColor: '#00ff41',
                    backgroundColor: 'rgba(0, 255, 65, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: '#e0e0e0' }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: { color: '#e0e0e0' },
                        grid: { color: 'rgba(0, 255, 65, 0.1)' }
                    },
                    x: {
                        ticks: { color: '#e0e0e0' },
                        grid: { color: 'rgba(0, 255, 65, 0.1)' }
                    }
                }
            }
        });
    }
    
    // Status Distribution Chart
    const statusCtx = document.getElementById('status-chart');
    if (statusCtx) {
        CyberDashboard.charts.status = new Chart(statusCtx, {
            type: 'doughnut',
            data: {
                labels: ['Normal', 'Suspicious', 'Spoofed'],
                datasets: [{
                    data: [0, 0, 0],
                    backgroundColor: ['#00ff41', '#ffaa00', '#ff0055']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: '#e0e0e0' }
                    }
                }
            }
        });
    }
    
    // Threat Analysis Chart
    const threatCtx = document.getElementById('threat-chart');
    if (threatCtx) {
        CyberDashboard.charts.threat = new Chart(threatCtx, {
            type: 'bar',
            data: {
                labels: ['Low', 'Medium', 'High', 'Critical'],
                datasets: [{
                    label: 'Threat Incidents',
                    data: [0, 0, 0, 0],
                    backgroundColor: ['#00ff41', '#00d9ff', '#ffaa00', '#ff0055']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: '#e0e0e0' }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { color: '#e0e0e0' },
                        grid: { color: 'rgba(0, 255, 65, 0.1)' }
                    },
                    x: {
                        ticks: { color: '#e0e0e0' },
                        grid: { color: 'rgba(0, 255, 65, 0.1)' }
                    }
                }
            }
        });
    }
    

}
function updateThreatChart() {
    if (!CyberDashboard.charts.threat) return;  // FIXED: was .threatChart, now .threat
    
    const drones = Object.values(CyberDashboard.drones);
    
    // Count by threat level based on finalStatus
    const lowCount = drones.filter(d => {
        const status = d.finalStatus || d.status;
        return status === 'normal';
    }).length;
    
    const mediumCount = drones.filter(d => {
        const status = d.finalStatus || d.status;
        return status === 'suspicious';
    }).length;
    
    const highCount = drones.filter(d => {
        const status = d.finalStatus || d.status;
        return status === 'spoofed';
    }).length;
    
    console.log(`📊 Threat Chart: Low=${lowCount}, Medium=${mediumCount}, High=${highCount}, Critical=0`);
    
    // Update chart: [Low, Medium, High, Critical]
    CyberDashboard.charts.threat.data.datasets[0].data = [lowCount, mediumCount, highCount, 0];
    CyberDashboard.charts.threat.update();
}
function updateCharts() {
    const stats = CyberDashboard.detectionStats;
    
    // Update status chart
    if (CyberDashboard.charts.status) {
        CyberDashboard.charts.status.data.datasets[0].data = [
            stats.normal,
            stats.suspicious,
            stats.spoofed
        ];
        CyberDashboard.charts.status.update();
    }
    
    // Update detection chart (add new data point)
    if (CyberDashboard.charts.detection) {
        const now = new Date().toLocaleTimeString();
        const detectionRate = stats.total > 0 ? (stats.spoofed / stats.total * 100) : 0;
        
        CyberDashboard.charts.detection.data.labels.push(now);
        CyberDashboard.charts.detection.data.datasets[0].data.push(detectionRate);
        
        // Keep only last 10 points
        if (CyberDashboard.charts.detection.data.labels.length > 10) {
            CyberDashboard.charts.detection.data.labels.shift();
            CyberDashboard.charts.detection.data.datasets[0].data.shift();
        }
        
        CyberDashboard.charts.detection.update();
    }
}

// ============================================
// DRONE DETAILS
// ============================================
function showDroneDetails(droneId) {
    navigateToPage('drone-details');
    
    const drone = CyberDashboard.drones[droneId];
    if (!drone) return;
    
    const detailContent = document.getElementById('drone-detail-content');
    const selector = document.getElementById('detail-drone-select');
    
    if (selector) {
        selector.value = droneId;
    }
    
    if (detailContent) {
        detailContent.innerHTML = `
            <div class="content-grid">
                <div class="cyber-card span-2">
                    <div class="card-header">
                        <i class="fas fa-drone"></i> ${droneId} - TELEMETRY DATA
                        <div class="card-corner"></div>
                    </div>
                    <div class="card-body">
                        <div class="control-panel">
                            <div class="control-section">
                                <label class="control-label">STATUS</label>
                                <div style="padding: 10px; background: ${getStatusColor(drone.status)}; color: #0a0e27; border-radius: 5px; font-weight: 700; text-align: center;">
                                    ${drone.status.toUpperCase()}
                                </div>
                            </div>
                            <div class="control-section">
                                <label class="control-label">COORDINATES</label>
                                <div style="padding: 10px; background: var(--bg-darker); border: 1px solid rgba(0, 255, 65, 0.3); border-radius: 5px; font-family: monospace;">
                                    ${drone.lat.toFixed(6)}, ${drone.lng.toFixed(6)}
                                </div>
                            </div>
                            <div class="control-section">
                                <label class="control-label">ALTITUDE</label>
                                <div style="padding: 10px; background: var(--bg-darker); border: 1px solid rgba(0, 255, 65, 0.3); border-radius: 5px;">
                                    ${drone.altitude.toFixed(2)} meters
                                </div>
                            </div>
                            <div class="control-section">
                                <label class="control-label">SPEED</label>
                                <div style="padding: 10px; background: var(--bg-darker); border: 1px solid rgba(0, 255, 65, 0.3); border-radius: 5px;">
                                    ${drone.speed.toFixed(2)} km/h
                                </div>
                            </div>
                            <div class="control-section">
                                <label class="control-label">HEADING</label>
                                <div style="padding: 10px; background: var(--bg-darker); border: 1px solid rgba(0, 255, 65, 0.3); border-radius: 5px;">
                                    ${drone.heading.toFixed(1)}° (${getHeadingDirection(drone.heading)})
                                </div>
                            </div>
                            <div class="control-section">
                                <label class="control-label">BATTERY</label>
                                <div class="stat-bar">
                                    <div class="stat-fill" style="width: ${drone.battery}%"></div>
                                </div>
                                <div style="text-align: center; margin-top: 5px; color: var(--cyber-primary);">
                                    ${drone.battery.toFixed(1)}%
                                </div>
                            </div>
                            <div class="control-section">
                                <label class="control-label">SIGNAL STRENGTH</label>
                                <div class="stat-bar">
                                    <div class="stat-fill" style="width: ${drone.signalStrength}%"></div>
                                </div>
                                <div style="text-align: center; margin-top: 5px; color: var(--cyber-primary);">
                                    ${drone.signalStrength.toFixed(1)}%
                                </div>
                            </div>
                            <div class="control-section">
                                <label class="control-label">LAST UPDATE</label>
                                <div style="padding: 10px; background: var(--bg-darker); border: 1px solid rgba(0, 255, 65, 0.3); border-radius: 5px; font-family: monospace;">
                                    ${formatTime(drone.lastUpdate)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="cyber-card">
                    <div class="card-header">
                        <i class="fas fa-shield-alt"></i> THREAT ANALYSIS
                        <div class="card-corner"></div>
                    </div>
                    <div class="card-body">
                        <div class="stat-item">
                            <div class="stat-label">THREAT LEVEL</div>
                            <div class="stat-bar">
                                <div class="stat-fill" style="width: ${getThreatLevel(drone)}%; background: ${getStatusColor(drone.status)};"></div>
                            </div>
                            <div class="stat-value">${getThreatLevel(drone)}%</div>
                        </div>
                        ${drone.status === 'spoofed' ? `
                            <div style="margin-top: 20px; padding: 15px; background: rgba(255, 0, 85, 0.1); border: 2px solid #ff0055; border-radius: 5px;">
                                <h6 style="color: #ff0055; margin-bottom: 10px;">⚠️ SPOOFING DETECTED</h6>
                                <p style="font-size: 14px; color: #e0e0e0;">
                                    This drone is exhibiting anomalous behavior consistent with GPS spoofing attacks.
                                </p>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }
}

function populateDroneSelector() {
    const selector = document.getElementById('detail-drone-select');
    if (!selector) return;
    
    selector.innerHTML = '<option value="">-- Select a drone --</option>';
    
    Object.keys(CyberDashboard.drones).forEach(droneId => {
        const option = document.createElement('option');
        option.value = droneId;
        option.textContent = droneId;
        selector.appendChild(option);
    });
    
    selector.addEventListener('change', function() {
        if (this.value) {
            showDroneDetails(this.value);
        }
    });
}

// ============================================
// SYSTEM HEALTH
// ============================================
function updateHealthGauges() {
    // Simulate system metrics
    const cpuUsage = Math.random() * 30 + 40;
    const memUsage = Math.random() * 20 + 55;
    const netUsage = Math.random() * 25 + 30;
    
    document.getElementById('cpu-gauge-value').textContent = cpuUsage.toFixed(1) + '%';
    document.getElementById('memory-gauge-value').textContent = memUsage.toFixed(1) + '%';
    document.getElementById('network-gauge-value').textContent = netUsage.toFixed(1) + '%';
    
    // Draw gauges
    drawGauge('cpu-gauge', cpuUsage);
    drawGauge('memory-gauge', memUsage);
    drawGauge('network-gauge', netUsage);
}

function drawGauge(canvasId, value) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 80;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Background circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(0, 255, 65, 0.1)';
    ctx.lineWidth = 15;
    ctx.stroke();
    
    // Value arc
    const endAngle = (value / 100) * 2 * Math.PI;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, -Math.PI / 2, -Math.PI / 2 + endAngle);
    ctx.strokeStyle = '#00ff41';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.stroke();
}

// ============================================
// SYSTEM LOG
// ============================================
function initSystemLog() {
    addSystemLog('Drone Defense System initialized', 'info');
    addSystemLog('All systems operational', 'success');
    addSystemLog('WebSocket connection established', 'info');
    addSystemLog('Awaiting operator commands...', 'info');
}

function addSystemLog(message, type = 'info') {
    const logContainer = document.getElementById('system-log');
    if (!logContainer) return;
    
    const timestamp = new Date().toLocaleTimeString();
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = `
        [<span class="timestamp">${timestamp}</span>] 
        <span class="${type}">${type.toUpperCase()}</span> » ${message}
    `;
    
    logContainer.insertBefore(entry, logContainer.firstChild);
    
    // Keep only last 50 entries
    while (logContainer.children.length > 50) {
        logContainer.removeChild(logContainer.lastChild);
    }
}

// ============================================
// NOTIFICATIONS
// ============================================
function showNotification(message, type = 'info') {
    const container = document.getElementById('notification-container');
    if (!container) return;
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <i class="fas fa-${getNotificationIcon(type)}"></i>
            <span>${message}</span>
        </div>
    `;
    
    container.appendChild(notification);
    
    setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

function getNotificationIcon(type) {
    switch(type) {
        case 'success': return 'check-circle';
        case 'error':
        case 'critical': return 'exclamation-circle';
        case 'warning': return 'exclamation-triangle';
        default: return 'info-circle';
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function formatTime(date) {
    return new Date(date).toLocaleTimeString();
}

function getHeadingDirection(heading) {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(heading / 45) % 8;
    return directions[index];
}

function checkForThreats() {
    const spoofedDrones = Object.values(CyberDashboard.drones).filter(d => d.status === 'spoofed');
    
    if (spoofedDrones.length > 0 && Math.random() > 0.7) {
        addSystemLog(`WARNING: ${spoofedDrones.length} spoofed drone(s) detected`, 'error');
    }
}

function startSystemAnimations() {
    // Random system stats updates
    setInterval(() => {
        const cpuBar = document.getElementById('cpu-usage');
        const memBar = document.getElementById('mem-usage');
        const netBar = document.getElementById('net-usage');
        
        if (cpuBar) cpuBar.style.width = (Math.random() * 30 + 40) + '%';
        if (memBar) memBar.style.width = (Math.random() * 20 + 55) + '%';
        if (netBar) netBar.style.width = (Math.random() * 25 + 30) + '%';
    }, 3000);
}

// ============================================
// LOGOUT
// ============================================
function logout() {
    if (confirm('Are you sure you want to exit the system?')) {
        stopSimulation();
        addSystemLog('User logged out', 'warning');
        showNotification('Logging out...', 'info');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1000);
    }
}

// Export functions for HTML
window.navigateToPage = navigateToPage;
window.startSimulation = startSimulation;
window.stopSimulation = stopSimulation;
window.showDroneDetails = showDroneDetails;
window.logout = logout;