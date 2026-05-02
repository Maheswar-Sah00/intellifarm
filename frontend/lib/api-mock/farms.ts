import { mockFarms } from '@/lib/mock-data/farms';
import { useStore } from '@/lib/store';
import type { Farm } from '@/types';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// In-memory storage for newly created farms (in a real app, this would be a database)
let createdFarms: Farm[] = [];

export async function getFarms(): Promise<Farm[]> {
  await delay(500);
  // Get farms from store (which includes newly created ones)
  const storeFarms = useStore.getState().farms;
  // Combine mock farms, created farms, and store farms, deduplicating by ID
  const allFarms = [...mockFarms];
  [...createdFarms, ...storeFarms].forEach((farm) => {
    if (!allFarms.find((f) => f.id === farm.id)) {
      allFarms.push(farm);
    }
  });
  return allFarms;
}

export async function getFarm(id: string): Promise<Farm | null> {
  await delay(300);
  // Check store first (most up-to-date), then created farms, then mock farms
  const storeFarm = useStore.getState().getFarm(id);
  if (storeFarm) return storeFarm;
  
  const createdFarm = createdFarms.find((f) => f.id === id);
  if (createdFarm) return createdFarm;
  
  const mockFarm = mockFarms.find((f) => f.id === id);
  return mockFarm || null;
}

export async function createFarm(farm: Omit<Farm, 'id' | 'lastUpdated'>): Promise<Farm> {
  await delay(800);
  const newFarm: Farm = {
    ...farm,
    id: Date.now().toString(),
    lastUpdated: new Date().toISOString(),
  };
  // Add to created farms array so it can be retrieved later
  createdFarms.push(newFarm);
  return newFarm;
}

export async function updateFarm(id: string, updates: Partial<Farm>): Promise<Farm> {
  await delay(500);
  // Check store first, then created farms, then mock farms
  let farm = useStore.getState().getFarm(id) || 
             createdFarms.find((f) => f.id === id) ||
             mockFarms.find((f) => f.id === id);
  
  if (!farm) throw new Error('Farm not found');
  
  const updatedFarm = { ...farm, ...updates, lastUpdated: new Date().toISOString() };
  
  // Update in store if it exists there
  const storeFarm = useStore.getState().getFarm(id);
  if (storeFarm) {
    useStore.getState().updateFarm(id, updates);
  }
  
  // Update in createdFarms if it exists there
  const createdIndex = createdFarms.findIndex((f) => f.id === id);
  if (createdIndex !== -1) {
    createdFarms[createdIndex] = updatedFarm;
  }
  
  return updatedFarm;
}

