import { supabase } from './supabaseClient';
import type { FeedbackCategory, FeedbackItem, FeedbackStatus } from '../types/nuhood';

const FEEDBACK_STORAGE_KEY = 'nuhood_feedback_queue_v1';

export interface CreateFeedbackPayload {
  title: string;
  details: string;
  category: FeedbackCategory;
}

/**
 * Repository interface designed for drop-in Supabase integration:
 * Replace the localStorage adapter methods below with `supabase.from('feedback_requests')...`
 */
export interface FeedbackRepository {
  list(): Promise<FeedbackItem[]>;
  submit(payload: CreateFeedbackPayload): Promise<FeedbackItem>;
  advanceStatus(id: string, nextStatus: FeedbackStatus): Promise<FeedbackItem | null>;
  remove(id: string): Promise<void>;
}


const STATUS_SEQUENCE: FeedbackStatus[] = ['Pending', 'AI Building', 'Testing', 'Deployed'];

export function getNextFeedbackStatus(current: FeedbackStatus): FeedbackStatus {
  const idx = STATUS_SEQUENCE.indexOf(current);
  if (idx === -1 || idx >= STATUS_SEQUENCE.length - 1) return current;
  return STATUS_SEQUENCE[idx + 1];
}

function readLocalQueue(): FeedbackItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as FeedbackItem[];
  } catch {
    return [];
  }
}

function writeLocalQueue(items: FeedbackItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export const feedbackService: FeedbackRepository = {
  async list(): Promise<FeedbackItem[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from('feedback')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        const mapped: FeedbackItem[] = data.map((row: any) => ({
          id: String(row.id),
          title: row.title || '',
          details: row.description || '',
          category: row.category || 'feature',
          status: (row.status || 'Pending') as FeedbackStatus,
          createdAt: row.created_at || new Date().toISOString(),
        }));
        writeLocalQueue(mapped);
        return mapped;
      }
    }
    return readLocalQueue();
  },

  async submit(payload: CreateFeedbackPayload): Promise<FeedbackItem> {
    if (supabase) {
      const { data, error } = await supabase
        .from('feedback')
        .insert({
          title: payload.title.trim(),
          description: payload.details.trim(),
          category: String(payload.category),
          status: 'Pending',
        })
        .select()
        .single();
      if (!error && data) {
        const entry: FeedbackItem = {
          id: String(data.id),
          title: data.title,
          details: data.description,
          category: data.category,
          status: (data.status || 'Pending') as FeedbackStatus,
          createdAt: data.created_at || new Date().toISOString(),
        };
        const existing = readLocalQueue().filter((i) => i.id !== entry.id);
        writeLocalQueue([entry, ...existing]);
        return entry;
      }
    }
    const existing = readLocalQueue();
    const entry: FeedbackItem = {
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: payload.title.trim(),
      details: payload.details.trim(),
      category: payload.category,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    writeLocalQueue([entry, ...existing]);
    return entry;
  },

  async advanceStatus(id: string, nextStatus: FeedbackStatus): Promise<FeedbackItem | null> {
    if (supabase) {
      await supabase.from('feedback').update({ status: nextStatus }).eq('id', id);
    }
    const existing = readLocalQueue();
    let updatedItem: FeedbackItem | null = null;
    const next = existing.map((item) => {
      if (item.id !== id) return item;
      updatedItem = { ...item, status: nextStatus };
      return updatedItem;
    });
    writeLocalQueue(next);
    return updatedItem;
  },

  async remove(id: string): Promise<void> {
    if (supabase) {
      await supabase.from('feedback').delete().eq('id', id);
    }
    const existing = readLocalQueue();
    writeLocalQueue(existing.filter((item) => item.id !== id));
  },
};