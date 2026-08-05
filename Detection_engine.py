# Backend/Detection_engine.py
import numpy as np
from datetime import datetime
from typing import Dict, List, Optional

# Try to import ML detector
try:
    from ml_detection import MLDetector
    ML_AVAILABLE = True
    print("✅ ML Detection module loaded")
except ImportError as e:
    ML_AVAILABLE = False
    print(f"⚠️ ML Detection not available: {e}")

class DetectionEngine:
    def __init__(self):
        self.thresholds = {
            'signal_anomaly': 0.85,
            'position_jump': 50.0,
            'velocity_anomaly': 30.0,
            'consistency_threshold': 0.7
        }
        self.detection_history = []
        self.timeline = []  # Timeline event storage
        
        # NEW: ML detector integration
        self.ml_detector = None
        self.previous_telemetry = {}  # Store previous telemetry for ML features
        
        if ML_AVAILABLE:
            try:
                self.ml_detector = MLDetector()
                # Train if not already trained
                if not self.ml_detector.is_trained:
                    print("🤖 Training ML model for first time...")
                    self.ml_detector.quick_train()
                else:
                    print("✅ ML model already trained and ready")
            except Exception as e:
                print(f"⚠️ ML detector initialization failed: {e}")
                self.ml_detector = None
        
    def analyze_telemetry(self, drone_id: str, telemetry: Dict) -> Dict:
        """Analyze telemetry data for spoofing indicators with ML enhancement."""
        
        # STEP 1: Rule-based detection (existing logic)
        spoof_probability = 0.0
        indicators = []
        
        # Check signal strength
        if 'signal_strength' in telemetry and telemetry['signal_strength'] < -90:
            spoof_probability += 0.3
            indicators.append('weak_signal')
        
        # Check SNR
        if 'snr' in telemetry and telemetry['snr'] < 15:
            spoof_probability += 0.2
            indicators.append('low_snr')
        
        # Check position jumps (simplified)
        if 'position' in telemetry:
            pos = telemetry['position']
            if 'lat' in pos and 'lon' in pos:
                # Add your position validation logic here
                pass
        
        # STEP 2: ML-based detection (NEW)
        ml_probability = 0.5  # Default if ML not available
        
        if self.ml_detector and self.ml_detector.is_trained:
            try:
                previous = self.previous_telemetry.get(drone_id)
                features = self.ml_detector.extract_features(telemetry, previous)
                ml_probability, ml_status = self.ml_detector.predict(features)
            except Exception as e:
                print(f"ML prediction error: {e}")
                ml_probability = 0.5
        
        # STEP 3: Combine rule-based and ML (ensemble approach)
        # 40% rules, 60% ML for better accuracy
        combined_probability = (spoof_probability * 0.4) + (ml_probability * 0.6)
        
        # Update previous telemetry for next prediction
        self.previous_telemetry[drone_id] = telemetry
        
        # Determine status
        status = 'normal'
        if combined_probability > self.thresholds['signal_anomaly']:
            status = 'spoofed'
        elif combined_probability > 0.5:
            status = 'suspicious'
        
        # Determine attack type
        attack_type = "Normal"
        gps_jump = 0
        velocity_change = 0
        signal_strength = telemetry.get('signal_strength', 0)
        
        # Calculate GPS jump if we have position data
        if 'position' in telemetry:
            pos = telemetry.get('position', {})
            # Simplified: you can enhance this with actual distance calculation
            if 'lat' in pos and 'lon' in pos:
                gps_jump = abs(pos.get('lat', 0)) * 10  # Placeholder logic
        
        # Calculate velocity change
        if 'speed' in telemetry:
            velocity_change = abs(telemetry.get('speed', 0))
        
        # Determine attack type based on indicators
        if gps_jump > 30:
            attack_type = "GPS Spoofing"
        elif signal_strength < -85:
            attack_type = "Signal Jamming"
        elif velocity_change > 20:
            attack_type = "Replay Attack"
        
        # Calculate health score (0-100)
        health = int(100 - (combined_probability * 100))
        health = max(0, min(100, health))
        
        # Determine threat level
        if combined_probability > 0.7:
            threat = "HIGH"
        elif combined_probability > 0.4:
            threat = "MEDIUM"
        else:
            threat = "LOW"
            
        result = {
            'drone_id': drone_id,
            'timestamp': datetime.now().isoformat(),
            'status': status,
            'spoof_probability': combined_probability,
            'ml_probability': ml_probability,  # NEW: Show ML contribution
            'rule_probability': spoof_probability,  # NEW: Show rule contribution
            'confidence': min(combined_probability * 1.2, 1.0),
            'indicators': indicators,
            'position': telemetry.get('position', {}),
            'attack_type': attack_type,
            'health': health,
            'threat': threat
        }
        
        self.detection_history.append({
            'drone_id': drone_id,
            'timestamp': result['timestamp'],
            'result': result
        })
        
        # Create and store timeline event
        import time
        event = {
            "time": time.time(),
            "drone_id": drone_id,
            "spoof_probability": combined_probability,
            "attack_type": attack_type,
            "threat": threat
        }
        self.timeline.append(event)
        
        # Keep only last 1000 timeline events
        if len(self.timeline) > 1000:
            self.timeline = self.timeline[-1000:]
        
        # Keep only last 10000 records
        if len(self.detection_history) > 10000:
            self.detection_history = self.detection_history[-10000:]
        
        return result
    
    def get_anomaly_trend(self, drone_id: str) -> List[Dict]:
        """Get anomaly trend for a specific drone."""
        drone_history = [
            h for h in self.detection_history 
            if h['drone_id'] == drone_id
        ][-10:]
        return drone_history
    
    def get_detection_history(self, drone_id: Optional[str] = None, limit: int = 100) -> List[Dict]:
        """Get detection history."""
        if drone_id:
            history = [h for h in self.detection_history if h['drone_id'] == drone_id]
        else:
            history = self.detection_history
            
        return history[-limit:]
    
    def update_thresholds(self, new_thresholds: Dict):
        """Update detection thresholds."""
        self.thresholds.update(new_thresholds)
    
    def get_timeline(self, limit: int = 100) -> List[Dict]:
        """Get timeline events."""
        return self.timeline[-limit:]

    def get_detection_summary(self):
        """Get summary of all detections."""
        total = len(self.detection_history)
        spoofed = len([h for h in self.detection_history 
                      if h['result']['status'] == 'spoofed'])
        suspicious = len([h for h in self.detection_history 
                         if h['result']['status'] == 'suspicious'])
        
        return {
            'total_detections': total,
            'spoofed_count': spoofed,
            'suspicious_count': suspicious,
            'spoof_rate': spoofed / max(total, 1)
        }

    def reset_history(self):
        """Clear detection history."""
        self.detection_history = []
        print("Detection history cleared")
