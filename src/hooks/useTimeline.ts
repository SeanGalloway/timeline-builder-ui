import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { TimelineEvent, ZoomLevel, ZOOM_LEVELS } from "@/types/timeline";
import { dateToYear } from "@/utils/dateUtils";
import { apiService } from "@/services/api";

export function useTimeline() {
  const [userEvents, setUserEvents] = useState<TimelineEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>(500);
  const [scrollPosition, setScrollPosition] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(1200);

  // Load events from API on mount
  useEffect(() => {
    const loadEvents = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const events = await apiService.getEvents();
        setUserEvents(events);
      } catch (err) {
        console.error('Failed to load events:', err);
        setError(err instanceof Error ? err.message : 'Failed to load events');
        // Continue with empty array on error
        setUserEvents([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadEvents();
  }, []);

  // Use events from API
  const allEvents = useMemo(() => {
    return userEvents;
  }, [userEvents]);

  // Fixed timeline range from 1000 BC to 2025 AD
  const timelineRange = useMemo(() => {
    return { start: -1000, end: 2025 };
  }, []);

  // Calculate total timeline width in pixels
  const totalYears = timelineRange.end - timelineRange.start;
  const pixelsPerYear = containerWidth / zoomLevel;
  const totalWidth = totalYears * pixelsPerYear;

  // Update container width on resize and set initial scroll position
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.clientWidth);
      }
    };

    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  // Set initial scroll position to center on events
  useEffect(() => {
    if (containerWidth > 0 && allEvents.length > 0) {
      // Find the middle year of all events
      const years = allEvents.map(e => dateToYear(e.startDate));
      const avgYear = years.reduce((a, b) => a + b, 0) / years.length;
      const newPixelsPerYear = containerWidth / zoomLevel;
      const centerPixel = (avgYear - timelineRange.start) * newPixelsPerYear;
      setScrollPosition(Math.max(0, centerPixel - containerWidth / 2));
    }
  }, []);

  // Convert year to pixel position
  const yearToPixel = useCallback(
    (year: number) => {
      return (year - timelineRange.start) * pixelsPerYear;
    },
    [timelineRange.start, pixelsPerYear]
  );

  // Convert pixel position to year
  const pixelToYear = useCallback(
    (pixel: number) => {
      return pixel / pixelsPerYear + timelineRange.start;
    },
    [timelineRange.start, pixelsPerYear]
  );

  // Get visible year range
  const visibleRange = useMemo(() => {
    const startYear = pixelToYear(scrollPosition);
    const endYear = pixelToYear(scrollPosition + containerWidth);
    return { start: Math.floor(startYear), end: Math.ceil(endYear) };
  }, [scrollPosition, containerWidth, pixelToYear]);

  // Jump to specific year
  const jumpToYear = useCallback(
    (year: number) => {
      const targetPixel = yearToPixel(year) - containerWidth / 2;
      setScrollPosition(Math.max(0, Math.min(targetPixel, totalWidth - containerWidth)));
    },
    [yearToPixel, containerWidth, totalWidth]
  );

  // Navigate by viewport width
  const navigateByViewport = useCallback(
    (direction: "prev" | "next") => {
      const delta = direction === "next" ? containerWidth : -containerWidth;
      setScrollPosition((prev) =>
        Math.max(0, Math.min(prev + delta, totalWidth - containerWidth))
      );
    },
    [containerWidth, totalWidth]
  );

  // Change zoom level while maintaining center
  const changeZoomLevel = useCallback(
    (newZoom: ZoomLevel) => {
      const centerYear = pixelToYear(scrollPosition + containerWidth / 2);
      setZoomLevel(newZoom);
      
      // Recalculate scroll position for new zoom
      setTimeout(() => {
        const newPixelsPerYear = containerWidth / newZoom;
        const newTotalWidth = totalYears * newPixelsPerYear;
        const newCenterPixel = (centerYear - timelineRange.start) * newPixelsPerYear;
        const newScrollPos = newCenterPixel - containerWidth / 2;
        setScrollPosition(Math.max(0, Math.min(newScrollPos, newTotalWidth - containerWidth)));
      }, 0);
    },
    [pixelToYear, scrollPosition, containerWidth, totalYears, timelineRange.start]
  );

  // Event CRUD operations
  const addEvent = useCallback(
    async (event: Omit<TimelineEvent, "id">) => {
      try {
        const newEvent = await apiService.createEvent(event);
        setUserEvents((prev) => [...prev, newEvent]);
      } catch (err) {
        console.error('Failed to create event:', err);
        setError(err instanceof Error ? err.message : 'Failed to create event');
        throw err;
      }
    },
    []
  );

  const updateEvent = useCallback(
    async (id: string, updates: Partial<TimelineEvent>) => {
      try {
        const updatedEvent = await apiService.updateEvent(id, updates);
        setUserEvents((prev) =>
          prev.map((e) => (e.id === id ? updatedEvent : e))
        );
      } catch (err) {
        console.error('Failed to update event:', err);
        setError(err instanceof Error ? err.message : 'Failed to update event');
        throw err;
      }
    },
    []
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      try {
        await apiService.deleteEvent(id);
        setUserEvents((prev) => prev.filter((e) => e.id !== id));
      } catch (err) {
        console.error('Failed to delete event:', err);
        setError(err instanceof Error ? err.message : 'Failed to delete event');
        throw err;
      }
    },
    []
  );

  // Collision detection and event culling
  const visibleEvents = useMemo(() => {
    const maxEventsPerSlot = zoomLevel <= 100 ? 3 : 2;
    const slotSize = zoomLevel / 10; // Divide viewport into ~10 slots

    // Group events by time slot
    const slots = new Map<number, TimelineEvent[]>();
    
    allEvents.forEach((event) => {
      const year = dateToYear(event.startDate);
      const slot = Math.floor(year / slotSize);
      
      if (!slots.has(slot)) {
        slots.set(slot, []);
      }
      slots.get(slot)!.push(event);
    });

    // Sort each slot by priority and take top events
    const culledEvents: TimelineEvent[] = [];
    
    slots.forEach((slotEvents) => {
      const sorted = [...slotEvents].sort((a, b) => a.priority - b.priority);
      culledEvents.push(...sorted.slice(0, maxEventsPerSlot));
    });

    return culledEvents;
  }, [allEvents, zoomLevel]);

  // Calculate stagger positions for events
  const eventPositions = useMemo(() => {
    const positions = new Map<string, { offset: number; isAbove: boolean; row: number }>();
    
    // Sort events consistently by year first, then by priority
    // This ensures row assignment is always the same regardless of when events are added
    const sortedEvents = [...visibleEvents].sort((a, b) => {
      const yearA = dateToYear(a.startDate);
      const yearB = dateToYear(b.startDate);
      if (yearA !== yearB) {
        return yearA - yearB;
      }
      // If same year, sort by priority (lower number = higher priority)
      return a.priority - b.priority;
    });

    // Use a global counter to cycle through rows 0-3 in chronological order
    // This ensures all 4 rows are used evenly across all events
    let globalRowCounter = 0;
    let rowBuildOrder = [0,1,3,2]

    sortedEvents.forEach((event) => {
      const rowIndex = rowBuildOrder[globalRowCounter % 4];
      
      // Row 0 and 1 are above, row 2 and 3 are below
      const isAbove = rowIndex < 2;
      
      // Offset is kept for backward compatibility but not actively used in positioning
      const offset = rowIndex * 160 + 100;
      
      positions.set(event.id, {
        offset,
        isAbove,
        row: rowIndex,
      });
      
      // Increment global counter to cycle through rows 0-3
      globalRowCounter++;
    });

    return positions;
  }, [visibleEvents, zoomLevel]);

  return {
    events: visibleEvents,
    allEvents,
    eventPositions,
    zoomLevel,
    scrollPosition,
    containerWidth,
    totalWidth,
    timelineRange,
    visibleRange,
    containerRef,
    setScrollPosition,
    changeZoomLevel,
    jumpToYear,
    navigateByViewport,
    yearToPixel,
    pixelToYear,
    addEvent,
    updateEvent,
    deleteEvent,
    isLoading,
    error,
  };
}
