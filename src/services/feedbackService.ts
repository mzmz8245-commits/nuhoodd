import { supabase } from './supabaseClient';
import type { FeedbackCategory, FeedbackItem, FeedbackStatus } from '../types/nuhood';

const FEEDBACK_STORAGE_KEY = 'nuhood_feedback_queue_v1';

export interface CreateFeedbackPayload {
  title: string;
  details: string;
  category: FeedbackCategory;
}

export interface FeedbackRepository {
  list(): Promise<FeedbackItem[]>;
  submit(payload: CreateFeedbackPayload): Promise<FeedbackItem>;
  // disabled fake client-side auto-deploy: Promise<FeedbackItem | null>;
  remove(id: string): Promise<void>;
}


const STATUS_SEQUENCE: FeedbackStatus[] = ['Pending', 'AI Building', 'Testing', 'Deployed'];
const FEEDBACK_CATEGORIES: FeedbackCategory[] = ['bug', 'feature', 'ui', 'performance'];

interface FeedbackRow {
  id: string | number;
  title: string | null;
  description: string | null;
  category: string | null;
  status: string | null;
  created_at: string | null;
}

function mapFeedbackRow(row: FeedbackRow): FeedbackItem {
  const status = STATUS_SEQUENCE.includes(row.status as FeedbackStatus)
    ? (row.status as FeedbackStatus)
    : 'Pending';

  return {
    id: String(row.id),
    title: row.title ?? '',
    details: row.description ?? '',
    category: FEEDBACK_CATEGORIES.includes(row.category as FeedbackCategory)
      ? (row.category as FeedbackCategory)
      : 'feature',
    status,
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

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
      if (error) throw new Error(`Failed to load reports: ${error.message}`);
      const mapped = (data ?? []).map((row: FeedbackRow) => mapFeedbackRow(row));
      writeLocalQueue(mapped);
      return mapped;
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
      if (error) throw new Error(`Failed to save report: ${error.message}`);
      if (!data) throw new Error('Failed to save report: Supabase returned no record.');
      const entry = mapFeedbackRow(data as FeedbackRow);
      const existing = readLocalQueue().filter((i) => i.id !== entry.id);
      writeLocalQueue([entry, ...existing]);
      return entry;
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

  async // disabled fake client-side auto-deploy: Promise<FeedbackItem | null> {
  },

  async advanceStatus(id: string, nextStatus: FeedbackStatus): Promise<FeedbackItem | null> {
    if (supabase)
      const { data, error } = await supabase
        .from('feedback')
        .update({ status: nextStatus })
        .eq('id', id)
        .select()
        .maybeSingle();
      if (error) throw new Error(`Failed to update report: ${error.message}`);
      if (!data) throw new Error('Failed to update report: no matching record was returned.');
      const updatedItem = mapFeedbackRow(data as FeedbackRow);
      const existing = readLocalQueue();
      writeLocalQueue(existing.map((item) => (item.id === id ? updatedItem : item)));
      return updatedItem;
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
      const { error } = await supabase.from('feedback').delete().eq('id', id);
      if (error) throw new Error(`Failed to delete report: ${error.message}`);
    }
    const existing = readLocalQueue();
    writeLocalQueue(existing.filter((item) => item.id !== id));
  },
};