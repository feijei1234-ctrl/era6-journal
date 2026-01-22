export type Language = 'en' | 'zh';

export interface TimelineEvent {
  time: string;
  activity: string;
  category: 'Study' | 'Work' | 'Entertainment' | 'Rest' | 'Exercise' | 'Other';
}

export interface JournalEntry {
  id: string;
  date: string;
  transcript: string; // The raw conversation
  sleepDuration: number; // in hours
  moodScore: number; // 0-100
  timeline: TimelineEvent[];
  timeDistribution: {
    Study: number;
    Work: number;
    Entertainment: number;
    Rest: number;
    Exercise: number;
    Other: number;
  };
  moodSummary: {
    overall: string;
    morning?: string;
    afternoon?: string;
    evening?: string;
  };
  reflection: string;
  efficiencyScore: number; // 0-100
  improvementSuggestions: string[];
  learnedToday: string;
}

export enum AppState {
  HOME = 'HOME',
  LIVE_SESSION = 'LIVE_SESSION',
  EDIT_TRANSCRIPT = 'EDIT_TRANSCRIPT',
  DAILY_VIEW = 'DAILY_VIEW',
  WEEKLY_VIEW = 'WEEKLY_VIEW',
  HISTORY_LIST = 'HISTORY_LIST',
}

// Audio Types
export interface AudioBlob {
  data: string;
  mimeType: string;
}