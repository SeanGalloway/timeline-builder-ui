import { apiService } from '@/services/api';

/**
 * Converts an S3 path (s3://bucket/key) or URL to a displayable URL
 * If it's an S3 path, fetches a presigned URL from the API
 * Otherwise returns the URL as-is
 */
export async function getDisplayableImageUrl(imageUrl: string | undefined | null): Promise<string | null> {
  if (!imageUrl) return null;

  // If it's already a full URL (http/https), return as-is
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }

  // If it's an S3 path (s3://bucket/key), extract the key and fetch presigned URL
  if (imageUrl.startsWith('s3://')) {
    try {
      // Extract key from s3://bucket/key format
      const key = imageUrl.replace(/^s3:\/\/[^/]+\//, '');
      const presignedUrl = await apiService.getImageUrl(key);
      return presignedUrl;
    } catch (error) {
      console.error('Failed to get presigned URL for S3 path:', error);
      return null;
    }
  }

  // If it's just a key (no s3:// prefix), try to fetch presigned URL
  try {
    const presignedUrl = await apiService.getImageUrl(imageUrl);
    return presignedUrl;
  } catch (error) {
    console.error('Failed to get presigned URL:', error);
    return null;
  }
}

/**
 * Synchronous version that returns the URL as-is if it's already a full URL
 * For S3 paths, returns null (caller should use async version)
 */
export function getImageUrlSync(imageUrl: string | undefined | null): string | null {
  if (!imageUrl) return null;

  // If it's already a full URL, return as-is
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }

  // For S3 paths, return null (needs async conversion)
  return null;
}

