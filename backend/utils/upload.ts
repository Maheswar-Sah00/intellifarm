import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './frontend/public/uploads';
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || '10485760'); // 10MB default

export async function saveUploadedFile(file: File): Promise<string> {
  // Ensure upload directory exists
  await mkdir(UPLOAD_DIR, { recursive: true });
  
  // Validate file size
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File size exceeds maximum of ${MAX_FILE_SIZE} bytes`);
  }
  
  // Validate file type
  if (!file.type.startsWith('image/')) {
    throw new Error('File must be an image');
  }
  
  // Generate unique filename
  const extension = file.name.split('.').pop() || 'jpg';
  const filename = `${randomUUID()}.${extension}`;
  const filepath = join(UPLOAD_DIR, filename);
  
  // Convert File to Buffer and save
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  
  await writeFile(filepath, buffer);
  
  // Return URL path (relative to public directory)
  return `/uploads/${filename}`;
}

export function getFileUrl(filename: string): string {
  return filename.startsWith('http') ? filename : `/uploads/${filename}`;
}
