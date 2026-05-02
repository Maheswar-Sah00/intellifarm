/**
 * OTP Utility Functions
 * Note: These are kept for backward compatibility but not actively used
 * since we're using Clerk for authentication
 */

export function generateOTP(): string {
  // Generate a 6-digit OTP
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function createOTPExpiry(): Date {
  // OTP expires in 10 minutes
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + 10);
  return expiry;
}
