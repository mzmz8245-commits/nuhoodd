import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { supabase } from './supabaseClient';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

export type NotificationPermissionResult = NotificationPermission | 'unsupported';
export type ExternalPushStatus = 'ready' | 'unsupported' | 'not-configured' | 'storage-unavailable';

export function isNativeCapacitorApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function isNativeLocalNotificationsAvailable(): boolean {
  return isNativeCapacitorApp() && Capacitor.isPluginAvailable('LocalNotifications');
}

function mapNativePermission(permission: string): NotificationPermission {
  if (permission === 'granted' || permission === 'denied') return permission;
  return 'default';
}

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionResult> {
  if (isNativeCapacitorApp()) {
    if (!isNativeLocalNotificationsAvailable()) return 'unsupported';
    const { display } = await LocalNotifications.checkPermissions();
    return mapNativePermission(display);
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

function decodeVapidKey(value: string): ArrayBuffer {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let index = 0; index < raw.length; index += 1) {
    bytes[index] = raw.charCodeAt(index);
  }
  return bytes.buffer;
}

export function requestNotificationPermission(): Promise<NotificationPermissionResult> {
  if (isNativeCapacitorApp()) {
    if (!isNativeLocalNotificationsAvailable()) return Promise.resolve('unsupported');
    return LocalNotifications.requestPermissions().then(({ display }) =>
      mapNativePermission(display)
    );
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return Promise.resolve('unsupported');
  }

  return Notification.requestPermission();
}

export async function registerNotificationServiceWorker(): Promise<void> {
  if (isNativeCapacitorApp()) return;
  if (!('serviceWorker' in navigator)) return;
  await navigator.serviceWorker.register('/sw.js');
}

export async function configureExternalPushSubscription(): Promise<ExternalPushStatus> {
  if (isNativeCapacitorApp()) return 'unsupported';
  if (typeof window.PushManager === 'undefined') return 'unsupported';
  if (!('serviceWorker' in navigator)) return 'unsupported';
  if (!VAPID_PUBLIC_KEY) return 'not-configured';
  if (!supabase) return 'storage-unavailable';

  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeVapidKey(VAPID_PUBLIC_KEY),
    }));

  const subscriptionJson = subscription.toJSON();
  const { data: existing, error: lookupError } = await supabase
    .from('push_subscriptions')
    .select('id')
    .eq('endpoint', subscription.endpoint)
    .maybeSingle();

  if (lookupError) {
    throw new Error(`Failed to check push subscription: ${lookupError.message}`);
  }

  if (existing) {
    const { error } = await supabase
      .from('push_subscriptions')
      .update({ subscription: subscriptionJson })
      .eq('id', existing.id);
    if (error) throw new Error(`Failed to update push subscription: ${error.message}`);
    return 'ready';
  }

  const { error } = await supabase
    .from('push_subscriptions')
    .insert({ endpoint: subscription.endpoint, subscription: subscriptionJson });
  if (error) throw new Error(`Failed to save push subscription: ${error.message}`);
  return 'ready';
}
