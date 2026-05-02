# IntelliFarm

*Early signals. Better decisions.*

A complete application for **FarmSight** that helps farmers monitor crop health, receive alerts, analyze weather data, and make AI-powered farming decisions.

---

# Table of Contents

* [Project Overview](#project-overview)
* [Features](#features)
* [Tech Stack](#tech-stack)
* [Project Structure](#project-structure)
* [Getting Started](#getting-started)
* [Backend Setup](#backend-setup)
* [Database Setup](#database-setup)
* [API Endpoints](#api-endpoints)
* [ML Models](#ml-models)
* [Real-Time Data Integration](#real-time-data-integration)
* [Alerts System](#alerts-system)
* [Development Guide](#development-guide)
* [Production Checklist](#production-checklist)

---

# Project Overview

**IntelliFarm** is a full-stack smart agriculture platform designed to provide:

* Real-time weather monitoring
* Satellite crop health tracking
* Machine learning crop recommendations
* Disease detection using AI
* Intelligent alert systems
* Irrigation and farm activity management
* Market price insights for crops

The platform integrates **weather APIs, satellite data, machine learning models, and real-time alerts** to support smarter agricultural decisions.

---

# Features

* **Landing Page**
  * Hero section
  * Product explanation
  * Interactive demo

* **Authentication**
  * Phone number signup
  * OTP verification

* **Farm Onboarding**
  * Map-based farm location selection
  * Farm metadata configuration

* **Farm Dashboard**
  * Health scores
  * NDVI satellite analytics
  * Alert notifications

* **AI Photo Analysis**
  * Upload crop images
  * ML disease detection

* **Activity Logging**
  * Irrigation
  * Fertilizer
  * Farm inspections

* **Scheduled Actions**
  * Automated reminders
  * Irrigation planning

* **Alerts Center**
  * Filter alerts
  * Bulk resolve alerts

* **Insights Dashboard**
  * Aggregated farm analytics
  * Trend visualizations

* **Resources Section**
  * Farming articles
  * Educational videos

* **Settings**
  * Language options
  * Accessibility options
  * Notification preferences

* **Progressive Web App (PWA)**
  * Offline support
  * Mobile install support

* **Internationalization**

$$
Languages = \{English, Hindi, Telugu\}
$$

---

# Tech Stack

## Frontend

* Next.js 14+ (App Router)
* TypeScript
* Tailwind CSS
* shadcn/ui
* Zustand (state management)
* React Leaflet (maps)
* Recharts (data visualization)
* next-pwa

## Backend

* Next.js API Routes
* PostgreSQL database
* Node.js runtime

## Machine Learning

* Python
* scikit-learn
* YOLO object detection

## External APIs

* OpenWeatherMap
* Google Earth Engine
* SoilGrids
* Tavily Web Search

---

# Project Structure

```
DatanyxHack/
│
├── backend/
│   ├── app/
│   │   └── api/
│   ├── db/
│   ├── services/
│   ├── middleware/
│   ├── migrations/
│   ├── models/
│   └── utils/
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── public/
│   ├── locales/
│   └── assets/
│
├── app/
│   ├── api -> ../backend/app/api
│   └── * -> ../frontend/app/*
│
├── scripts/
│   ├── train_crop_model.py
│   ├── train_disease_model.py
│   └── detect_disease.py
│
└── types/
```

### Important Notes

* The root `app/` directory contains **only symlinks**
* All development should occur inside:

```
backend/
frontend/
```

---

# Getting Started

## Prerequisites

* Node.js ≥ 18
* PostgreSQL ≥ 12
* Python ≥ 3.8
* npm or yarn

---

# Installation

## Install Dependencies

```bash
npm install
```

## Setup Environment Variables

```bash
cp .env.local.example .env.local
```

Example configuration:

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=farmsight
DB_USER=postgres
DB_PASSWORD=your_password
DB_SSL=false

# Authentication
JWT_SECRET=your_jwt_secret

# APIs
OPENWEATHERMAP_API_KEY=your_key
GOOGLE_EARTH_ENGINE_SERVICE_ACCOUNT_KEY=path/to/key.json
GOOGLE_CLOUD_PROJECT_ID=project_id
TAVILY_API_KEY=your_key

# File Upload
UPLOAD_DIR=public/uploads
```

---

# Run Development Server

```bash
npm run dev
```

Open:

```
http://localhost:3000
```

---

# Backend Setup

## Create PostgreSQL Database

```bash
createdb farmsight
```

## Run Migrations

```bash
npm run migrate
```

Or manually:

```bash
psql -d farmsight -f backend/migrations/001_initial_schema.sql
```

---

# Database Schema

The system contains **9 main tables**

* users
* farms
* alerts
* activities
* scheduled_actions
* ml_results
* weather_data
* satellite_data
* irrigation_data

---

# API Endpoints

## Authentication

```
POST /api/auth/signup
POST /api/auth/verify
GET  /api/auth/me
```

## Farms

```
GET    /api/farms
POST   /api/farms
GET    /api/farms/[id]
PATCH  /api/farms/[id]
DELETE /api/farms/[id]
```

## Alerts

```
GET  /api/alerts
GET  /api/alerts/[id]
PATCH /api/alerts/[id]
POST /api/alerts/bulk
GET /api/alerts/generate
```

## Photos

```
POST /api/photos/upload
GET  /api/photos/[id]
```

## Weather

```
GET /api/weather
GET /api/weather/current
GET /api/weather/forecast
```

## Satellite

```
GET /api/satellite
GET /api/satellite/trend
```

## Activities

```
GET /api/activities
POST /api/activities
PATCH /api/activities/[id]
DELETE /api/activities/[id]
```

## Irrigation

```
GET /api/irrigation
GET /api/irrigation?stats=true
```

---

# ML Models

## Crop Recommendation Model

The system predicts crop suitability using a **Random Forest algorithm**.

Feature vector:

$$
X = [soil\_nitrogen, soil\_phosphorus, soil\_potassium, rainfall, temperature]
$$

Output:

$$
CropSuitabilityScore \in [0,100]
$$

Training command:

```bash
npm run train:model
```

or

```bash
python scripts/train_crop_model.py
```

---

## Disease Detection Model

YOLO-based detection model for crop disease identification.

Training:

```bash
./venv/bin/python scripts/train_disease_model.py --epochs 50 --model-size s
```

Testing:

```bash
./venv/bin/python scripts/detect_disease.py image.jpg
```

Dataset:

```
PlantDiseases100x100
```

* 30 disease classes  
* 2330 training images  

---

# Real-Time Data Integration

## Weather APIs

### OpenWeatherMap

Free tier:

```
1000 calls/day
```

Setup:

```
OPENWEATHERMAP_API_KEY=your_key
```

---

## Satellite Data

### Google Earth Engine

Provides:

* Sentinel-2 imagery
* Landsat imagery
* NDVI vegetation analysis

NDVI calculation:

$$
NDVI = \frac{NIR - RED}{NIR + RED}
$$

---

# Alerts System

The alert system continuously monitors environmental data.

## Alert Types

* Weather
* Water Stress
* Pest Risk
* Disease Risk
* Nutrient Deficiency

## Severity Levels

* info
* warn
* critical

---

# Development Guide

Run project from root directory:

```bash
npm run dev
```

Development workflow:

1. Start dev server
2. Edit frontend or backend code
3. Next.js automatically reloads

---

# Testing

## Signup Flow

```bash
curl -X POST http://localhost:3000/api/auth/signup
```

Verify OTP:

```bash
curl -X POST http://localhost:3000/api/auth/verify
```

---

# File Uploads

Uploaded images are stored in:

```
frontend/public/uploads/
```

---

# Production Checklist

* Change `JWT_SECRET`
* Disable OTP in API responses
* Integrate SMS gateway
* Configure cloud storage
* Enable HTTPS
* Add rate limiting
* Setup monitoring
* Configure CI/CD pipeline

---

# Notes

* Full-stack architecture
* PostgreSQL persistent storage
* ML inference supported
* Satellite NDVI analytics
* Progressive Web App enabled

---

# License

Add your license here.

---

# Contributing

Pull requests and issues are welcome.
