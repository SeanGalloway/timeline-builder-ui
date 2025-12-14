export interface EventDate {
  year: number; // negative for BC
  month?: number; // 1-12
  day?: number; // 1-31
}

export interface TimelineEvent {
  id: string;
  text: string;
  startDate: EventDate;
  endDate?: EventDate;
  priority: 1 | 2 | 3 | 4 | 5;
  imageUrl?: string;
  tags: string[];
}

export type ZoomLevel = 50 | 100 | 500 | 1000 | 3000;

export const ZOOM_LEVELS: ZoomLevel[] = [50, 100, 500, 1000, 3000];
