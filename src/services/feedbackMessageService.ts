import { supabase } from './supabaseClient';
import type { FeedbackMessage, FeedbackMessageSender } from '../types/nuhood';

const LOCAL_MESSAGES_KEY = 'nuhood_feedback_messages_v1';
type AppMessageSender = Exclude<FeedbackMessageSender, 'ai'>;

interface FeedbackMessageRow {
  id: string | number;
  feedback_id: string | number;
  sender: FeedbackMessageSender;
  content: string;
  created_at: string;
}

function mapMessage(row: FeedbackMessageRow): FeedbackMessage {
  return {
    id: String(row.id),
    feedback_id: String(row.feedback_id),
    sender: row.sender,
    content: row.content,
    created_at: row.created_at,
  };
}

function readLocalMessages(): FeedbackMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_MESSAGES_KEY);
    return raw ? (JSON.parse(raw) as FeedbackMessage[]) : [];
  } catch {
    return [];
  }
}

function writeLocalMessages(messages: FeedbackMessage[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(messages));
  } catch {
    // Local caching is optional; the Supabase write remains authoritative.
  }
}

export const feedbackMessageService = {
  async listForFeedbacks(feedbackIds: string[]): Promise<FeedbackMessage[]> {
    if (feedbackIds.length === 0) return [];

    if (!supabase) {
      const feedbackIdSet = new Set(feedbackIds);
      return readLocalMessages()
        .filter((message) => feedbackIdSet.has(message.feedback_id))
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
    }

    const { data, error } = await supabase
      .from('feedback_messages')
      .select('id,feedback_id,sender,content,created_at')
      .in('feedback_id', feedbackIds)
      .order('created_at', { ascending: true });

    if (error) throw new Error(`Failed to load report messages: ${error.message}`);
    const messages = (data ?? []).map((row: FeedbackMessageRow) => mapMessage(row));
    const otherMessages = readLocalMessages().filter(
      (message) => !feedbackIds.includes(message.feedback_id)
    );
    writeLocalMessages([...otherMessages, ...messages]);
    return messages;
  },

  async send(
    feedbackId: string,
    sender: AppMessageSender,
    content: string
  ): Promise<FeedbackMessage> {
    const trimmedContent = content.trim();
    if (!trimmedContent) throw new Error('Message content cannot be empty.');

    if (supabase) {
      const { data, error } = await supabase
        .from('feedback_messages')
        .insert({
          feedback_id: feedbackId,
          sender,
          content: trimmedContent,
        })
        .select('id,feedback_id,sender,content,created_at')
        .single();

      if (error) throw new Error(`Failed to send report message: ${error.message}`);
      if (!data) throw new Error('Supabase returned no saved message.');

      const message = mapMessage(data as FeedbackMessageRow);
      writeLocalMessages([
        ...readLocalMessages().filter((item) => item.id !== message.id),
        message,
      ]);
      return message;
    }

    const message: FeedbackMessage = {
      id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      feedback_id: feedbackId,
      sender,
      content: trimmedContent,
      created_at: new Date().toISOString(),
    };
    writeLocalMessages([...readLocalMessages(), message]);
    return message;
  },
};
