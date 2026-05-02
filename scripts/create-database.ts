import { Pool } from 'pg';

// Connect to default postgres database to create farmsight database
const adminPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: 'postgres', // Connect to default database
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

async function createDatabase() {
  const client = await adminPool.connect();
  try {
    // Check if database exists
    const result = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = 'farmsight'"
    );
    
    if (result.rows.length > 0) {
      console.log('Database "farmsight" already exists');
      return;
    }
    
    // Create database
    await client.query('CREATE DATABASE farmsight');
    console.log('Database "farmsight" created successfully');
  } catch (error: any) {
    if (error?.code === '3D000' || error?.message?.includes('already exists')) {
      console.log('Database "farmsight" already exists');
    } else {
      console.error('Error creating database:', error.message);
      throw error;
    }
  } finally {
    client.release();
    await adminPool.end();
  }
}

createDatabase().catch((error) => {
  console.error('Failed to create database:', error);
  process.exit(1);
});

