import { useState, useEffect, useRef } from "react";
import { TimelineEvent, EventDate } from "@/types/timeline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Upload, Sparkles, X as XIcon } from "lucide-react";
import { apiService } from "@/services/api";
import { getDisplayableImageUrl, getImageUrlSync } from "@/utils/imageUtils";

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: Omit<TimelineEvent, "id">) => Promise<void>;
  onUpdate: (id: string, event: Partial<TimelineEvent>) => Promise<void>;
  editingEvent?: TimelineEvent | null;
  error?: string | null;
}

export function EventModal({
  isOpen,
  onClose,
  onSave,
  onUpdate,
  editingEvent,
  error: externalError,
}: EventModalProps) {
  const [text, setText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [priority, setPriority] = useState<string>("3");
  const [startYear, setStartYear] = useState("");
  const [startMonth, setStartMonth] = useState("");
  const [startDay, setStartDay] = useState("");
  const [endYear, setEndYear] = useState("");
  const [endMonth, setEndMonth] = useState("");
  const [endDay, setEndDay] = useState("");
  const [tags, setTags] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingEvent) {
      setText(editingEvent.text);
      setImageUrl(editingEvent.imageUrl || "");
      
      // Load image preview - if it's an S3 path, fetch presigned URL
      if (editingEvent.imageUrl) {
        const syncUrl = getImageUrlSync(editingEvent.imageUrl);
        if (syncUrl) {
          setImagePreview(syncUrl);
        } else {
          // Fetch presigned URL for S3 path
          getDisplayableImageUrl(editingEvent.imageUrl).then((url) => {
            if (url) {
              setImagePreview(url);
            }
          });
        }
      } else {
        setImagePreview(null);
      }
      
      setPriority(String(editingEvent.priority));
      setStartYear(String(editingEvent.startDate.year));
      setStartMonth(editingEvent.startDate.month ? String(editingEvent.startDate.month) : "");
      setStartDay(editingEvent.startDate.day ? String(editingEvent.startDate.day) : "");
      if (editingEvent.endDate) {
        setEndYear(String(editingEvent.endDate.year));
        setEndMonth(editingEvent.endDate.month ? String(editingEvent.endDate.month) : "");
        setEndDay(editingEvent.endDate.day ? String(editingEvent.endDate.day) : "");
      } else {
        setEndYear("");
        setEndMonth("");
        setEndDay("");
      }
      setTags(editingEvent.tags.join(", "));
    } else {
      resetForm();
    }
  }, [editingEvent, isOpen]);

  const resetForm = () => {
    setText("");
    setImageUrl("");
    setImagePreview(null);
    setPriority("3");
    setStartYear("");
    setStartMonth("");
    setStartDay("");
    setEndYear("");
    setEndMonth("");
    setEndDay("");
    setTags("");
    setErrors({});
    setSubmitError(null);
    setIsSubmitting(false);
    setIsGeneratingImage(false);
    setIsUploadingImage(false);
  };

  // Reset error when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSubmitError(null);
    }
  }, [isOpen]);

  // Update error from external source
  useEffect(() => {
    if (externalError) {
      setSubmitError(externalError);
    }
  }, [externalError]);

  const handleGenerateImage = async () => {
    if (!text.trim()) {
      setSubmitError("Please enter an event title before generating an image");
      return;
    }

    try {
      setIsGeneratingImage(true);
      setSubmitError(null);

      const eventId = editingEvent?.id;
      const result = await apiService.generateImage(text.trim(), eventId);
      
      setImageUrl(result.s3Path); // Store S3 path
      setImagePreview(result.imageUrl); // Display presigned URL
    } catch (err) {
      console.error('Failed to generate image:', err);
      setSubmitError(err instanceof Error ? err.message : 'Failed to generate image');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleUploadImage = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setSubmitError('Please select an image file');
      return;
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      setSubmitError('Image size must be less than 10MB');
      return;
    }

    try {
      setIsUploadingImage(true);
      setSubmitError(null);

      const eventId = editingEvent?.id;
      const result = await apiService.uploadImage(file, eventId);
      
      setImageUrl(result.s3Path); // Store S3 path
      setImagePreview(result.imageUrl); // Display presigned URL
    } catch (err) {
      console.error('Failed to upload image:', err);
      setSubmitError(err instanceof Error ? err.message : 'Failed to upload image');
    } finally {
      setIsUploadingImage(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = () => {
    setImageUrl("");
    setImagePreview(null);
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!text.trim()) {
      newErrors.text = "Event text is required";
    }

    const startYearNum = parseInt(startYear);
    if (isNaN(startYearNum) || startYearNum < -10000 || startYearNum > 10000) {
      newErrors.startYear = "Year must be between -10000 and 10000";
    }

    if (startMonth) {
      const monthNum = parseInt(startMonth);
      if (isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
        newErrors.startMonth = "Month must be 1-12";
      }
    }

    if (startDay) {
      const dayNum = parseInt(startDay);
      if (isNaN(dayNum) || dayNum < 1 || dayNum > 31) {
        newErrors.startDay = "Day must be 1-31";
      }
    }

    if (endYear) {
      const endYearNum = parseInt(endYear);
      if (isNaN(endYearNum) || endYearNum < -10000 || endYearNum > 10000) {
        newErrors.endYear = "Year must be between -10000 and 10000";
      }
    }

    if (endMonth) {
      const monthNum = parseInt(endMonth);
      if (isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
        newErrors.endMonth = "Month must be 1-12";
      }
    }

    if (endDay) {
      const dayNum = parseInt(endDay);
      if (isNaN(dayNum) || dayNum < 1 || dayNum > 31) {
        newErrors.endDay = "Day must be 1-31";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    const startDate: EventDate = {
      year: parseInt(startYear),
      ...(startMonth && { month: parseInt(startMonth) }),
      ...(startDay && { day: parseInt(startDay) }),
    };

    let endDate: EventDate | undefined;
    if (endYear) {
      endDate = {
        year: parseInt(endYear),
        ...(endMonth && { month: parseInt(endMonth) }),
        ...(endDay && { day: parseInt(endDay) }),
      };
    }

    const eventData = {
      text: text.trim(),
      imageUrl: imageUrl.trim() || undefined,
      priority: parseInt(priority) as 1 | 2 | 3 | 4 | 5,
      startDate,
      endDate,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };

    try {
      setIsSubmitting(true);
      setSubmitError(null);

      if (editingEvent) {
        await onUpdate(editingEvent.id, eventData);
      } else {
        await onSave(eventData);
      }

      resetForm();
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            {editingEvent ? "Edit Event" : "Add New Event"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Error Alert */}
          {submitError && (
            <Alert variant="destructive">
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}

          {/* Event Text */}
          <div className="space-y-2">
            <Label htmlFor="text">Event Title *</Label>
            <Input
              id="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g., Fall of the Roman Empire"
              className={errors.text ? "border-destructive" : ""}
            />
            {errors.text && (
              <p className="text-xs text-destructive">{errors.text}</p>
            )}
          </div>

          {/* Image Upload/Generate */}
          <div className="space-y-2">
            <Label>Image (optional)</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleGenerateImage}
                disabled={isGeneratingImage || isUploadingImage || !text.trim()}
                className="flex-1"
              >
                {isGeneratingImage ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate Image
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleUploadImage}
                disabled={isGeneratingImage || isUploadingImage}
                className="flex-1"
              >
                {isUploadingImage ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Image
                  </>
                )}
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            {imagePreview && (
              <div className="relative mt-2">
                <div className="relative w-full h-48 rounded-md overflow-hidden border border-border">
                  <img
                    src={imagePreview}
                    alt="Event preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-background/80 hover:bg-background border border-border transition-colors"
                    aria-label="Remove image"
                  >
                    <XIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
            {!text.trim() && (
              <p className="text-xs text-muted-foreground">
                Enter an event title to generate an image
              </p>
            )}
          </div>

          {/* Priority */}
          <div className="space-y-2">
            <Label>Priority *</Label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 - Most Important</SelectItem>
                <SelectItem value="2">2 - Very Important</SelectItem>
                <SelectItem value="3">3 - Important</SelectItem>
                <SelectItem value="4">4 - Somewhat Important</SelectItem>
                <SelectItem value="5">5 - Less Important</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Start Date */}
          <div className="space-y-2">
            <Label>Start Date *</Label>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Input
                  value={startYear}
                  onChange={(e) => setStartYear(e.target.value)}
                  placeholder="Year *"
                  type="number"
                  className={errors.startYear ? "border-destructive" : ""}
                />
                {errors.startYear && (
                  <p className="text-xs text-destructive mt-1">{errors.startYear}</p>
                )}
              </div>
              <div>
                <Input
                  value={startMonth}
                  onChange={(e) => setStartMonth(e.target.value)}
                  placeholder="Month"
                  type="number"
                  min="1"
                  max="12"
                  className={errors.startMonth ? "border-destructive" : ""}
                />
              </div>
              <div>
                <Input
                  value={startDay}
                  onChange={(e) => setStartDay(e.target.value)}
                  placeholder="Day"
                  type="number"
                  min="1"
                  max="31"
                  className={errors.startDay ? "border-destructive" : ""}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Use negative years for BC dates (e.g., -1000 for 1000 BC)
            </p>
          </div>

          {/* End Date */}
          <div className="space-y-2">
            <Label>End Date (optional)</Label>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Input
                  value={endYear}
                  onChange={(e) => setEndYear(e.target.value)}
                  placeholder="Year"
                  type="number"
                  className={errors.endYear ? "border-destructive" : ""}
                />
              </div>
              <div>
                <Input
                  value={endMonth}
                  onChange={(e) => setEndMonth(e.target.value)}
                  placeholder="Month"
                  type="number"
                  min="1"
                  max="12"
                />
              </div>
              <div>
                <Input
                  value={endDay}
                  onChange={(e) => setEndDay(e.target.value)}
                  placeholder="Day"
                  type="number"
                  min="1"
                  max="31"
                />
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label htmlFor="tags">Tags (optional)</Label>
            <Input
              id="tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="War, Europe, Religion (comma-separated)"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {editingEvent ? "Saving..." : "Adding..."}
              </>
            ) : (
              editingEvent ? "Save Changes" : "Add Event"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
