/**
 * Mission memory shared between page visits.
 *  - The running mission is kept in memory, so opening a project from a
 *    scanned planet and coming back resumes the same flight.
 *  - The "classified file" unlock is saved in localStorage, so it stays
 *    open on later visits in the same browser.
 */
import { useSyncExternalStore } from 'react';
import type { MissionState } from './world';

const KEY = 'cosmic-probe:unlocked';
const listeners = new Set<() => void>();

export const missionMemory: { state: MissionState | null; decryptPending: boolean } = {
  state: null,
  /** True right after the unlock, so the file plays its decryption animation once. */
  decryptPending: false,
};

let unlocked = (() => {
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
})();

export function unlockDebrief() {
  if (unlocked) return;
  unlocked = true;
  missionMemory.decryptPending = true;
  try {
    window.localStorage.setItem(KEY, '1');
  } catch {
    /* storage can be unavailable (private mode); the unlock still lasts this visit */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useUnlocked = () => useSyncExternalStore(subscribe, () => unlocked, () => false);
