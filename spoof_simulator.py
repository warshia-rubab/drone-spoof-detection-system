"""
==================================================================================
GPS SPOOFING DETECTION SYSTEM - COMPLETE CODE WITH REPLAY ATTACK DETECTION
==================================================================================

FEATURES:
✅ 5 Attack Scenarios (slow_drift, sudden_jump, velocity_anomaly, multi_path, replay_attack)
✅ Physics-based Detection (distance jumps & velocity spikes)
✅ Replay Attack Detection (pattern repetition analysis)
✅ Detection Priority (replay > velocity > distance)
✅ Detection Persistence (5-cycle cooldown, no flickering)
✅ Explainable Alerts (reason codes)
✅ Anomaly Scoring (0.0 - 1.0 confidence)
✅ Windows-friendly testing

USAGE:
    python spoof_simulator.py

==================================================================================
"""

import time
import threading
import random
from datetime import datetime
import json
import math
import sys
from collections import deque


class SpoofSimulator:
    """Simulates various GPS spoofing attack scenarios with real-time detection."""
    
    def __init__(self, simulation_id=None):
        """Initialize the spoofing simulator."""
        self.simulation_id = simulation_id or f"sim_{int(time.time())}"
        self.is_running = False
        self.simulation_thread = None
        self.current_scenario = None
        
        # --- Persistent drone state (REALISM) ---
        self.base_lat = 27.5916
        self.base_lon = 68.6184
        self.base_alt = 100.0

        self.current_lat = self.base_lat
        self.current_lon = self.base_lon
        self.current_alt = self.base_alt

        self.speed_mps = 5.0
        self.heading_deg = 90.0
        
        # --- Replay attack buffer ---
        self.replay_buffer = [
            (27.5916, 68.6184),
            (27.5917, 68.6185),
            (27.5918, 68.6186),
            (27.5919, 68.6187),
            (27.5920, 68.6188),
        ]
        self.replay_step = 0

        # --- Previous position memory (for detection) ---
        self.prev_lat = None
        self.prev_lon = None
        self.prev_time = None
        self.spoof_reason = None
        
        # --- Detection Persistence (3.2) ---
        self.spoofing_active = False
        self.spoofing_cooldown = 0
        
        # --- Reason Codes (3.3) ---
        self.last_detection_reason = None
        
        # --- Anomaly Score (3.4) ---
        self.anomaly_score = 0.0
        
        # --- GPS History for Replay Detection ---
        self.history = deque(maxlen=50)  # Store last 50 GPS points
        
        # --- Slow Drift Detection (NEW) ---
        self.drift_start_lat = None
        self.drift_start_lon = None
        self.drift_start_time = None
        self.cumulative_drift_distance = 0.0

        self.simulation_data = {
            "id": self.simulation_id,
            "start_time": None,
            "end_time": None,
            "status": "stopped",
            "scenario": None,
            "metrics": {}
        }
        
        # Define available spoofing scenarios
        self.scenarios = {
            "slow_drift": {
                "name": "Slow Position Drift",
                "description": "Gradual shift in GPS coordinates over time",
                "severity": "low"
            },
            "sudden_jump": {
                "name": "Sudden Position Jump",
                "description": "Instantaneous large position change",
                "severity": "high"
            },
            "velocity_anomaly": {
                "name": "Velocity Anomaly",
                "description": "Unrealistic speed changes",
                "severity": "medium"
            },
            "multi_path": {
                "name": "Multi-path Attack",
                "description": "Signal reflection causing position errors",
                "severity": "medium"
            },
            "replay_attack": {
                "name": "Replay Attack",
                "description": "Replaying legitimate GPS signals",
                "severity": "high"
            }
        }
    
    def start(self, scenario="slow_drift", duration=60):
        """Start the simulation with a specific scenario."""
        duration = int(duration)
        if self.is_running:
            return {"error": "Simulation already running", "id": self.simulation_id}
        
        if scenario not in self.scenarios:
            return {"error": f"Unknown scenario: {scenario}"}
        
        self.current_scenario = scenario
        self.is_running = True
        self.simulation_data = {
            "id": self.simulation_id,
            "start_time": datetime.now().isoformat(),
            "end_time": None,
            "status": "running",
            "scenario": scenario,
            "scenario_details": self.scenarios[scenario],
            "duration": duration,
            "metrics": {
                "spoofing_detected": False,
                "confidence": 0,
                "anomaly_score": 0,
                "positions_generated": 0,
                "alerts_triggered": 0
            }
        }
        
        # Start simulation in a separate thread
        self.simulation_thread = threading.Thread(
            target=self._run_simulation,
            args=(scenario, duration),
            daemon=True
        )
        self.simulation_thread.start()
        
        return {
            "success": True,
            "message": f"Simulation started with scenario: {scenario}",
            "simulation_id": self.simulation_id,
            "scenario": self.scenarios[scenario],
            "duration": duration
        }
    
    def stop(self):
        """Stop the running simulation."""
        if not self.is_running:
            return {"error": "No simulation running"}
        
        self.is_running = False
        if self.simulation_thread:
            self.simulation_thread.join(timeout=5)
        
        self.simulation_data["end_time"] = datetime.now().isoformat()
        self.simulation_data["status"] = "completed"
        
        return {
            "success": True,
            "message": "Simulation stopped",
            "simulation_id": self.simulation_id,
            "data": self.simulation_data
        }
    
    def get_status(self):
        """Get current simulation status."""
        return {
            "is_running": self.is_running,
            "simulation_id": self.simulation_id,
            "scenario": self.current_scenario,
            "data": self.simulation_data
        }
    
    def get_scenarios(self):
        """Get available simulation scenarios."""
        return self.scenarios
    
    def _move_forward(self):
        """Move drone forward based on current speed and heading."""
        delta = self.speed_mps / 111_000  # meters → degrees
        rad = math.radians(self.heading_deg)

        self.current_lat += delta * math.cos(rad)
        self.current_lon += delta * math.sin(rad)

    def _distance_meters(self, lat1, lon1, lat2, lon2):
        """Calculate approximate distance between two GPS coordinates in meters."""
        return math.sqrt(
            (lat1 - lat2)**2 + (lon1 - lon2)**2
        ) * 111_000

    def detect_replay_attack(self):
        """
        Detect GPS replay attacks by analyzing position repetition patterns.
        
        Returns:
            tuple: (detected, reason, score)
                - detected (bool): True if replay attack detected
                - reason (str): Detection reason code
                - score (float): Anomaly confidence (0.0-1.0)
        """
        # Need minimum history to detect patterns
        if len(self.history) < 20:
            return False, None, 0.0

        # Count unique positions vs total positions
        unique_points = set(self.history)
        repetition_ratio = 1 - (len(unique_points) / len(self.history))

        # If more than 40% of recent positions are repeats → replay attack
        if repetition_ratio > 0.4:
            return True, "replayed_gps_sequence", round(repetition_ratio, 2)

        return False, None, 0.0

    def _detect_spoofing(self):
        """
        Detect GPS spoofing using physics-based rules + replay detection.
        
        Detection Priority (highest to lowest):
        1. Replay attack (pattern repetition)
        2. Velocity spike (impossible speed)
        3. Distance jump (impossible movement)
        4. Slow drift (cumulative drift >15m)
        
        Features:
        - Distance jump detection (>30 meters)
        - Velocity spike detection (>25 m/s)
        - Replay attack detection (pattern repetition)
        - Slow drift detection (>15m cumulative)
        - Persistent alerts (5-cycle cooldown)
        - Reason codes for explainability
        - Anomaly scoring with decay
        """
        self.spoof_reason = None
        
        # First data point → nothing to compare
        if self.prev_lat is None:
            self.prev_lat = self.current_lat
            self.prev_lon = self.current_lon
            self.prev_time = time.time()
            return

        current_time = time.time()
        dt = current_time - self.prev_time

        distance = self._distance_meters(
            self.prev_lat, self.prev_lon,
            self.current_lat, self.current_lon
        )

        speed = distance / max(dt, 0.001)

        # Check all detection methods
        replay_detected, replay_reason, replay_score = self.detect_replay_attack()
        velocity_detected = speed > 25  # m/s (~90 km/h)
        distance_detected = distance > 30  # meters
        
        # NEW: Detect slow drift (cumulative movement over time)
        slow_drift_detected = False
        if self.current_scenario == "slow_drift":
            # Initialize drift tracking on first detection cycle
            if self.drift_start_lat is None:
                self.drift_start_lat = self.current_lat
                self.drift_start_lon = self.current_lon
                self.drift_start_time = current_time
                self.cumulative_drift_distance = 0.0
            else:
                # Calculate cumulative drift from start position
                total_drift = self._distance_meters(
                    self.drift_start_lat, self.drift_start_lon,
                    self.current_lat, self.current_lon
                )
                
                # Also accumulate distance traveled
                self.cumulative_drift_distance += distance
                
                # Detect if we've drifted more than 15 meters from start
                # OR if we've traveled more than 50 meters in a meandering path
                time_elapsed = current_time - self.drift_start_time
                
                if total_drift > 15 or (self.cumulative_drift_distance > 50 and time_elapsed > 10):
                    slow_drift_detected = True

        # Detection flags
        detected_now = False

        # ✅ DETECTION PRIORITY: Replay > Velocity > Distance > Slow Drift
        if replay_detected:
            self.spoofing_active = True
            self.spoofing_cooldown = 5
            self.last_detection_reason = replay_reason
            self.spoof_reason = replay_reason
            self.anomaly_score = replay_score
            detected_now = True
        elif velocity_detected:
            self.spoofing_active = True
            self.spoofing_cooldown = 5
            self.last_detection_reason = "velocity_spike"
            self.spoof_reason = "velocity_spike"
            self.anomaly_score = 0.95
            detected_now = True
        elif distance_detected:
            self.spoofing_active = True
            self.spoofing_cooldown = 5
            self.last_detection_reason = "distance_jump"
            self.spoof_reason = "distance_jump"
            self.anomaly_score = 0.85
            detected_now = True
        elif slow_drift_detected:  # NEW!
            self.spoofing_active = True
            self.spoofing_cooldown = 5
            self.last_detection_reason = "slow_drift"
            self.spoof_reason = "slow_drift"
            self.anomaly_score = 0.75
            detected_now = True

        # Handle cooldown and decay
        if not detected_now:
            if self.spoofing_cooldown > 0:
                self.spoofing_cooldown -= 1
                # Still in cooldown period - remain suspicious
                self.spoof_reason = self.last_detection_reason
            else:
                # Cooldown expired - clear the threat
                self.spoofing_active = False
                self.last_detection_reason = None
            
            # Decay anomaly score when no new detection
            self.anomaly_score *= 0.9
            if self.anomaly_score < 0.01:
                self.anomaly_score = 0.0

        # Update metrics based on active status
        self.simulation_data["metrics"]["spoofing_detected"] = self.spoofing_active
        if detected_now:
            self.simulation_data["metrics"]["alerts_triggered"] += 1
        self.simulation_data["metrics"]["anomaly_score"] = round(self.anomaly_score, 2)

        # Update memory
        self.prev_lat = self.current_lat
        self.prev_lon = self.current_lon
        self.prev_time = current_time

    def _run_simulation(self, scenario, duration):
        """Internal method to run the simulation logic."""
        start_time = time.time()
        
        while self.is_running and (time.time() - start_time) < duration:
            try:
                # Simulate different attack patterns based on scenario
                if scenario == "slow_drift":
                    self._simulate_slow_drift()
                elif scenario == "sudden_jump":
                    self._simulate_sudden_jump()
                elif scenario == "velocity_anomaly":
                    self._simulate_velocity_anomaly()
                elif scenario == "multi_path":
                    self._simulate_multi_path()
                elif scenario == "replay_attack":
                    self._simulate_replay_attack()
                
                # Update metrics
                self.simulation_data["metrics"]["positions_generated"] += 1
                
                time.sleep(1)  # Simulate 1-second intervals
                
            except Exception as e:
                print(f"Simulation error: {e}")
                break
        
        # Mark as completed if duration expired
        if time.time() - start_time >= duration:
            self.is_running = False
            self.simulation_data["end_time"] = datetime.now().isoformat()
            self.simulation_data["status"] = "completed"
    
    def _simulate_slow_drift(self):
        """Simulate gradual GPS drift."""
        self._move_forward()
        drift = random.uniform(0.000001, 0.000005)
        self.current_lat += drift
        self.current_lon += drift
        self._emit_position("slow_drift")
    
    def _simulate_sudden_jump(self):
        """Simulate sudden position jumps."""
        self._move_forward()
        if random.random() < 0.1:
            self.current_lat += random.uniform(0.001, 0.01)
            self.current_lon += random.uniform(0.001, 0.01)
        self._emit_position("sudden_jump")
    
    def _simulate_velocity_anomaly(self):
        """Simulate unrealistic speed changes."""
        if random.random() < 0.2:
            self.speed_mps = random.uniform(50, 100)
        else:
            self.speed_mps = 5.0

        self._move_forward()
        self._emit_position("velocity_anomaly")
    
    def _simulate_multi_path(self):
        """Simulate multipath interference."""
        self._move_forward()
        noise = random.uniform(-0.00001, 0.00001)
        self.current_lat += noise
        self.current_lon += noise
        self._emit_position("multi_path")
    
    def _simulate_replay_attack(self):
        """
        Simulate GPS replay attack by looping through saved GPS positions.
        This creates the exact pattern replay detection looks for.
        """
        # Use pre-recorded positions from replay buffer (looping)
        self.current_lat, self.current_lon = self.replay_buffer[self.replay_step % len(self.replay_buffer)]
        self.replay_step += 1

        self._emit_position("replay_attack")

    def _emit_position(self, attack_type):
        """Emit GPS position with spoofing detection results."""
        # Store current position in history BEFORE detection
        current_point = (self.current_lat, self.current_lon)
        self.history.append(current_point)
        
        # Run detection
        self._detect_spoofing()

        gps_point = {
            "timestamp": datetime.now().isoformat(),
            "latitude": self.current_lat,
            "longitude": self.current_lon,
            "altitude": self.current_alt,
            "speed": self.speed_mps,
            "heading": self.heading_deg,
            "attack_type": attack_type,
            "spoofing_detected": self.simulation_data["metrics"]["spoofing_detected"],
            "reason": self.spoof_reason,
            "anomaly_score": round(self.anomaly_score, 2)
        }

        print(json.dumps(gps_point))
    
    def generate_test_data(self, count=10):
        """Generate test GPS data points."""
        data_points = []
        base_lat = 27.5916
        base_lon = 68.6184
        
        for i in range(count):
            data_points.append({
                "timestamp": datetime.now().isoformat(),
                "latitude": base_lat + random.uniform(-0.01, 0.01),
                "longitude": base_lon + random.uniform(-0.01, 0.01),
                "altitude": random.uniform(50, 200),
                "speed": random.uniform(0, 30),
                "heading": random.uniform(0, 360),
                "satellites": random.randint(5, 12),
                "hdop": random.uniform(0.5, 2.5)
            })
        
        return data_points


