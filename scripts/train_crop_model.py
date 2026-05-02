#!/usr/bin/env python3
"""
Train ML models for crop recommendation using farmer_advisor_dataset.csv

This script:
1. Loads and preprocesses the dataset
2. Trains models for crop suitability, yield prediction, and sustainability
3. Exports model parameters as JSON for use in TypeScript
"""

import pandas as pd
import numpy as np
import json
import os
from pathlib import Path
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score, accuracy_score

# Configuration
DATASET_PATH = Path(__file__).parent.parent / "farmer_advisor_dataset.csv"
CROP_RECOMMENDATION_PATH = Path(__file__).parent.parent / "Crop Recommendation using Soil Properties and Weather Prediction.csv"
OUTPUT_PATH = Path(__file__).parent.parent / "backend" / "models" / "crop-recommendation-model.json"
CROP_RECOMMENDATION_OUTPUT = Path(__file__).parent.parent / "backend" / "models" / "crop-recommendation-ml-model.json"

def load_and_preprocess_data():
    """Load and preprocess the dataset"""
    print(f"Loading dataset from {DATASET_PATH}...")
    df = pd.read_csv(DATASET_PATH)
    
    print(f"Dataset shape: {df.shape}")
    print(f"Crop types: {df['Crop_Type'].unique()}")
    
    # Check for missing values
    missing = df.isnull().sum()
    if missing.sum() > 0:
        print(f"Missing values:\n{missing[missing > 0]}")
        df = df.dropna()
    
    return df

def calculate_crop_suitability_scores(df):
    """
    Calculate suitability scores for each crop based on:
    - Yield performance (normalized 0-100)
    - Sustainability score (already 0-100)
    - Combined score
    """
    # Normalize yield per crop type (0-100 scale)
    crop_yield_stats = df.groupby('Crop_Type')['Crop_Yield_ton'].agg(['min', 'max'])
    
    def normalize_yield(row):
        crop = row['Crop_Type']
        yield_val = row['Crop_Yield_ton']
        min_yield = crop_yield_stats.loc[crop, 'min']
        max_yield = crop_yield_stats.loc[crop, 'max']
        if max_yield == min_yield:
            return 50.0
        return ((yield_val - min_yield) / (max_yield - min_yield)) * 100
    
    df['Yield_Score'] = df.apply(normalize_yield, axis=1)
    
    # Combined suitability score (weighted: 60% yield, 40% sustainability)
    df['Suitability_Score'] = (df['Yield_Score'] * 0.6) + (df['Sustainability_Score'] * 0.4)
    
    return df

