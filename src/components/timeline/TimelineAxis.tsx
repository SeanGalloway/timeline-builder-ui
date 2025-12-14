import { useMemo } from "react";
import { formatYear } from "@/utils/dateUtils";
import { ZoomLevel } from "@/types/timeline";

interface TimelineAxisProps {
  timelineRange: { start: number; end: number };
  zoomLevel: ZoomLevel;
  pixelsPerYear: number;
}

function getMarkerInterval(zoomLevel: ZoomLevel): number {
  switch (zoomLevel) {
    case 50:
      return 10;
    case 100:
      return 20;
    case 500:
      return 100;
    case 1000:
      return 200;
    case 3000:
      return 500;
    default:
      return 100;
  }
}

export function TimelineAxis({
  timelineRange,
  zoomLevel,
  pixelsPerYear,
}: TimelineAxisProps) {
  const markers = useMemo(() => {
    const interval = getMarkerInterval(zoomLevel);
    const result: { year: number; position: number; isMajor: boolean }[] = [];

    // Start from a round number
    const startYear = Math.ceil(timelineRange.start / interval) * interval;

    for (let year = startYear; year <= timelineRange.end; year += interval) {
      const position = (year - timelineRange.start) * pixelsPerYear;
      // Major markers at larger intervals
      const isMajor = year % (interval * 5) === 0 || interval >= 200;
      result.push({ year, position, isMajor });
    }

    return result;
  }, [timelineRange, zoomLevel, pixelsPerYear]);

  const totalWidth = (timelineRange.end - timelineRange.start) * pixelsPerYear;

  return (
    <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-16">
      {/* Main axis line */}
      <div
        className="absolute top-1/2 -translate-y-1/2 h-1 bg-timeline-axis rounded-full"
        style={{ width: totalWidth }}
      />

      {/* Markers */}
      {markers.map(({ year, position, isMajor }) => (
        <div
          key={year}
          className="absolute top-1/2 -translate-x-1/2 flex flex-col items-center"
          style={{ left: position }}
        >
          {/* Marker tick */}
          <div
            className={`bg-timeline-marker ${
              isMajor ? "w-0.5 h-4 -mt-2" : "w-0.5 h-2 -mt-1"
            }`}
          />

          {/* Year label */}
          {isMajor && (
            <span className="mt-3 text-xs font-medium text-muted-foreground whitespace-nowrap">
              {formatYear(year)}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
