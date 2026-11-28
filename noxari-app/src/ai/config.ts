import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Ajustes do professor da análise e da voz.
 */
export interface AiConfig {
  /** Professor escolhido para a revisão lance a lance (ver COACHES em coach.ts). */
  coachId: string;
  /** Bots e professor falam em voz alta (voz do próprio celular). */
  voice: boolean;
}

export const DEFAULT_AI: AiConfig = {
  coachId: 'didatico',
  voice: true,
};

const KEY = 'ai-config-v1';
let current: AiConfig = DEFAULT_AI;
let loaded = false;
const listeners = new Set<(c: AiConfig) => void>();

export function getAiConfig() {
  return current;
}

export async function loadAiConfig() {
  if (loaded) return current;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) current = { ...DEFAULT_AI, ...JSON.parse(raw) };
  } catch {
    // sem armazenamento: fica no padrão
  }
  listeners.forEach((l) => l(current));
  return current;
}

export function setAiConfig(patch: Partial<AiConfig>) {
  current = { ...current, ...patch };
  listeners.forEach((l) => l(current));
  AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {});
}

export function useAiConfig(): [AiConfig, (patch: Partial<AiConfig>) => void] {
  const [cfg, setCfg] = useState(current);
  useEffect(() => {
    listeners.add(setCfg);
    loadAiConfig();
    return () => {
      listeners.delete(setCfg);
    };
  }, []);
  return [cfg, setAiConfig];
}