def train_models(df):
    """Train ML models for crop recommendation"""
    
    # Feature columns
    feature_cols = ['Soil_pH', 'Soil_Moisture', 'Temperature_C', 'Rainfall_mm']
    X = df[feature_cols].values
    
    # Encode crop types
    le = LabelEncoder()
    y_crop = le.fit_transform(df['Crop_Type'])
    crop_names = le.classes_
    
    # Targets
    y_suitability = df['Suitability_Score'].values
    y_yield = df['Crop_Yield_ton'].values
    y_sustainability = df['Sustainability_Score'].values
    
    # Split data
    X_train, X_test, y_suitability_train, y_suitability_test = train_test_split(
        X, y_suitability, test_size=0.2, random_state=42
    )
    
    # Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    print("\nTraining models...")
    
    # 1. Crop Suitability Predictor (Random Forest Regressor)
    print("Training crop suitability predictor...")
    suitability_model = RandomForestRegressor(n_estimators=100, random_state=42, max_depth=15)
    suitability_model.fit(X_train_scaled, y_suitability_train)
    suitability_pred = suitability_model.predict(X_test_scaled)
    suitability_r2 = r2_score(y_suitability_test, suitability_pred)
    suitability_rmse = np.sqrt(mean_squared_error(y_suitability_test, suitability_pred))
    print(f"  R² Score: {suitability_r2:.4f}")
    print(f"  RMSE: {suitability_rmse:.4f}")
    
    # 2. Yield Predictor (per crop type)
    print("Training yield predictors per crop...")
    yield_models = {}
    for crop in crop_names:
        crop_mask = df['Crop_Type'] == crop
        if crop_mask.sum() < 10:  # Skip crops with too few samples
            continue
        
        crop_X = df[crop_mask][feature_cols].values
        crop_y = df[crop_mask]['Crop_Yield_ton'].values
        
        if len(crop_X) < 20:
            continue
            
        crop_X_train, crop_X_test, crop_y_train, crop_y_test = train_test_split(
            crop_X, crop_y, test_size=0.2, random_state=42
        )
        
        crop_scaler = StandardScaler()
        crop_X_train_scaled = crop_scaler.fit_transform(crop_X_train)
        crop_X_test_scaled = crop_scaler.transform(crop_X_test)
        
        yield_model = RandomForestRegressor(n_estimators=50, random_state=42, max_depth=10)
        yield_model.fit(crop_X_train_scaled, crop_y_train)
        yield_pred = yield_model.predict(crop_X_test_scaled)
        yield_r2 = r2_score(crop_y_test, yield_pred)
        
        yield_models[crop] = {
            'model': yield_model,
            'scaler': crop_scaler,
            'r2': float(yield_r2)
        }
        print(f"  {crop}: R² = {yield_r2:.4f} ({crop_mask.sum()} samples)")
    
    # 3. Sustainability Predictor (per crop type)
    print("Training sustainability predictors per crop...")
    sustainability_models = {}
    for crop in crop_names:
        crop_mask = df['Crop_Type'] == crop
        if crop_mask.sum() < 10:
            continue
        
        crop_X = df[crop_mask][feature_cols].values
        crop_y = df[crop_mask]['Sustainability_Score'].values
        
        if len(crop_X) < 20:
            continue
            
        crop_X_train, crop_X_test, crop_y_train, crop_y_test = train_test_split(
            crop_X, crop_y, test_size=0.2, random_state=42
        )
        
        crop_scaler = StandardScaler()
        crop_X_train_scaled = crop_scaler.fit_transform(crop_X_train)
        crop_X_test_scaled = crop_scaler.transform(crop_X_test)
        
        sustainability_model = RandomForestRegressor(n_estimators=50, random_state=42, max_depth=10)
        sustainability_model.fit(crop_X_train_scaled, crop_y_train)
        sustainability_pred = sustainability_model.predict(crop_X_test_scaled)
        sustainability_r2 = r2_score(crop_y_test, sustainability_pred)
        
        sustainability_models[crop] = {
            'model': sustainability_model,
            'scaler': crop_scaler,
            'r2': float(sustainability_r2)
        }
        print(f"  {crop}: R² = {sustainability_r2:.4f}")
    
    # 4. Calculate crop statistics for similarity-based recommendations
    print("Calculating crop performance statistics...")
    crop_stats = {}
    for crop in crop_names:
        crop_data = df[df['Crop_Type'] == crop]
        if len(crop_data) == 0:
            continue
        
        crop_stats[crop] = {
            'mean_yield': float(crop_data['Crop_Yield_ton'].mean()),
            'std_yield': float(crop_data['Crop_Yield_ton'].std()),
            'mean_sustainability': float(crop_data['Sustainability_Score'].mean()),
            'std_sustainability': float(crop_data['Sustainability_Score'].std()),
            'mean_suitability': float(crop_data['Suitability_Score'].mean()),
            'std_suitability': float(crop_data['Suitability_Score'].std()),
            'optimal_conditions': {
                'soil_ph': {
                    'mean': float(crop_data['Soil_pH'].mean()),
                    'std': float(crop_data['Soil_pH'].std())
                },
                'soil_moisture': {
                    'mean': float(crop_data['Soil_Moisture'].mean()),
                    'std': float(crop_data['Soil_Moisture'].std())
                },
                'temperature': {
                    'mean': float(crop_data['Temperature_C'].mean()),
                    'std': float(crop_data['Temperature_C'].std())
                },
                'rainfall': {
                    'mean': float(crop_data['Rainfall_mm'].mean()),
                    'std': float(crop_data['Rainfall_mm'].std())
                }
            },
            'sample_count': int(len(crop_data))
        }
    
    return {
        'suitability_model': suitability_model,
        'scaler': scaler,
        'yield_models': yield_models,
        'sustainability_models': sustainability_models,
        'crop_stats': crop_stats,
        'crop_names': crop_names.tolist(),
        'feature_cols': feature_cols,
        'suitability_r2': float(suitability_r2),
        'suitability_rmse': float(suitability_rmse)
    }

