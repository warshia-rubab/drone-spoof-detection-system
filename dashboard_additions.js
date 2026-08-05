// ============================================
// AUTOSAVE & SESSION MANAGEMENT
// ============================================

function setupAutosave() {
    setInterval(() => {
        saveSessionData();
    }, 30000);
    
    window.addEventListener('beforeunload', () => {
        saveSessionData();
    });
    
    addSystemLog('Autosave enabled - Settings saved every 30s', 'info');
}

function saveSessionData() {
    const sessionData = {
        droneCount: 6, // FIXED at 6
        spoofRate: parseInt(document.getElementById('spoof-rate')?.value) || 20,
        updateFreq: parseInt(document.getElementById('update-freq')?.value) || 2,
        algorithm: document.getElementById('algorithm')?.value || 'ml',
        lastSession: new Date().toISOString(),
        drones: CyberDashboard.drones,
        detectionStats: CyberDashboard.detectionStats,
        alerts: CyberDashboard.alerts.slice(-50)
    };
    
    try{
        localStorage.setItem('droneDefenseSession', JSON.stringify(sessionData));
        console.log('✅ Session data saved');
    } catch (e) {
        console.error('Failed to save session:', e);
    }
}

function loadSessionData() {
    try {
        const saved = localStorage.getItem('droneDefenseSession');
        if (saved) {
            const sessionData = JSON.parse(saved);
            
            // ALWAYS set to 6 drones
            if (document.getElementById('drone-count')) {
                document.getElementById('drone-count').value = 6;
            }
            if (document.getElementById('spoof-rate')) {
                document.getElementById('spoof-rate').value = sessionData.spoofRate || 20;
                document.getElementById('spoof-rate-value').textContent = sessionData.spoofRate || 20;
            }
            if (document.getElementById('update-freq')) {
                document.getElementById('update-freq').value = sessionData.updateFreq || 2;
            }
            if (document.getElementById('algorithm')) {
                document.getElementById('algorithm').value = sessionData.algorithm || 'ml';
            }
            
            if (sessionData.detectionStats) {
                CyberDashboard.detectionStats = sessionData.detectionStats;
            }
            
            if (sessionData.alerts) {
                CyberDashboard.alerts = sessionData.alerts;
            }
            
            addSystemLog(`Previous session restored`, 'success');
        }
    } catch (e) {
        console.error('Failed to load session:', e);
    }
}