# ==================================================================================
# TESTING CODE (Windows-Friendly)
# ==================================================================================

def print_header(text):
    """Print a formatted header."""
    print("\n" + "=" * 70)
    print(f"  {text}")
    print("=" * 70)


def run_test():
    """Run a comprehensive test of the spoofing detection system."""
    print_header("GPS SPOOFING DETECTION SYSTEM - TEST")
    
    # Create simulator
    simulator = SpoofSimulator()
    
    # Show available scenarios
    print("\n📋 Available Attack Scenarios:")
    for key, scenario in simulator.get_scenarios().items():
        severity_color = {"low": "🟢", "medium": "🟡", "high": "🔴"}
        symbol = severity_color.get(scenario['severity'], "⚪")
        print(f"   {symbol} {key}: {scenario['name']}")
        print(f"      └─ {scenario['description']}")
    
    print_header("STARTING REPLAY ATTACK TEST")
    print("\n⏱️  Duration: 25 seconds")
    print("🎯 Attack: replay_attack (replaying old GPS data)")
    print("\n🔍 Watch for:")
    print("   • spoofing_detected: true/false")
    print("   • reason: replayed_gps_sequence")
    print("   • anomaly_score: 0.0 to 1.0 (repetition ratio)")
    print("\n✅ Detection Priority: Replay > Velocity > Distance")
    print("\n" + "-" * 70)
    
    # Start simulation
    result = simulator.start("replay_attack", duration=25)
    
    if result.get("success"):
        print(f"\n✅ {result['message']}")
        print("\n📡 GPS DATA STREAM (Live Detection):")
        print("-" * 70)
        
        # Let it run
        time.sleep(26)
        
        # Get final results
        status = simulator.get_status()
        
        print_header("FINAL RESULTS")
        print(f"\n📊 Simulation Statistics:")
        print(f"   • Status: {status['data']['status']}")
        print(f"   • GPS Points Generated: {status['data']['metrics']['positions_generated']}")
        print(f"   • Spoofing Detected: {status['data']['metrics']['spoofing_detected']}")
        print(f"   • Total Alerts Triggered: {status['data']['metrics']['alerts_triggered']}")
        print(f"   • Final Anomaly Score: {status['data']['metrics']['anomaly_score']}")
        
        print("\n" + "=" * 70)
        print("✅ TEST COMPLETE!")
        print("=" * 70)
        
    else:
        print(f"\n❌ Error: {result.get('error')}")
    
    # Pause before exit (Windows-friendly)
    print("\nPress Enter to exit...")
    try:
        input()
    except:
        pass


# ==================================================================================
# MAIN ENTRY POINT
# ==================================================================================

if __name__ == "__main__":
    try:
        run_test()
    except KeyboardInterrupt:
        print("\n\n⚠️  Test interrupted by user")
        sys.exit(0)
    except Exception as e:
        print(f"\n❌ Error: {e}")
        print("\nPress Enter to exit...")
        try:
            input()
        except:
            pass