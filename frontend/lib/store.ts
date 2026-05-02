import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Farm, Alert, Activity, ScheduledAction, FarmOnboardingData, MLResult } from '@/types';

interface AppState {
  // User - now managed by Clerk, keeping for backward compatibility
  // Note: Clerk user is accessed via useUser() hook from @clerk/nextjs
  
  // Farms
  farms: Farm[];
  setFarms: (farms: Farm[]) => void;
  addFarm: (farm: Farm) => void;
  updateFarm: (id: string, updates: Partial<Farm>) => void;
  getFarm: (id: string) => Farm | undefined;
  
  // Alerts
  alerts: Alert[];
  setAlerts: (alerts: Alert[]) => void;
  addAlert: (alert: Alert) => void;
  updateAlert: (id: string, updates: Partial<Alert>) => void;
  markAlertResolved: (id: string, note?: string) => void;
  
  // Activities
  activities: Activity[];
  addActivity: (activity: Activity) => void;
  getFarmActivities: (farmId: string) => Activity[];
  
  // Photos/ML Results
  mlResults: MLResult[];
  addMLResult: (result: MLResult) => void;
  getFarmMLResults: (farmId: string) => MLResult[];
  
  // Scheduled Actions
  scheduledActions: ScheduledAction[];
  addScheduledAction: (action: ScheduledAction) => void;
  updateScheduledAction: (id: string, updates: Partial<ScheduledAction>) => void;
  
  // UI State
  isOffline: boolean;
  setIsOffline: (offline: boolean) => void;
  language: string;
  setLanguage: (lang: string) => void;
  
  // Farm Context Data (for help/assistant)
  farmContexts: Record<string, FarmOnboardingData & { farmId: string }>;
  setFarmContext: (farmId: string, context: FarmOnboardingData) => void;
  getFarmContext: (farmId: string) => (FarmOnboardingData & { farmId: string }) | undefined;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // User - Clerk handles authentication now
      
      // Farms
      farms: [],
      setFarms: (farms) => {
        // Remove duplicates by ID before setting
        const uniqueFarms = farms.filter((farm, index, self) => 
          index === self.findIndex((f) => f.id === farm.id)
        );
        set({ farms: uniqueFarms });
      },
      addFarm: (farm) => set((state) => {
        // Check if farm already exists before adding
        const exists = state.farms.some((f) => f.id === farm.id);
        if (exists) {
          console.warn(`Farm with id ${farm.id} already exists, skipping duplicate add`);
          return state;
        }
        return { farms: [...state.farms, farm] };
      }),
      updateFarm: (id, updates) =>
        set((state) => ({
          farms: state.farms.map((f) => (f.id === id ? { ...f, ...updates } : f)),
        })),
      getFarm: (id) => get().farms.find((f) => f.id === id),
      
      // Alerts
      alerts: [],
      setAlerts: (alerts) => set({ alerts }),
      addAlert: (alert) => set((state) => ({ alerts: [alert, ...state.alerts] })),
      updateAlert: (id, updates) =>
        set((state) => ({
          alerts: state.alerts.map((a) => (a.id === id ? { ...a, ...updates } : a)),
        })),
      markAlertResolved: (id, note) =>
        set((state) => ({
          alerts: state.alerts.map((a) =>
            a.id === id
              ? { ...a, resolved: true, resolvedAt: new Date().toISOString(), resolvedNote: note }
              : a
          ),
        })),
      
      // Activities
      activities: [],
      addActivity: (activity) =>
        set((state) => ({ activities: [activity, ...state.activities] })),
      getFarmActivities: (farmId) =>
        get().activities.filter((a) => a.farmId === farmId),
      
      // Photos/ML Results
      mlResults: [],
      addMLResult: (result) =>
        set((state) => ({ mlResults: [result, ...state.mlResults] })),
      getFarmMLResults: (farmId) =>
        get().mlResults.filter((r) => r.farmId === farmId),
      
      // Scheduled Actions
      scheduledActions: [],
      addScheduledAction: (action) =>
        set((state) => ({ scheduledActions: [...state.scheduledActions, action] })),
      updateScheduledAction: (id, updates) =>
        set((state) => ({
          scheduledActions: state.scheduledActions.map((a) =>
            a.id === id ? { ...a, ...updates } : a
          ),
        })),
      
      // UI State
      isOffline: false,
      setIsOffline: (offline) => set({ isOffline: offline }),
      language: 'en',
      setLanguage: (lang) => set({ language: lang }),
      
      // Farm Context Data
      farmContexts: {},
      setFarmContext: (farmId, context) =>
        set((state) => ({
          farmContexts: {
            ...state.farmContexts,
            [farmId]: { ...context, farmId },
          },
        })),
      getFarmContext: (farmId) => get().farmContexts[farmId],
    }),
    {
      name: 'intellifarm-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        farms: state.farms,
        alerts: state.alerts,
        activities: state.activities,
        mlResults: state.mlResults,
        scheduledActions: state.scheduledActions,
        language: state.language,
        farmContexts: state.farmContexts,
      }),
    }
  )
);

