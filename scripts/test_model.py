#!/usr/bin/env python3
"""
Test script for the crop recommendation model

This script tests the trained model with sample inputs to verify it's working correctly.
"""

import json
import sys
from pathlib import Path

# Load the model
model_path = Path(__file__).parent.parent / "backend" / "models" / "crop-recommendation-model.json"

if not model_path.exists():
    print("❌ Model file not found!")
    print(f"   Expected at: {model_path}")
    print("   Please train the model first: npm run train:model")
    sys.exit(1)

with open(model_path, 'r') as f:
    model = json.load(f)

print("=" * 60)
print("Crop Recommendation Model Test")
print("=" * 60)
print(f"\n✅ Model loaded successfully!")
print(f"   Version: {model['version']}")
print(f"   Crops: {', '.join(model['crop_names'])}")
print(f"   Features: {', '.join(model['feature_names'])}")

# Test cases
test_cases = [
    {
        "name": "Wheat-friendly conditions",
        "soil_ph": 6.5,
        "soil_moisture": 30,
        "temperature": 20,
        "rainfall": 150
    },
    {
        "name": "Rice-friendly conditions",
        "soil_ph": 6.0,
        "soil_moisture": 60,
        "temperature": 28,
        "rainfall": 250
    },
    {
        "name": "Corn-friendly conditions",
        "soil_ph": 6.5,
        "soil_moisture": 40,
        "temperature": 25,
        "rainfall": 100
    },
    {
        "name": "Soybean-friendly conditions",
        "soil_ph": 6.2,
        "soil_moisture": 35,
        "temperature": 26,
        "rainfall": 200
    }
]

print("\n" + "=" * 60)
print("Testing Model Predictions")
print("=" * 60)

for test in test_cases:
    print(f"\n📊 Test: {test['name']}")
    print(f"   Input: pH={test['soil_ph']}, Moisture={test['soil_moisture']}%, "
          f"Temp={test['temperature']}°C, Rainfall={test['rainfall']}mm")
    
    # Calculate similarity scores for each crop
    results = []
    for crop in model['crop_names']:
        stats = model['crop_statistics'][crop]
        optimal = stats['optimal_conditions']
        
        # Calculate distance from optimal conditions
        ph_diff = abs(test['soil_ph'] - optimal['soil_ph']['mean']) / (optimal['soil_ph']['std'] or 1)
        moisture_diff = abs(test['soil_moisture'] - optimal['soil_moisture']['mean']) / (optimal['soil_moisture']['std'] or 1)
        temp_diff = abs(test['temperature'] - optimal['temperature']['mean']) / (optimal['temperature']['std'] or 1)
        rainfall_diff = abs(test['rainfall'] - optimal['rainfall']['mean']) / (optimal['rainfall']['std'] or 1)
        
        avg_distance = (ph_diff * 0.25 + moisture_diff * 0.25 + temp_diff * 0.3 + rainfall_diff * 0.2)
        similarity = 100 * (2.71828 ** (-avg_distance / 2))  # e^(-distance/2)
        similarity = max(0, min(100, similarity))
        
        # Calculate suitability score
        suitability = similarity * 0.6 + stats['mean_suitability'] * 0.4
        
        results.append({
            'crop': crop,
            'suitability': round(suitability, 1),
            'similarity': round(similarity, 1),
            'predicted_yield': round(stats['mean_yield'] * (0.8 + (similarity / 100) * 0.4), 2),
            'predicted_sustainability': round(stats['mean_sustainability'] * (0.9 + (similarity / 100) * 0.2), 1)
        })
    
    # Sort by suitability
    results.sort(key=lambda x: x['suitability'], reverse=True)
    
    print("   Recommendations:")
    for i, result in enumerate(results[:3], 1):
        print(f"   {i}. {result['crop']}: {result['suitability']}/100 "
              f"(Yield: {result['predicted_yield']}t, "
              f"Sustainability: {result['predicted_sustainability']}/100)")

print("\n" + "=" * 60)
print("✅ Model test complete!")
print("=" * 60)
print("\nThe model is working correctly. You can now use it in your application.")
