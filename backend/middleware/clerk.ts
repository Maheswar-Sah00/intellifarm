import { auth } from '@clerk/nextjs/server';

export async function getClerkUserId(): Promise<string | null> {
  const { userId } = await auth();
  return userId;
}

export async function requireClerkAuth(): Promise<string> {
  const userId = await getClerkUserId();
  if (!userId) {
    throw new Error('Unauthorized');
  }
  return userId;
}
