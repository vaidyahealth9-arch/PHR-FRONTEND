import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/**
 * Converts a binary Blob to a base64 string.
 */
const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

/**
 * Extracts a filename from an HTTP Content-Disposition header, falling back when absent.
 */
export const extractFilenameFromDisposition = (
  headers: Record<string, unknown> | undefined,
  fallback: string
): string => {
  const raw = headers?.['content-disposition'];
  const disposition = typeof raw === 'string'
    ? raw
    : Array.isArray(raw) && raw.length > 0
      ? String(raw[0])
      : '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  return match && match[1] ? match[1].trim() : fallback;
};

/**
 * Downloads a file. On Web, triggers standard browser anchor download.
 * On Native Mobile (Capacitor), saves the file to the Cache directory and opens the native Share sheet.
 */
export const downloadFile = async (blob: Blob, filename: string): Promise<void> => {
  if (Capacitor.isNativePlatform()) {
    try {
      const base64Data = await blobToBase64(blob);
      
      // Write file to native temporary/cache folder
      const fileResult = await Filesystem.writeFile({
        path: filename,
        data: base64Data,
        directory: Directory.Cache
      });
      
      // Share file natively (allows opening in PDF viewer, printing, or sending via other apps)
      await Share.share({
        title: filename,
        text: `Medical record: ${filename}`,
        url: fileResult.uri,
        dialogTitle: `Open ${filename}`
      });
    } catch (error) {
      console.error('Capacitor native file download error:', error);
      throw error;
    }
  } else {
    // Standard web browser download logic
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    
    // Cleanup
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }
};