def extract_tree_rules(model, feature_names, max_depth=5):
    """Extract simplified decision rules from Random Forest"""
    # For now, we'll use a simpler approach: extract feature importances
    # and use the model's predict method via exported parameters
    importances = model.feature_importances_
    return {
        'feature_importances': importances.tolist(),
        'n_estimators': len(model.estimators_),
        'max_depth': model.max_depth
    }

def export_model_json(models_data):
    """Export model data as JSON for TypeScript consumption"""
    
    # Extract tree information (simplified)
    suitability_info = extract_tree_rules(
        models_data['suitability_model'],
        models_data['feature_cols']
    )
    
    # Export scaler parameters
    scaler_mean = models_data['scaler'].mean_.tolist()
    scaler_scale = models_data['scaler'].scale_.tolist()
    
    # For yield and sustainability models, we'll use a KNN-like approach
    # by storing the training data statistics and using similarity matching
    
    export_data = {
        'version': '1.0.0',
        'feature_names': models_data['feature_cols'],
        'crop_names': models_data['crop_names'],
        'scaler': {
            'mean': scaler_mean,
            'scale': scaler_scale
        },
        'suitability_model': {
            'feature_importances': suitability_info['feature_importances'],
            'n_estimators': suitability_info['n_estimators'],
            'max_depth': suitability_info['max_depth'],
            'r2_score': models_data['suitability_r2'],
            'rmse': models_data['suitability_rmse']
        },
        'crop_statistics': models_data['crop_stats'],
        'model_type': 'random_forest_similarity'
    }
    
    # Save to JSON
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_PATH, 'w') as f:
        json.dump(export_data, f, indent=2)
    
    print(f"\nModel exported to {OUTPUT_PATH}")
    print(f"Model size: {os.path.getsize(OUTPUT_PATH) / 1024:.2f} KB")
    
    return export_data

