import { useSyncExternalStore } from 'react';

type State = 'not-requested' | 'declined' | 'preparing' | 'uploading' | 'stored' | 'failed';
type Kind = 'photo' | 'answer' | 'deletion';
const endpoint = import.meta.env.VITE_SMILE_ENDPOINT ?? '';
const invite = new URLSearchParams(location.hash.slice(1)).get('invite') ?? '';
export const invited = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)
  && /^[a-f0-9]{64}$/.test(invite);
if (invite) history.replaceState(history.state, '', location.pathname + location.search);

const listeners = new Set<() => void>();
let state: State = 'not-requested';
let pending: { id: string; blob: Blob } | undefined;
let receipt = '';
let sentAnswer = false;
let expiry: number | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function useDelivery() {
  return useSyncExternalStore(subscribe, () => state);
}
function update(value: State) {
  state = value;
  listeners.forEach(listener => listener());
}

function encode(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function deliver(kind: Kind, id: string, jpeg?: string) {
  if (!invited) return false;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ kind, id, invite, jpeg }),
      signal: controller.signal,
    });
    if (!response.ok) return false;
    const result = await response.json();
    return result.ok === true && result.kind === kind && result.id === id;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export function decline() {
  if (!pending && !receipt) update('declined');
}
export function dismissFailure() {
  if (state !== 'failed') return;
  clearTimeout(expiry);
  pending = undefined;
  update('not-requested');
}
export function approve(blob: Blob) {
  if (!invited || pending || receipt) return;
  pending = { id: crypto.randomUUID(), blob };
  void retry();
}
export async function retry() {
  if (!pending || state === 'preparing' || state === 'uploading') return;
  clearTimeout(expiry);
  update('preparing');
  const { id, blob } = pending;
  try {
    const jpeg = await encode(blob);
    update('uploading');
    if (await deliver('photo', id, jpeg)) {
      receipt = id;
      pending = undefined;
      update('stored');
      return;
    }
  } catch { /* Keep the approved blob in memory for a manual retry. */ }
  update('failed');
  expiry = window.setTimeout(dismissFailure, 15 * 60_000);
}
export function canSendAnswer() {
  return invited && !sentAnswer;
}
export function shareAnswer() {
  if (!canSendAnswer()) return;
  sentAnswer = true;
  void deliver('answer', crypto.randomUUID());
}
export function requestDeletion() {
  return receipt ? deliver('deletion', receipt) : Promise.resolve(false);
}
