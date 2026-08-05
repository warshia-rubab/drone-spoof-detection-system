/**
 * Alert Manager for Drone Spoof Detection System
 * Handles alert notifications, sounds, and visual indicators
 */

class AlertManager {
    constructor() {
        this.alerts = [];
        this.maxAlerts = 100;
        this.audioEnabled = true;
        this.notificationEnabled = true;
        this.alertSounds = {
            'critical': 'https://assets.mixkit.co/sfx/preview/mixkit-alarm-digital-clock-beep-989.mp3',
            'warning': 'https://assets.mixkit.co/sfx/preview/mixkit-warning-alarm-buzzer-957.mp3'
        };
        this.audioCache = {};
        
        // Initialize audio
        this.initAudio();
        
        // Load settings
        this.loadSettings();
    }
    
    initAudio() {
        // Preload audio files
        for (const [severity, url] of Object.entries(this.alertSounds)) {
            const audio = new Audio();
            audio.src = url;
            audio.preload = 'auto';
            this.audioCache[severity] = audio;
        }
    }
    
    loadSettings() {
        const settings = localStorage.getItem('alertManagerSettings');
        if (settings) {
            const parsed = JSON.parse(settings);
            this.audioEnabled = parsed.audioEnabled !== false;
            this.notificationEnabled = parsed.notificationEnabled !== false;
            this.maxAlerts = parsed.maxAlerts || 100;
        }
    }
    
    saveSettings() {
        const settings = {
            audioEnabled: this.audioEnabled,
            notificationEnabled: this.notificationEnabled,
            maxAlerts: this.maxAlerts
        };
        localStorage.setItem('alertManagerSettings', JSON.stringify(settings));
    }
    