function saveResults() {
    const results = {
        timestamp: new Date().toISOString(),
        duration: CyberDashboard.sessionData?.lastSession ? 
                  Math.floor((Date.now() - new Date(CyberDashboard.sessionData.lastSession).getTime()) / 1000) : 0,
        drones: Object.keys(CyberDashboard.drones).length,
        detectionStats: CyberDashboard.detectionStats,
        alerts: CyberDashboard.alerts,
        droneDetails: Object.values(CyberDashboard.drones).map(drone => ({
            id: drone.id,
            status: drone.finalStatus || drone.status,
            spoofed: drone.finalSpoofed !== undefined ? drone.finalSpoofed : drone.spoofed,
            spoof_probability: drone.spoof_probability,
            attack_type: drone.attack_type,
            last_position: {
                lat: drone.lat,
                lon: drone.lon,
                altitude: drone.altitude
            }
        }))
    };
    
    const dataStr = JSON.stringify(results, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `drone-defense-results-${new Date().toISOString().slice(0,19).replace(/:/g,'-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    showNotification('Results saved successfully!', 'success');
    addSystemLog('Detection results exported', 'success');
}

// ============================================
// GPS DATA HANDLING WITH FIXED STATUS THRESHOLDS
// ============================================

function handleGPSData(gpsData) {
    console.log('📡 GPS DATA RECEIVED:', gpsData);
    
    const backendDroneId = gpsData.drone_id || 'drone_backend_001';
    
    let droneNumber = backendDroneId.match(/_(\d+)$/);
    if (droneNumber) {
        droneNumber = parseInt(droneNumber[1]);
    } else {
        droneNumber = Object.keys(CyberDashboard.drones).length + 1;
    }
    
    const droneId = `Drone ${droneNumber}`;
    
    console.log(`🎯 Processing: ${backendDroneId} → ${droneId}`);
    
    const existingDrone = CyberDashboard.drones[droneId];
    
    let incomingStatus = gpsData.status || 'normal';
    let incomingSpoofed = gpsData.spoofing_detected || false;
    let incomingProbability = gpsData.spoof_probability || 0;
    
    console.log(`   Backend Status: ${incomingStatus}, Spoofed: ${incomingSpoofed}, Probability: ${(incomingProbability * 100).toFixed(0)}%`);
    
    // STATUS CLASSIFICATION THRESHOLDS (FIXED):
    // Probability < 30% → NORMAL
    // Probability 30-69% → SUSPICIOUS  
    // Probability >= 70% OR status='spoofed' → SPOOFED
    
    let finalStatus;
    let finalSpoofed;
    
    if (existingDrone) {
        // Apply locking rules
        if (existingDrone.finalSpoofed === true || existingDrone.finalStatus === 'spoofed') {
            finalStatus = 'spoofed';
            finalSpoofed = true;
            console.log(`🔒 ${droneId}: LOCKED as SPOOFED`);
        }
        else if (existingDrone.finalStatus === 'suspicious') {
            if (incomingStatus === 'spoofed' || incomingSpoofed || incomingProbability >= 0.70) {
                finalStatus = 'spoofed';
                finalSpoofed = true;
                console.log(`⬆️ ${droneId}: UPGRADED SUSPICIOUS → SPOOFED`);
            } else {
                finalStatus = 'suspicious';
                finalSpoofed = false;
                console.log(`🔒 ${droneId}: LOCKED as SUSPICIOUS`);
            }
        }
        else {
            // Was normal, check thresholds
            if (incomingStatus === 'spoofed' || incomingSpoofed || incomingProbability >= 0.70) {
                finalStatus = 'spoofed';
                finalSpoofed = true;
                console.log(`⚠️ ${droneId}: NORMAL → SPOOFED`);
            } else if (incomingProbability >= 0.30 && incomingProbability < 0.70) {
                finalStatus = 'suspicious';
                finalSpoofed = false;
                console.log(`⚠️ ${droneId}: NORMAL → SUSPICIOUS`);
            } else {
                finalStatus = 'normal';
                finalSpoofed = false;
            }
        }
    } else {
        // New drone - classify by thresholds
        if (incomingStatus === 'spoofed' || incomingSpoofed || incomingProbability >= 0.70) {
            finalStatus = 'spoofed';
            finalSpoofed = true;
            console.log(`🆕 ${droneId}: Initial SPOOFED (prob: ${(incomingProbability * 100).toFixed(0)}%)`);
        } else if (incomingProbability >= 0.30 && incomingProbability < 0.70) {
            finalStatus = 'suspicious';
            finalSpoofed = false;
            console.log(`🆕 ${droneId}: Initial SUSPICIOUS (prob: ${(incomingProbability * 100).toFixed(0)}%)`);
        } else {
            finalStatus = 'normal';
            finalSpoofed = false;
            console.log(`🆕 ${droneId}: Initial NORMAL (prob: ${(incomingProbability * 100).toFixed(0)}%)`);
        }
    }
    
    const drone = {
        id: droneId,
        backendId: backendDroneId,
        lat: gpsData.latitude,
        lon: gpsData.longitude,
        lng: gpsData.longitude,
        altitude: gpsData.altitude,
        speed: gpsData.speed,
        heading: gpsData.heading,
        
        originalStatus: incomingStatus,
        status: finalStatus,
        finalStatus: finalStatus,
        finalSpoofed: finalSpoofed,
        
        spoofed: finalSpoofed,
        threat_level: finalStatus === 'spoofed' ? 'high' : finalStatus === 'suspicious' ? 'medium' : 'low',
        spoof_probability: incomingProbability,
        attack_type: gpsData.attack_type || 'none',
        timestamp: gpsData.timestamp,
        battery: existingDrone?.battery || (85 - (Math.random() * 10)),
        signalStrength: existingDrone?.signalStrength || (90 - (Math.random() * 20)),
        lastUpdate: new Date()
    };
    
    console.log(`✅ ${drone.id}: Status=${drone.finalStatus}, Prob=${(drone.spoof_probability * 100).toFixed(0)}%`);
    
    CyberDashboard.drones[droneId] = drone;
    
    const totalDrones = Object.keys(CyberDashboard.drones).length;
    console.log(`📊 Total: ${totalDrones} drones`);
    
    // Update stats ONLY on status changes
    if (!existingDrone || existingDrone.finalStatus !== finalStatus) {
        if (finalStatus === 'spoofed' && (!existingDrone || existingDrone.finalStatus !== 'spoofed')) {
            if (!existingDrone) {
                CyberDashboard.detectionStats.total++;
            }
            CyberDashboard.detectionStats.spoofed++;
            createAlert(droneId, `⚠️ SPOOFED! Attack: ${drone.attack_type}`, 'critical');
        } else if (finalStatus === 'suspicious' && (!existingDrone || existingDrone.finalStatus !== 'suspicious')) {
            if (!existingDrone) {
                CyberDashboard.detectionStats.total++;
            }
            CyberDashboard.detectionStats.suspicious++;
            createAlert(droneId, `⚠️ SUSPICIOUS! Probability: ${(incomingProbability * 100).toFixed(0)}%`, 'warning');
        } else if (finalStatus === 'normal' && !existingDrone) {
            CyberDashboard.detectionStats.normal++;
            CyberDashboard.detectionStats.total++;
        }
    }
    
    updateStats();
    updateMap();
    updateDroneTable();
    
    // Update threat chart
    if (typeof updateThreatChart === 'function') {
        updateThreatChart();
    }
    
    if (typeof updateLeafletMap === 'function') {
        updateLeafletMap(CyberDashboard.drones);
    }
    
    if (!CyberDashboard.mapCentered && typeof centerMapOnDrones === 'function') {
        centerMapOnDrones();
        CyberDashboard.mapCentered = true;
    }
    
    console.log('✅ GPS data processed');
}

// ============================================
// MAP AUTO-CENTERING
// ============================================

function centerMapOnDrones() {
    if (!leafletMap) {
        console.log('⚠️ Leaflet map not initialized yet, will retry...');
        setTimeout(() => centerMapOnDrones(), 500);
        return;
    }
    
    const drones = Object.values(CyberDashboard.drones);
    
    if (drones.length === 0) {
        leafletMap.setView([33.6844, 73.0479], 12);
        addSystemLog('Map centered on Islamabad/Rawalpindi (default)', 'info');
        return;
    }
    
    const lats = drones.map(d => d.lat);
    const lons = drones.map(d => d.lon);
    
    leafletMap.fitBounds([
        [Math.min(...lats), Math.min(...lons)],
        [Math.max(...lats), Math.max(...lons)]
    ], {
        padding: [50, 50],
        maxZoom: 13
    });
    
    addSystemLog(`Map auto-centered on ${drones.length} drones`, 'success');
    showNotification(`Map showing all ${drones.length} drones`, 'success');
}

// ============================================
// START SIMULATION (FIXED AT 6 DRONES)
// ============================================

function startSimulationUpdated() {
    if (CyberDashboard.isMonitoring) {
        showNotification('Monitoring already active', 'warning');
        return;
    }
    
    if (!CyberDashboard.wsConnected || !CyberDashboard.websocket) {
        showNotification('Backend not connected!', 'error');
        addSystemLog('Cannot start: WebSocket not connected', 'error');
        return;
    }
    
    const droneCount = 6; // FIXED
    const spoofRate = parseInt(document.getElementById('spoof-rate').value) || 20;
    const duration = 60;
    
    console.log('🚀 STARTING SIMULATION:');
    console.log(`   Drones: ${droneCount} (FIXED)`);
    console.log(`   Spoof Rate: ${spoofRate}%`);
    
    CyberDashboard.isMonitoring = true;
    CyberDashboard.mapCentered = false;
    
    CyberDashboard.drones = {};
    CyberDashboard.detectionStats = { normal: 0, suspicious: 0, spoofed: 0, total: 0 };
    CyberDashboard.alerts = [];
    
    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;
    document.getElementById('system-status').innerHTML = '<span class="pulse-dot green"></span> MONITORING';
    
    addSystemLog(`MONITORING: 6 drones (${spoofRate}% spoof) in Islamabad`, 'success');
    
    const startCommand = {
        command: 'start',
        num_drones: droneCount,
        spoof_rate: spoofRate,
        duration: duration
    };
    
    try {
        CyberDashboard.websocket.send(JSON.stringify(startCommand));
        addSystemLog('Start command sent', 'info');
        showNotification(`Deploying 6 drones (${spoofRate}% spoofed)...`, 'info');
        
        saveSessionData();
        
        setTimeout(() => {
            navigateToPage('monitoring-map');
            setTimeout(() => centerMapOnDrones(), 1500);
            setTimeout(() => centerMapOnDrones(), 3000);
            setTimeout(() => centerMapOnDrones(), 5000);
        }, 1000);
        
    } catch (error) {
        console.error('Error:', error);
        addSystemLog('Failed to send start command', 'error');
        
        CyberDashboard.isMonitoring = false;
        document.getElementById('startBtn').disabled = false;
        document.getElementById('stopBtn').disabled = true;
        document.getElementById('system-status').innerHTML = '<span class="pulse-dot green"></span> OPERATIONAL';
    }
}

function logout() {
    if (CyberDashboard.isMonitoring) {
        if (confirm('Monitoring is active. Are you sure you want to exit?')) {
            stopSimulation();
            saveSessionData();
            window.location.href = 'login.html';
        }
    } else {
        saveSessionData();
        window.location.href = 'login.html';
    }
}

function recenterMap() {
    console.log('🎯 Manual recenter');
    if (leafletMap && Object.keys(CyberDashboard.drones).length > 0) {
        centerMapOnDrones();
    } else if (leafletMap) {
        leafletMap.setView([33.6844, 73.0479], 12);
        showNotification('Map centered on Islamabad', 'info');
    }
}

window.recenterMap = recenterMap;