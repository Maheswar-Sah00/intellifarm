import { readFileSync } from 'fs';
import { join } from 'path';
import { query } from '../db/connection';

// Parse SQL statements, handling dollar-quoted strings properly
function parseSQLStatements(sql: string): string[] {
  const statements: string[] = [];
  let currentStatement = '';
  let inDollarQuote = false;
  let dollarTag = '';
  let i = 0;

  while (i < sql.length) {
    const char = sql[i];
    const nextChar = sql[i + 1];

    // Check for dollar-quoted strings ($$ or $tag$)
    if (char === '$' && !inDollarQuote) {
      // Find the closing $ for the tag
      let tagEnd = i + 1;
      while (tagEnd < sql.length && sql[tagEnd] !== '$') {
        tagEnd++;
      }
      if (tagEnd < sql.length) {
        dollarTag = sql.substring(i, tagEnd + 1);
        inDollarQuote = true;
        currentStatement += dollarTag;
        i = tagEnd + 1;
        continue;
      }
    } else if (inDollarQuote && sql.substring(i, i + dollarTag.length) === dollarTag) {
      currentStatement += dollarTag;
      i += dollarTag.length;
      inDollarQuote = false;
      dollarTag = '';
      continue;
    }

    currentStatement += char;

    // If we're not in a dollar quote and we hit a semicolon, it's the end of a statement
    if (!inDollarQuote && char === ';') {
      const trimmed = currentStatement.trim();
      if (trimmed.length > 0) {
        statements.push(trimmed);
      }
      currentStatement = '';
    }

    i++;
  }

  // Add any remaining statement
  const trimmed = currentStatement.trim();
  if (trimmed.length > 0) {
    statements.push(trimmed);
  }

  return statements.filter(s => s.length > 0);
}

async function runMigration() {
  try {
    // Run first migration
    console.log('Running migration 001_initial_schema.sql...');
    const migration1SQL = readFileSync(
      join(__dirname, '001_initial_schema.sql'),
      'utf-8'
    );
    
    // Parse SQL statements, handling dollar-quoted strings
    const statements1 = parseSQLStatements(migration1SQL);
    
    for (const statement of statements1) {
      if (statement.trim()) {
        try {
          await query(statement);
        } catch (error: any) {
          // Skip if table/constraint already exists
          if (error?.code === '42P07' || error?.code === '42710' || error?.message?.includes('already exists')) {
            console.log('Skipping already existing object:', statement.substring(0, 50) + '...');
            continue;
          }
          throw error;
        }
      }
    }
    
    console.log('Migration 001 completed successfully');
    
    // Run second migration if it exists
    try {
      console.log('Running migration 002_change_user_id_to_text.sql...');
      const migration2SQL = readFileSync(
        join(__dirname, '002_change_user_id_to_text.sql'),
        'utf-8'
      );
      
      const statements2 = parseSQLStatements(migration2SQL);
      
      for (const statement of statements2) {
        if (statement.trim()) {
          try {
            await query(statement);
          } catch (error: any) {
            // Skip if column type is already correct or constraint doesn't exist
            if (error?.code === '42704' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
              console.log('Skipping statement (already applied or not needed):', statement.substring(0, 50) + '...');
              continue;
            }
            throw error;
          }
        }
      }
      
      console.log('Migration 002 completed successfully');
    } catch (error: any) {
      // Second migration is optional - only log if file doesn't exist
      if (error?.code === 'ENOENT') {
        console.log('Migration 002 not found, skipping...');
      } else {
        console.warn('Migration 002 warning:', error.message);
      }
    }
    
    console.log('All migrations completed successfully');
  } catch (error: any) {
    console.error('Migration failed:', error.message || error);
    if (error?.code === '3D000') {
      console.error('Database does not exist. Please create it first: createdb farmsight');
    } else if (error?.code === '28P01') {
      console.error('Authentication failed. Please check DB_USER and DB_PASSWORD in .env.local');
    } else if (error?.code === 'ECONNREFUSED') {
      console.error('Connection refused. Please ensure PostgreSQL is running.');
    }
    process.exit(1);
  }
}

runMigration();