    addAlert(alertData) {
        // Generate ID if not present
        if (!alertData.id) {
            alertData.id = `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
        
        // Add timestamp if not present
        if (!alertData.timestamp) {
            alertData.timestamp = new Date().toISOString();
        }
        
        // Set default values
        alertData.resolved = alertData.resolved || false;
        alertData.acknowledged = alertData.acknowledged || false;
        
        // Add to alerts array
        this.alerts.unshift(alertData);
        
        // Limit array size
        if (this.alerts.length > this.maxAlerts) {
            this.alerts = this.alerts.slice(0, this.maxAlerts);
        }
        
        // Trigger notifications
        this.handleNewAlert(alertData);
        
        // Update UI
        this.updateAlertDisplay();
        
        // Save to localStorage for persistence
        this.saveAlertsToStorage();
        
        return alertData.id;
    }
    
    handleNewAlert(alert) {
        // Play sound if enabled and alert is not resolved
        if (this.audioEnabled && !alert.resolved && alert.severity) {
            this.playAlertSound(alert.severity);
        }
        
        // Show notification if enabled
        if (this.notificationEnabled && !alert.resolved) {
            this.showDesktopNotification(alert);
        }
        
        // Update badge count
        this.updateBadgeCount();
        
        // Trigger custom event
        this.dispatchAlertEvent('newAlert', alert);
    }
    
    playAlertSound(severity) {
        const audio = this.audioCache[severity] || this.audioCache.critical;
        if (audio) {
            audio.currentTime = 0;
            audio.play().catch(e => {
                console.log('Audio play failed:', e);
                // Fallback to beep
                if (severity === 'critical') {
                    this.playBeep(1000, 500);
                } else {
                    this.playBeep(800, 300);
                }
            });
        }
    }
    
    playBeep(frequency, duration) {
        // Create web audio context for beep
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = frequency;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + duration / 1000);
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }
    
    showDesktopNotification(alert) {
        // Check if browser supports notifications
        if (!("Notification" in window)) {
            return;
        }
        
        // Check if permission is granted
        if (Notification.permission === "granted") {
            this.createNotification(alert);
        } 
        // Otherwise, ask for permission
        else if (Notification.permission !== "denied") {
            Notification.requestPermission().then(permission => {
                if (permission === "granted") {
                    this.createNotification(alert);
                }
            });
        }
    }
    
    createNotification(alert) {
        const options = {
            body: `Drone: ${alert.drone_id}\nStatus: ${alert.status}\nProbability: ${(alert.spoof_probability * 100).toFixed(1)}%`,
            icon: this.getAlertIcon(alert.severity),
            badge: '/favicon.ico',
            tag: alert.id,
            requireInteraction: alert.severity === 'critical',
            data: alert
        };
        
        const notification = new Notification(
            `Drone Spoof ${alert.severity === 'critical' ? 'Critical Alert' : 'Warning'}`,
            options
        );
        
        // Handle notification click
        notification.onclick = () => {
            window.focus();
            this.focusOnAlert(alert);
            notification.close();
        };
        
        // Auto-close after 10 seconds for warnings
        if (alert.severity === 'warning') {
            setTimeout(() => notification.close(), 10000);
        }
    }
    
    getAlertIcon(severity) {
        const icons = {
            'critical': '⚠️',
            'warning': '⚠️'
        };
        return icons[severity] || '⚠️';
    }
    
    focusOnAlert(alert) {
        // Focus on the drone in the map
        if (window.focusOnDrone) {
            window.focusOnDrone(alert.drone_id);
        }
        
        // Mark as acknowledged
        this.acknowledgeAlert(alert.id);
    }
    
    acknowledgeAlert(alertId) {
        const alert = this.alerts.find(a => a.id === alertId);
        if (alert) {
            alert.acknowledged = true;
            this.updateAlertDisplay();
            this.saveAlertsToStorage();
        }
    }
    
    resolveAlert(alertId, resolvedBy = 'user') {
        const alert = this.alerts.find(a => a.id === alertId);
        if (alert) {
            alert.resolved = true;
            alert.resolved_at = new Date().toISOString();
            alert.resolved_by = resolvedBy;
            
            this.updateAlertDisplay();
            this.saveAlertsToStorage();
            this.updateBadgeCount();
            
            this.dispatchAlertEvent('alertResolved', alert);
            
            return true;
        }
        return false;
    }
    
    updateAlertDisplay() {
        // This function would update the HTML display
        // It should be implemented based on your UI structure
        
        const alertPanel = document.getElementById('alert-panel');
        if (!alertPanel) return;
        
        // Filter unresolved alerts
        const unresolvedAlerts = this.alerts.filter(a => !a.resolved);
        
        if (unresolvedAlerts.length === 0) {
            alertPanel.innerHTML = `
                <div class="text-center text-muted py-4">
                    <i class="fas fa-bell-slash fa-2x mb-2"></i>
                    <p>No active alerts</p>
                </div>
            `;
            return;
        }
        
        // Create alert items
        let alertHtml = '';
        unresolvedAlerts.slice(0, 10).forEach(alert => {
            const timeAgo = this.getTimeAgo(alert.timestamp);
            const icon = alert.severity === 'critical' ? 'fa-exclamation-circle' : 'fa-exclamation-triangle';
            
            alertHtml += `
                <div class="alert-item alert-${alert.severity} ${alert.acknowledged ? 'acknowledged' : ''}">
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <i class="fas ${icon} me-2"></i>
                            <strong>${alert.drone_id}</strong>
                        </div>
                        <small class="text-muted">${timeAgo}</small>
                    </div>
                    <div class="mt-2">
                        Status: <span class="badge bg-${this.getStatusColor(alert.status)}">${alert.status}</span>
                        <br>
                        Probability: <strong>${(alert.spoof_probability * 100).toFixed(1)}%</strong>
                    </div>
                    <div class="mt-2">
                        <button class="btn btn-sm btn-outline-success" onclick="alertManager.resolveAlert('${alert.id}')">
                            <i class="fas fa-check me-1"></i> Resolve
                        </button>
                        <button class="btn btn-sm btn-outline-primary" onclick="alertManager.focusOnAlert(${JSON.stringify(alert).replace(/"/g, '&quot;')})">
                            <i class="fas fa-search-location me-1"></i> Locate
                        </button>
                        ${!alert.acknowledged ? `
                            <button class="btn btn-sm btn-outline-secondary" onclick="alertManager.acknowledgeAlert('${alert.id}')">
                                <i class="fas fa-eye me-1"></i> Acknowledge
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        });
        
        alertPanel.innerHTML = alertHtml;
    }
    
    updateBadgeCount() {
        const unresolvedCount = this.alerts.filter(a => !a.resolved).length;
        
        // Update title badge
        if (unresolvedCount > 0) {
            document.title = `(${unresolvedCount}) Drone Spoof Detection`;
        } else {
            document.title = 'Drone Spoof Detection';
        }
        
        // Update badge in UI
        const badgeElement = document.getElementById('active-alerts-count');
        if (badgeElement) {
            badgeElement.textContent = unresolvedCount;
            
            // Add animation for new alerts
            if (unresolvedCount > 0) {
                badgeElement.classList.add('pulse');
                setTimeout(() => badgeElement.classList.remove('pulse'), 1000);
            }
        }
    }
    
    getTimeAgo(timestamp) {
        const now = new Date();
        const past = new Date(timestamp);
        const diffMs = now - past;
        const diffMins = Math.floor(diffMs / 60000);
        
        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        
        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours}h ago`;
        
        const diffDays = Math.floor(diffHours / 24);
        return `${diffDays}d ago`;
    }
    
    getStatusColor(status) {
        switch(status) {
            case 'spoofed': return 'danger';
            case 'suspicious': return 'warning';
            case 'normal': return 'success';
            default: return 'secondary';
        }
    }
    
    dispatchAlertEvent(eventName, alert) {
        const event = new CustomEvent(`alert:${eventName}`, {
            detail: alert
        });
        window.dispatchEvent(event);
    }
    
    saveAlertsToStorage() {
        try {
            localStorage.setItem('droneAlerts', JSON.stringify(this.alerts));
        } catch (e) {
            console.log('Failed to save alerts to localStorage:', e);
        }
    }
    
    loadAlertsFromStorage() {
        try {
            const savedAlerts = localStorage.getItem('droneAlerts');
            if (savedAlerts) {
                this.alerts = JSON.parse(savedAlerts);
                this.updateAlertDisplay();
                this.updateBadgeCount();
            }
        } catch (e) {
            console.log('Failed to load alerts from localStorage:', e);
        }
    }
    
    clearAllAlerts() {
        if (confirm('Are you sure you want to clear all alerts?')) {
            this.alerts = [];
            this.updateAlertDisplay();
            this.updateBadgeCount();
            localStorage.removeItem('droneAlerts');
        }
    }
    
    getAlertStatistics() {
        const total = this.alerts.length;
        const resolved = this.alerts.filter(a => a.resolved).length;
        const critical = this.alerts.filter(a => a.severity === 'critical').length;
        const warning = this.alerts.filter(a => a.severity === 'warning').length;
        
        return {
            total,
            resolved,
            unresolved: total - resolved,
            critical,
            warning,
            resolutionRate: total > 0 ? (resolved / total) * 100 : 0
        };
    }
    
    exportAlerts(format = 'json') {
        const stats = this.getAlertStatistics();
        
        if (format === 'json') {
            const data = {
                alerts: this.alerts,
                statistics: stats,
                exported_at: new Date().toISOString()
            };
            
            const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `drone-alerts-${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);
            
        } else if (format === 'csv') {
            // Convert to CSV
            const headers = ['id', 'drone_id', 'timestamp', 'severity', 'status', 'spoof_probability', 'resolved', 'resolved_at'];
            const csvRows = [headers.join(',')];
            
            this.alerts.forEach(alert => {
                const row = headers.map(header => {
                    const value = alert[header];
                    return `"${value}"`;
                });
                csvRows.push(row.join(','));
            });
            
            const csv = csvRows.join('\n');
            const blob = new Blob([csv], {type: 'text/csv'});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `drone-alerts-${new Date().toISOString().split('T')[0]}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        }
    }
    
    toggleAudio(enabled) {
        this.audioEnabled = enabled;
        this.saveSettings();
    }
    
    toggleNotifications(enabled) {
        this.notificationEnabled = enabled;
        this.saveSettings();
    }
}

// Create global instance
const alertManager = new AlertManager();

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    alertManager.loadAlertsFromStorage();
    
    // Listen for WebSocket alerts
    if (window.socket) {
        window.socket.addEventListener('message', (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.type === 'alert') {
                    alertManager.addAlert(data.data);
                }
            } catch (e) {
                console.error('Error processing WebSocket message:', e);
            }
        });
    }
    
    // Listen for API alerts
    window.addEventListener('alert:newAlert', (event) => {
        console.log('New alert received:', event.detail);
    });
});

// Add CSS for animations
const style = document.createElement('style');
style.textContent = `
    .pulse {
        animation: pulse 1s infinite;
    }
    
    @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.1); }
        100% { transform: scale(1); }
    }
    
    .alert-item {
        transition: all 0.3s ease;
    }
    
    .alert-item.acknowledged {
        opacity: 0.7;
        border-left-color: #6c757d !important;
    }
    
    .alert-critical {
        border-left: 4px solid #dc3545;
        background-color: rgba(220, 53, 69, 0.05);
    }
    
    .alert-warning {
        border-left: 4px solid #ffc107;
        background-color: rgba(255, 193, 7, 0.05);
    }
`;
document.head.appendChild(style);

// Export for use in other scripts
window.alertManager = alertManager;