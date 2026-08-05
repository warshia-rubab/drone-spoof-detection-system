"""
ML-based GPS Spoofing Detection Model
Quick implementation with Random Forest
"""

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
import joblib
import os

class MLDetector:
    """Simple ML-based detection."""
    
    def __init__(self):
        self.model = RandomForestClassifier(n_estimators=50, random_state=42)
        self.scaler = StandardScaler()
        self.is_trained = False
        
        # Try to load pre-trained model
        if os.path.exists('models/detector.pkl'):
            self.load_model()
    
    def extract_features(self, telemetry, previous=None):
        """Extract 7 key features from telemetry."""
        features = []
        
        # Feature 1-2: Signal quality
        features.append(telemetry.get('signal_strength', -80))
        features.append(telemetry.get('snr', 15))
        
        # Feature 3-7: Movement (if we have previous data)
        if previous:
            # Distance jump
            dist = self._calc_distance(
                previous.get('position', {}),
                telemetry.get('position', {})
            )
            features.append(dist)
            
            # Velocity
            features.append(telemetry.get('speed', 0))
            
            # Altitude change
            alt_change = abs(
                telemetry.get('position', {}).get('altitude', 0) -
                previous.get('position', {}).get('altitude', 0)
            )
            features.append(alt_change)
            
            # Heading change
            heading_change = abs(
                telemetry.get('heading', 0) -
                previous.get('heading', 0)
            )
            features.append(heading_change)
            
            # Signal consistency
            signal_diff = abs(
                telemetry.get('signal_strength', -80) -
                previous.get('signal_strength', -80)
            )
            features.append(signal_diff)
        else:
            features.extend([0, 0, 0, 0, 0])
        
        return np.array(features).reshape(1, -1)
    
    def _calc_distance(self, pos1, pos2):
        """Quick distance calculation in meters."""
        if not pos1 or not pos2:
            return 0
        
        lat1, lon1 = pos1.get('lat', 0), pos1.get('lon', 0)
        lat2, lon2 = pos2.get('lat', 0), pos2.get('lon', 0)
        
        # Simple Euclidean approximation (good enough for small distances)
        dlat = (lat2 - lat1) * 111000  # degrees to meters
        dlon = (lon2 - lon1) * 111000 * np.cos(np.radians(lat1))
        
        return np.sqrt(dlat**2 + dlon**2)
    
    def quick_train(self):
        """Quick training with synthetic data."""
        print("🤖 Generating training data...")
        
        # 500 normal samples
        normal = []
        for _ in range(500):
            normal.append([
                np.random.uniform(-85, -65),  # signal_strength
                np.random.uniform(18, 30),     # snr
                np.random.uniform(0, 20),      # distance
                np.random.uniform(5, 25),      # velocity
                np.random.uniform(0, 5),       # altitude_change
                np.random.uniform(0, 15),      # heading_change
                np.random.uniform(0, 5)        # signal_consistency
            ])
        
        # 500 spoofed samples
        spoofed = []
        for _ in range(500):
            spoofed.append([
                np.random.uniform(-100, -85),  # weak signal
                np.random.uniform(5, 18),      # low snr
                np.random.uniform(30, 200),    # large jump
                np.random.uniform(30, 100),    # high velocity
                np.random.uniform(10, 50),     # altitude spike
                np.random.uniform(30, 180),    # heading change
                np.random.uniform(10, 30)      # signal inconsistent
            ])
        
        X = np.array(normal + spoofed)
        y = np.array([0] * 500 + [1] * 500)
        
        # Shuffle
        idx = np.random.permutation(len(X))
        X, y = X[idx], y[idx]
        
        # Train
        print("🧠 Training model...")
        X_scaled = self.scaler.fit_transform(X)
        self.model.fit(X_scaled, y)
        self.is_trained = True
        
        accuracy = self.model.score(X_scaled, y)
        print(f"✅ Model trained! Accuracy: {accuracy:.2%}")
        
        # Save
        self.save_model()
        return accuracy
    
    def predict(self, features):
        """Predict if telemetry is spoofed."""
        if not self.is_trained:
            return 0.5, 'untrained'
        
        features_scaled = self.scaler.transform(features)
        prediction = self.model.predict(features_scaled)[0]
        probabilities = self.model.predict_proba(features_scaled)[0]
        
        # probabilities[1] is the probability of class 1 (spoofed)
        return probabilities[1], 'spoofed' if prediction == 1 else 'normal'
    
    def save_model(self):
        """Save model to disk."""
        os.makedirs('models', exist_ok=True)
        joblib.dump({
            'model': self.model,
            'scaler': self.scaler
        }, 'models/detector.pkl')
        print("💾 Model saved to models/detector.pkl")
    
    def load_model(self):
        """Load model from disk."""
        try:
            data = joblib.load('models/detector.pkl')
            self.model = data['model']
            self.scaler = data['scaler']
            self.is_trained = True
            print("✅ Model loaded from models/detector.pkl")
        except Exception as e:
            print(f"⚠️ Could not load model: {e}")


# Quick test/training script
if __name__ == '__main__':
    print("\n" + "="*50)
    print("GPS SPOOFING ML MODEL - TRAINING")
    print("="*50 + "\n")
    
    detector = MLDetector()
    
    if not detector.is_trained:
        accuracy = detector.quick_train()
    else:
        print("✅ Model already trained!")
    
    # Test predictions
    print("\n📊 Testing predictions...\n")
    
    # Test 1: Normal flight
    normal_telemetry = {
        'signal_strength': -70,
        'snr': 25,
        'position': {'lat': 27.5916, 'lon': 68.6184, 'altitude': 100},
        'speed': 15,
        'heading': 90
    }
    features = detector.extract_features(normal_telemetry)
    prob, status = detector.predict(features)
    print(f"Normal flight: {status} (confidence: {prob:.2%})")
    
    # Test 2: Spoofed flight
    spoofed_telemetry = {
        'signal_strength': -95,
        'snr': 10,
        'position': {'lat': 27.5916, 'lon': 68.6184, 'altitude': 100},
        'speed': 80,
        'heading': 90
    }
    features = detector.extract_features(spoofed_telemetry)
    prob, status = detector.predict(features)
    print(f"Spoofed flight: {status} (confidence: {prob:.2%})")
    
    print("\n✅ ML Model is ready to use!\n")
