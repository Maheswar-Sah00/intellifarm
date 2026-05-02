import { mockAlerts } from '@/lib/mock-data/alerts';
import type { Alert } from '@/types';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getAlerts(farmId?: string): Promise<Alert[]> {
  await delay(400);
  if (farmId) {
    return mockAlerts.filter((a) => a.farmId === farmId);
  }
  return [...mockAlerts];
}

export async function getAlert(id: string): Promise<Alert | null> {
  await delay(300);
  return mockAlerts.find((a) => a.id === id) || null;
}

export async function resolveAlert(id: string, note?: string): Promise<Alert> {
  await delay(500);
  const alert = mockAlerts.find((a) => a.id === id);
  if (!alert) throw new Error('Alert not found');
  return {
    ...alert,
    resolved: true,
    resolvedAt: new Date().toISOString(),
    resolvedNote: note,
  };
}

