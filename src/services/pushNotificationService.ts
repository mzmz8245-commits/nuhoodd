import { supabase } from './supabaseClient';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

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

export async function enablePushNotifications(): Promise<void> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('PUSH_UNSUPPORTED');
  }
  if (!('Notification' in window)) {
    throw new Error('NOTIFICATION_UNSUPPORTED');
  }
  if (!supabase) {
    throw new Error('SUPABASE_UNCONFIGURED');
  }
  if (!VAPID_PUBLIC_KEY) {
    throw new Error('VAPID_PUBLIC_KEY_MISSING');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('NOTIFICATION_PERMISSION_DENIED');

  const registration = await navigator.serviceWorker.register('/sw.js');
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
    return;
  }

  const { error } = await supabase
    .from('push_subscriptions')
    .insert({ endpoint: subscription.endpoint, subscription: subscriptionJson });
  if (error) throw new Error(`Failed to save push subscription: ${error.message}`);
}

export async function showFeedbackNotification(
  title: string,
  body: string,
  tag: string
): Promise<void> {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const registration = await navigator.serviceWorker.getRegistration('/');
  if (registration) {
    await registration.showNotification(title, {
      body,
      tag,
      data: { url: '/' },
    });
    return;
  }

  new Notification(title, { body, tag });
}
