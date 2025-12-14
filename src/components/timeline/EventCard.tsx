import { useState, useEffect } from "react";
import { TimelineEvent } from "@/types/timeline";
import { formatDateRange } from "@/utils/dateUtils";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getDisplayableImageUrl, getImageUrlSync } from "@/utils/imageUtils";

interface EventCardProps {
  event: TimelineEvent;
  position: { offset: number; isAbove: boolean; row: number };
  pixelPosition: number;
  onEdit: (event: TimelineEvent) => void;
  onDelete: (id: string) => void;
}

const priorityStyles = {
  1: "bg-priority-1-bg border-priority-1-border text-priority-1",
  2: "bg-priority-2-bg border-priority-2-border text-priority-2",
  3: "bg-priority-3-bg border-priority-3-border text-priority-3",
  4: "bg-priority-4-bg border-priority-4-border text-priority-4",
  5: "bg-priority-5-bg border-priority-5-border text-priority-5",
};

const priorityAccentStyles = {
  1: "bg-priority-1",
  2: "bg-priority-2",
  3: "bg-priority-3",
  4: "bg-priority-4",
  5: "bg-priority-5",
};

export function EventCard({
  event,
  position,
  pixelPosition,
  onEdit,
  onDelete,
}: EventCardProps) {
  const [displayImageUrl, setDisplayImageUrl] = useState<string | null>(
    getImageUrlSync(event.imageUrl)
  );

  useEffect(() => {
    // If imageUrl is an S3 path, fetch presigned URL
    if (event.imageUrl && !displayImageUrl) {
      getDisplayableImageUrl(event.imageUrl).then((url) => {
        if (url) {
          setDisplayImageUrl(url);
        }
      });
    } else if (!event.imageUrl) {
      setDisplayImageUrl(null);
    } else if (event.imageUrl && displayImageUrl && !event.imageUrl.startsWith('http')) {
      // If the event imageUrl changed and it's still an S3 path, refresh
      getDisplayableImageUrl(event.imageUrl).then((url) => {
        if (url) {
          setDisplayImageUrl(url);
        }
      });
    }
  }, [event.imageUrl, displayImageUrl]);

  // Calculate positioning for 4 rows
  // Row 0: above, farthest from timeline
  // Row 1: above, closer to timeline
  // Row 2: below, closer to timeline
  // Row 3: below, farthest from timeline
  const getRowStyles = () => {
    const { row } = position;
    const rowHeight = 150; // Height per row including card and spacing
    
    if (row === 0) {
      // Top row, above timeline - connector extends all the way to timeline
      return {
        transform: "translateX(-50%) translateY(-100%)",
        top: `calc(50% - 24px - ${rowHeight}px)`,
        connectorClass: "connector-row-0",
        connectorHeight: `${rowHeight + 16}px`, // Extend to timeline center
      };
    } else if (row === 1) {
      // Second row, above timeline
      return {
        transform: "translateX(-50%) translateY(-100%)",
        top: `calc(50% - 24px)`,
        connectorClass: "top-full mt-1",
        connectorHeight: "16px",
      };
    } else if (row === 2) {
      // Third row, below timeline
      return {
        transform: "translateX(-50%)",
        top: `calc(50% + 40px)`,
        connectorClass: "bottom-full mb-1",
        connectorHeight: "24px",
      };
    } else {
      // Fourth row, below timeline - connector extends all the way to timeline
      return {
        transform: "translateX(-50%)",
        top: `calc(50% + 24px + ${rowHeight}px)`,
        connectorClass: "connector-row-3",
        connectorHeight: `${rowHeight + 24}px`, // Extend to timeline center
      };
    }
  };

  const rowStyles = getRowStyles();

  return (
    <div
      className="absolute flex flex-col items-center"
      style={{
        left: pixelPosition,
        transform: rowStyles.transform,
        top: rowStyles.top,
        zIndex: 10, // Ensure card container is above connectors
      }}
    >
      {/* Connector line */}
      <div
        className={cn(
          "absolute left-1/2 -translate-x-1/2 w-0.5 bg-timeline-connector/60",
          rowStyles.connectorClass
        )}
        style={{
          height: rowStyles.connectorHeight,
          zIndex: (rowStyles.connectorClass === 'connector-row-0' || rowStyles.connectorClass === 'connector-row-3') ? -1 : 0, // Long connectors at -1, short connectors at 0
        }}
      />

      {/* Card - fixed height for consistency */}
      <div
        onClick={() => onEdit(event)}
        className={cn(
          "relative w-48 p-3 rounded-lg border-2 cursor-pointer",
          "shadow-card hover:shadow-card-hover transition-all duration-200",
          "animate-fade-in",
          "flex flex-col",
          priorityStyles[event.priority]
        )}
        style={{ 
          minHeight: displayImageUrl ? '180px' : '120px', 
          maxHeight: displayImageUrl ? '180px' : '120px',
          zIndex: 1, // Card above connector
        }}
      >
        {/* Priority accent bar */}
        <div
          className={cn(
            "absolute top-0 left-3 right-3 h-1 -mt-0.5 rounded-full",
            priorityAccentStyles[event.priority]
          )}
        />

        {/* Delete button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(event.id);
          }}
          className="absolute top-1 right-1 p-1 rounded-full hover:bg-foreground/10 transition-colors"
          aria-label="Delete event"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {/* Image */}
        {displayImageUrl && (
          <div className="mb-2 -mx-1 -mt-1">
            <img
              src={displayImageUrl}
              alt={event.text}
              className="w-full h-20 object-cover rounded-md"
              onError={() => setDisplayImageUrl(null)}
            />
          </div>
        )}

        {/* Title - truncated to 2 lines */}
        <h3 
          className="font-semibold text-sm text-card-foreground leading-tight mb-1 pr-4 overflow-hidden"
          style={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            lineHeight: '1.25rem',
            maxHeight: '2.5rem',
          }}
        >
          {event.text}
        </h3>

        {/* Date */}
        <p className="text-xs text-muted-foreground font-medium flex-shrink-0">
          {formatDateRange(event.startDate, event.endDate)}
        </p>

        {/* Tags - only show if space allows */}
        {event.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-auto pt-1">
            {event.tags.slice(0, 3).map((tag, i) => (
              <span
                key={i}
                className="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-tag-bg text-tag-text"
              >
                {tag}
              </span>
            ))}
            {event.tags.length > 3 && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                +{event.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