def train_crop_recommendation_model():
    """Train model using the Crop Recommendation CSV"""
    if not CROP_RECOMMENDATION_PATH.exists():
        print(f"Crop recommendation dataset not found at {CROP_RECOMMENDATION_PATH}")
        return None
    
    print("\n" + "=" * 60)
    print("Training Crop Recommendation Model (Soil & Weather)")
    print("=" * 60)
    
    print(f"Loading dataset from {CROP_RECOMMENDATION_PATH}...")
    df = pd.read_csv(CROP_RECOMMENDATION_PATH)
    
    print(f"Dataset shape: {df.shape}")
    print(f"Columns: {df.columns.tolist()}")
    
    # Check for missing values
    missing = df.isnull().sum()
    if missing.sum() > 0:
        print(f"Missing values:\n{missing[missing > 0]}")
        df = df.dropna()
    
    # Feature columns (soil and weather)
    feature_cols = ['Ph', 'K', 'P', 'N', 'Zn', 'S', 
                    'QV2M-W', 'QV2M-Sp', 'QV2M-Su', 'QV2M-Au',
                    'T2M_MAX-W', 'T2M_MAX-Sp', 'T2M_MAX-Su', 'T2M_MAX-Au',
                    'T2M_MIN-W', 'T2M_MIN-Sp', 'T2M_MIN-Su', 'T2M_MIN-Au',
                    'PRECTOTCORR-W', 'PRECTOTCORR-Sp', 'PRECTOTCORR-Su', 'PRECTOTCORR-Au',
                    'WD10M', 'GWETTOP', 'CLOUD_AMT', 'WS2M_RANGE', 'PS']
    
    # Check which columns exist
    available_features = [col for col in feature_cols if col in df.columns]
    print(f"Available features: {len(available_features)}/{len(feature_cols)}")
    
    if len(available_features) < 5:
        print("Not enough features available. Skipping crop recommendation model training.")
        return None
    
    X = df[available_features].values
    y = df['label'].values
    
    # Encode crop labels
    le = LabelEncoder()
    y_encoded = le.fit_transform(y)
    crop_names = le.classes_
    
    print(f"Crop types: {crop_names}")
    print(f"Total samples: {len(X)}")
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded
    )
    
    # Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # Train Random Forest Classifier
    print("\nTraining Random Forest Classifier...")
    classifier = RandomForestClassifier(
        n_estimators=200,
        max_depth=20,
        random_state=42,
        n_jobs=-1
    )
    classifier.fit(X_train_scaled, y_train)
    
    # Evaluate
    y_pred = classifier.predict(X_test_scaled)
    accuracy = accuracy_score(y_test, y_pred)
    
    print(f"  Accuracy: {accuracy:.4f}")
    print(f"  Feature importances (top 10):")
    importances = list(zip(available_features, classifier.feature_importances_))
    importances.sort(key=lambda x: x[1], reverse=True)
    for feat, imp in importances[:10]:
        print(f"    {feat}: {imp:.4f}")
    
    # Calculate crop statistics
    crop_stats = {}
    for crop in crop_names:
        crop_data = df[df['label'] == crop]
        if len(crop_data) == 0:
            continue
        
        crop_stats[crop] = {
            'sample_count': int(len(crop_data)),
            'avg_ph': float(crop_data['Ph'].mean()) if 'Ph' in crop_data.columns else None,
            'avg_k': float(crop_data['K'].mean()) if 'K' in crop_data.columns else None,
            'avg_p': float(crop_data['P'].mean()) if 'P' in crop_data.columns else None,
            'soil_colors': crop_data['Soilcolor'].value_counts().to_dict() if 'Soilcolor' in crop_data.columns else {},
        }
    
    # Export model data
    export_data = {
        'version': '2.0.0',
        'model_type': 'random_forest_classifier',
        'feature_names': available_features,
        'crop_names': crop_names.tolist(),
        'scaler': {
            'mean': scaler.mean_.tolist(),
            'scale': scaler.scale_.tolist()
        },
        'classifier': {
            'feature_importances': classifier.feature_importances_.tolist(),
            'n_estimators': classifier.n_estimators,
            'max_depth': classifier.max_depth,
            'accuracy': float(accuracy)
        },
        'crop_statistics': crop_stats
    }
    
    # Save to JSON
    CROP_RECOMMENDATION_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with open(CROP_RECOMMENDATION_OUTPUT, 'w') as f:
        json.dump(export_data, f, indent=2)
    
    print(f"\nModel exported to {CROP_RECOMMENDATION_OUTPUT}")
    print(f"Model size: {os.path.getsize(CROP_RECOMMENDATION_OUTPUT) / 1024:.2f} KB")
    
    return export_data

def main():
    """Main training pipeline"""
    print("=" * 60)
    print("Crop Recommendation Model Training")
    print("=" * 60)
    
    # Train farmer advisor model
    df = load_and_preprocess_data()
    df = calculate_crop_suitability_scores(df)
    models_data = train_models(df)
    export_data = export_model_json(models_data)
    
    print("\n" + "=" * 60)
    print("Farmer Advisor Model Training Complete!")
    print("=" * 60)
    print(f"\nModel performance:")
    print(f"  Suitability R²: {models_data['suitability_r2']:.4f}")
    print(f"  Suitability RMSE: {models_data['suitability_rmse']:.4f}")
    print(f"\nCrops supported: {', '.join(models_data['crop_names'])}")
    print(f"\nModel file: {OUTPUT_PATH}")
    
    # Train crop recommendation model (soil & weather)
    crop_rec_model = train_crop_recommendation_model()
    
    if crop_rec_model:
        print("\n" + "=" * 60)
        print("Crop Recommendation Model Training Complete!")
        print("=" * 60)
        print(f"\nModel performance:")
        print(f"  Accuracy: {crop_rec_model['classifier']['accuracy']:.4f}")
        print(f"\nCrops supported: {', '.join(crop_rec_model['crop_names'])}")
        print(f"\nModel file: {CROP_RECOMMENDATION_OUTPUT}")
    
    print("\n" + "=" * 60)
    print("All Training Complete!")
    print("=" * 60)

if __name__ == "__main__":
    main()
