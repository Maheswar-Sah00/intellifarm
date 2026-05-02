-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
CREATE TYPE soil_type_enum AS ENUM ('Sandy', 'Loamy', 'Clay', 'Unknown');
CREATE TYPE alert_type_enum AS ENUM ('water_stress', 'pest', 'disease', 'nutrient', 'weather', 'other');
CREATE TYPE alert_severity_enum AS ENUM ('info', 'warn', 'critical');
CREATE TYPE activity_type_enum AS ENUM ('irrigation', 'fertilizer', 'pesticide', 'inspection', 'other');
CREATE TYPE scheduled_action_type_enum AS ENUM ('irrigation', 'inspection', 'fertilizer', 'pesticide');
CREATE TYPE scheduled_action_method_enum AS ENUM ('manual', 'drip', 'sprinkler');
CREATE TYPE scheduled_action_status_enum AS ENUM ('scheduled', 'completed', 'cancelled');
CREATE TYPE irrigation_method_enum AS ENUM ('Drip', 'Sprinkler', 'Flood', 'Rainfed');

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(255),
  language VARCHAR(10) DEFAULT 'en',
  otp_code VARCHAR(6),
  otp_expires_at TIMESTAMP,
  verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_verified ON users(verified);

-- Farms table
CREATE TABLE farms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  area DECIMAL(10, 2) NOT NULL,
  crop VARCHAR(100),
  planting_date DATE,
  soil_type soil_type_enum DEFAULT 'Unknown',
  location_lat DECIMAL(10, 8) NOT NULL,
  location_lng DECIMAL(11, 8) NOT NULL,
  location_polygon JSONB,
  health_score INTEGER DEFAULT 0 CHECK (health_score >= 0 AND health_score <= 100),
  region VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_farms_user_id ON farms(user_id);
CREATE INDEX idx_farms_location ON farms(location_lat, location_lng);
CREATE INDEX idx_farms_crop ON farms(crop);

-- Alerts table
CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  type alert_type_enum NOT NULL,
  severity alert_severity_enum NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  reasoning TEXT,
  data_sources TEXT[],
  recommended_actions TEXT[],
  confidence INTEGER DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 100),
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP,
  resolved_note TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_alerts_farm_id ON alerts(farm_id);
CREATE INDEX idx_alerts_resolved ON alerts(resolved);
CREATE INDEX idx_alerts_severity ON alerts(severity);
CREATE INDEX idx_alerts_created_at ON alerts(created_at);

-- Activities table
CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  type activity_type_enum NOT NULL,
  amount DECIMAL(10, 2),
  unit VARCHAR(50),
  notes TEXT,
  photo_url VARCHAR(500),
  activity_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_activities_farm_id ON activities(farm_id);
CREATE INDEX idx_activities_type ON activities(type);
CREATE INDEX idx_activities_date ON activities(activity_date);

-- Scheduled actions table
CREATE TABLE scheduled_actions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  type scheduled_action_type_enum NOT NULL,
  method scheduled_action_method_enum,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  reminder_enabled BOOLEAN DEFAULT false,
  sms_enabled BOOLEAN DEFAULT false,
  status scheduled_action_status_enum DEFAULT 'scheduled',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_scheduled_actions_farm_id ON scheduled_actions(farm_id);
CREATE INDEX idx_scheduled_actions_status ON scheduled_actions(status);
CREATE INDEX idx_scheduled_actions_date ON scheduled_actions(scheduled_date);

-- ML results table
CREATE TABLE ml_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  image_url VARCHAR(500) NOT NULL,
  label VARCHAR(255) NOT NULL,
  confidence INTEGER NOT NULL CHECK (confidence >= 0 AND confidence <= 100),
  bounding_boxes JSONB,
  suggested_actions TEXT[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_ml_results_farm_id ON ml_results(farm_id);
CREATE INDEX idx_ml_results_created_at ON ml_results(created_at);

-- Weather data table
CREATE TABLE weather_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farm_id UUID REFERENCES farms(id) ON DELETE SET NULL,
  location_lat DECIMAL(10, 8) NOT NULL,
  location_lng DECIMAL(11, 8) NOT NULL,
  date DATE NOT NULL,
  temperature DECIMAL(5, 2),
  rainfall DECIMAL(8, 2),
  humidity DECIMAL(5, 2),
  wind_speed DECIMAL(5, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(location_lat, location_lng, date)
);

CREATE INDEX idx_weather_data_farm_id ON weather_data(farm_id);
CREATE INDEX idx_weather_data_location ON weather_data(location_lat, location_lng, date);
CREATE INDEX idx_weather_data_date ON weather_data(date);

-- Satellite data table
CREATE TABLE satellite_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farm_id UUID REFERENCES farms(id) ON DELETE SET NULL,
  location_lat DECIMAL(10, 8) NOT NULL,
  location_lng DECIMAL(11, 8) NOT NULL,
  date DATE NOT NULL,
  ndvi DECIMAL(4, 3) CHECK (ndvi >= 0 AND ndvi <= 1),
  moisture INTEGER CHECK (moisture >= 0 AND moisture <= 100),
  greenness INTEGER CHECK (greenness >= 0 AND greenness <= 100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(location_lat, location_lng, date)
);

CREATE INDEX idx_satellite_data_farm_id ON satellite_data(farm_id);
CREATE INDEX idx_satellite_data_location ON satellite_data(location_lat, location_lng, date);
CREATE INDEX idx_satellite_data_date ON satellite_data(date);

-- Irrigation data table
CREATE TABLE irrigation_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farm_id UUID REFERENCES farms(id) ON DELETE SET NULL,
  irrigation_method irrigation_method_enum NOT NULL,
  sowing_date DATE NOT NULL,
  soil_moisture INTEGER CHECK (soil_moisture >= 0 AND soil_moisture <= 100),
  water_usage_per_day DECIMAL(10, 2),
  irrigation_efficiency INTEGER CHECK (irrigation_efficiency >= 0 AND irrigation_efficiency <= 100),
  drought_risk_score DECIMAL(5, 2) CHECK (drought_risk_score >= 0 AND drought_risk_score <= 100),
  soil_degradation_index INTEGER CHECK (soil_degradation_index >= 0 AND soil_degradation_index <= 100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_irrigation_data_farm_id ON irrigation_data(farm_id);
CREATE INDEX idx_irrigation_data_method ON irrigation_data(irrigation_method);
CREATE INDEX idx_irrigation_data_date ON irrigation_data(sowing_date);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_farms_updated_at BEFORE UPDATE ON farms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
