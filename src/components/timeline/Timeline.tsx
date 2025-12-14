import { useRef, useEffect, useState } from "react";
import { useTimeline } from "@/hooks/useTimeline";
import { TimelineEvent } from "@/types/timeline";
import { dateToYear } from "@/utils/dateUtils";
import { EventCard } from "./EventCard";
import { TimelineAxis } from "./TimelineAxis";
import { ControlsBar } from "./ControlsBar";
import { EventModal } from "./EventModal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";

export function Timeline() {
  const {
    events,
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
    addEvent,
    updateEvent,
    deleteEvent,
    isLoading,
    error,
  } = useTimeline();

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [operationError, setOperationError] = useState<string | null>(null);

  // Sync scroll position
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = scrollPosition;
    }
  }, [scrollPosition]);

  // Handle scroll events
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollPosition(e.currentTarget.scrollLeft);
  };

  // Handle wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    // Only handle horizontal scroll
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      return;
    }
  };

  const handleAddEvent = () => {
    setEditingEvent(null);
    setOperationError(null);
    setIsModalOpen(true);
  };

  const handleEditEvent = (event: TimelineEvent) => {
    setEditingEvent(event);
    setOperationError(null);
    setIsModalOpen(true);
  };

  const handleDeleteEvent = (id: string) => {
    setDeleteConfirmId(id);
    setOperationError(null);
  };

  const confirmDelete = async () => {
    if (deleteConfirmId) {
      try {
        setIsDeleting(true);
        setOperationError(null);
        await deleteEvent(deleteConfirmId);
        setDeleteConfirmId(null);
      } catch (err) {
        setOperationError(err instanceof Error ? err.message : 'Failed to delete event');
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleSaveEvent = async (event: Omit<TimelineEvent, "id">) => {
    try {
      setOperationError(null);
      await addEvent(event);
      setIsModalOpen(false);
    } catch (err) {
      setOperationError(err instanceof Error ? err.message : 'Failed to save event');
      throw err; // Re-throw so modal can handle it
    }
  };

  const handleUpdateEvent = async (id: string, updates: Partial<TimelineEvent>) => {
    try {
      setOperationError(null);
      await updateEvent(id, updates);
      setIsModalOpen(false);
    } catch (err) {
      setOperationError(err instanceof Error ? err.message : 'Failed to update event');
      throw err; // Re-throw so modal can handle it
    }
  };

  const pixelsPerYear = containerWidth / zoomLevel;

  return (
    <div className="flex flex-col h-full" ref={containerRef}>
      <ControlsBar
        zoomLevel={zoomLevel}
        visibleRange={visibleRange}
        onZoomChange={changeZoomLevel}
        onJumpToYear={jumpToYear}
        onNavigate={navigateByViewport}
        onAddEvent={handleAddEvent}
      />

      {/* Error Alert */}
      {(error || operationError) && (
        <div className="px-6 py-2">
          <Alert variant="destructive">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error || operationError}</AlertDescription>
          </Alert>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Loading events...</p>
          </div>
        </div>
      )}

      {/* Timeline container */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-x-auto overflow-y-auto scrollbar-thin relative bg-gradient-to-b from-background via-muted/30 to-background"
        onScroll={handleScroll}
        onWheel={handleWheel}
        style={{ display: isLoading ? 'none' : 'flex' }}
      >
        <div
          className="relative"
          style={{ 
            width: Math.max(totalWidth, containerWidth),
            minHeight: '700px',
            paddingTop: '200px',
            paddingBottom: '200px',
          }}
        >
          {/* Timeline axis */}
          <TimelineAxis
            timelineRange={timelineRange}
            zoomLevel={zoomLevel}
            pixelsPerYear={pixelsPerYear}
          />

          {/* Event cards */}
          {events.map((event) => {
            const position = eventPositions.get(event.id);
            if (!position) return null;

            const pixelPosition = yearToPixel(dateToYear(event.startDate));

            return (
              <EventCard
                key={event.id}
                event={event}
                position={position}
                pixelPosition={pixelPosition}
                onEdit={handleEditEvent}
                onDelete={handleDeleteEvent}
              />
            );
          })}
        </div>
      </div>

      {/* Event Modal */}
      <EventModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setOperationError(null);
        }}
        onSave={handleSaveEvent}
        onUpdate={handleUpdateEvent}
        editingEvent={editingEvent}
        error={operationError}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Event?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The event will be permanently deleted.
            </AlertDialogDescription>
            {operationError && (
              <Alert variant="destructive" className="mt-2">
                <AlertDescription>{operationError}</AlertDescription>
              </Alert>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={isDeleting}>
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
