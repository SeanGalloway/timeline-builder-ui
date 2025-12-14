import { useState, useEffect } from "react";
import { ZoomLevel, ZOOM_LEVELS } from "@/types/timeline";
import { formatYear } from "@/utils/dateUtils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Plus, ChevronLeft, ChevronRight, Search } from "lucide-react";

interface ControlsBarProps {
  zoomLevel: ZoomLevel;
  visibleRange: { start: number; end: number };
  onZoomChange: (zoom: ZoomLevel) => void;
  onJumpToYear: (year: number) => void;
  onNavigate: (direction: "prev" | "next") => void;
  onAddEvent: () => void;
}

export function ControlsBar({
  zoomLevel,
  visibleRange,
  onZoomChange,
  onJumpToYear,
  onNavigate,
  onAddEvent,
}: ControlsBarProps) {
  const [jumpYear, setJumpYear] = useState("");
  const [startYearInput, setStartYearInput] = useState(String(visibleRange.start));
  const [isEditingStartYear, setIsEditingStartYear] = useState(false);

  // Update start year input when scrolling (if not actively editing)
  useEffect(() => {
    if (!isEditingStartYear) {
      setStartYearInput(String(visibleRange.start));
    }
  }, [visibleRange.start, isEditingStartYear]);

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const year = parseInt(jumpYear);
    if (!isNaN(year) && year >= -10000 && year <= 10000) {
      onJumpToYear(year);
      setJumpYear("");
    }
  };

  const handleStartYearSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsEditingStartYear(false);
    const year = parseInt(startYearInput);
    if (!isNaN(year) && year >= -10000 && year <= 10000) {
      onJumpToYear(year + zoomLevel / 2);
    }
  };

  const zoomIndex = ZOOM_LEVELS.indexOf(zoomLevel);

  const handleSliderChange = (value: number[]) => {
    const index = Math.round(value[0]);
    if (index >= 0 && index < ZOOM_LEVELS.length) {
      onZoomChange(ZOOM_LEVELS[index]);
    }
  };

  return (
    <div className="bg-card border-b border-border p-4 shadow-soft">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-4">
        {/* Add Event Button */}
        <Button onClick={onAddEvent} className="gap-2">
          <Plus className="w-4 h-4" />
          Add Event
        </Button>

        {/* Divider */}
        <div className="hidden sm:block w-px h-8 bg-border" />

        {/* Navigation Buttons */}
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" onClick={() => onNavigate("prev")}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => onNavigate("next")}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Start Year Input */}
        <form onSubmit={handleStartYearSubmit} className="flex items-center gap-2">
          <label className="text-sm font-medium text-muted-foreground whitespace-nowrap">
            Start:
          </label>
          <Input
            value={startYearInput}
            onChange={(e) => setStartYearInput(e.target.value)}
            onFocus={() => setIsEditingStartYear(true)}
            onBlur={() => {
              setIsEditingStartYear(false);
              setStartYearInput(String(visibleRange.start));
            }}
            className="w-24 h-9"
            type="number"
          />
        </form>

        {/* Visible Range Display */}
        <div className="hidden lg:flex items-center px-3 py-1.5 bg-muted rounded-md">
          <span className="text-sm font-medium text-muted-foreground">
            {formatYear(visibleRange.start)} — {formatYear(visibleRange.end)}
          </span>
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px h-8 bg-border" />

        {/* Jump to Year */}
        <form onSubmit={handleJumpSubmit} className="flex items-center gap-2">
          <label className="text-sm font-medium text-muted-foreground whitespace-nowrap">
            Jump to:
          </label>
          <Input
            value={jumpYear}
            onChange={(e) => setJumpYear(e.target.value)}
            placeholder="e.g., 1500"
            className="w-24 h-9"
            type="number"
          />
          <Button type="submit" variant="secondary" size="sm" className="gap-1">
            <Search className="w-3 h-3" />
            Go
          </Button>
        </form>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Zoom Control */}
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">
            Zoom:
          </span>
          <div className="w-32">
            <Slider
              value={[zoomIndex]}
              min={0}
              max={ZOOM_LEVELS.length - 1}
              step={1}
              onValueChange={handleSliderChange}
            />
          </div>
          <span className="text-sm font-semibold text-foreground w-20 text-right">
            {zoomLevel} years
          </span>
        </div>
      </div>
    </div>
  );
}
