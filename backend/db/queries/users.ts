import { query } from '../connection';
import { generateOTP, createOTPExpiry } from '@/utils/otp';

export interface UserRow {
  id: string;
  phone: string;
  name: string | null;
  language: string;
  otp_code: string | null;
  otp_expires_at: Date | null;
  verified: boolean;
  created_at: Date;
  updated_at: Date;
}

export async function getUserByPhone(phone: string): Promise<UserRow | null> {
  const result = await query(
    'SELECT * FROM users WHERE phone = $1',
    [phone]
  );
  return result.rows[0] || null;
}

export async function getUserById(id: string): Promise<UserRow | null> {
  const result = await query(
    'SELECT * FROM users WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

export async function createUser(phone: string, name?: string): Promise<UserRow> {
  const otpCode = generateOTP();
  const otpExpiresAt = createOTPExpiry();
  
  const result = await query(
    `INSERT INTO users (phone, name, otp_code, otp_expires_at)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [phone, name || null, otpCode, otpExpiresAt]
  );
  
  return result.rows[0];
}

export async function updateUserOTP(phone: string): Promise<UserRow> {
  const otpCode = generateOTP();
  const otpExpiresAt = createOTPExpiry();
  
  const result = await query(
    `UPDATE users 
     SET otp_code = $1, otp_expires_at = $2, updated_at = CURRENT_TIMESTAMP
     WHERE phone = $3
     RETURNING *`,
    [otpCode, otpExpiresAt, phone]
  );
  
  return result.rows[0];
}

export async function verifyUser(phone: string, otpCode: string): Promise<UserRow | null> {
  const result = await query(
    `UPDATE users 
     SET verified = true, otp_code = null, otp_expires_at = null, updated_at = CURRENT_TIMESTAMP
     WHERE phone = $1 AND otp_code = $2 AND otp_expires_at > CURRENT_TIMESTAMP
     RETURNING *`,
    [phone, otpCode]
  );
  
  return result.rows[0] || null;
}

export async function updateUser(id: string, updates: { name?: string; language?: string; phone?: string }): Promise<UserRow> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;
  
  if (updates.name !== undefined) {
    fields.push(`name = $${paramCount++}`);
    values.push(updates.name);
  }
  
  if (updates.language !== undefined) {
    fields.push(`language = $${paramCount++}`);
    values.push(updates.language);
  }
  
  if (updates.phone !== undefined) {
    fields.push(`phone = $${paramCount++}`);
    values.push(updates.phone);
  }
  
  if (fields.length === 0) {
    return (await getUserById(id))!;
  }
  
  values.push(id);
  const result = await query(
    `UPDATE users 
     SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
     WHERE id = $${paramCount}
     RETURNING *`,
    values
  );
  
  return result.rows[0];
}
