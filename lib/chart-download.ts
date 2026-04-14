// Chart Download Utility
// Sanjeev Babbar - Amdocs
// Digital COE Gen AI Team
//
// Provides functionality to download charts/visuals as HD images

import html2canvas from 'html2canvas';

export interface DownloadOptions {
  filename?: string;
  format?: 'png' | 'jpeg';
  quality?: number; // 0-1 for JPEG
  scale?: number; // Scale factor for HD (2 = 2x resolution)
  backgroundColor?: string;
}

const defaultOptions: DownloadOptions = {
  filename: 'chart',
  format: 'png',
  quality: 1,
  scale: 3, // 3x for HD quality
  backgroundColor: '#1a1f36', // Match dark theme background
};

/**
 * Download a DOM element as an image
 * @param element The DOM element to capture
 * @param options Download options
 */
export async function downloadElementAsImage(
  element: HTMLElement | null,
  options: DownloadOptions = {}
): Promise<boolean> {
  if (!element) {
    console.error('Element not found for download');
    return false;
  }

  const opts = { ...defaultOptions, ...options };
  
  try {
    // Create canvas with high resolution
    const canvas = await html2canvas(element, {
      scale: opts.scale,
      backgroundColor: opts.backgroundColor,
      logging: false,
      useCORS: true,
      allowTaint: true,
      // Ensure SVG elements are captured properly
      onclone: (document, clonedElement) => {
        // Fix any SVG rendering issues
        const svgs = clonedElement.querySelectorAll('svg');
        svgs.forEach(svg => {
          svg.setAttribute('width', svg.getBoundingClientRect().width.toString());
          svg.setAttribute('height', svg.getBoundingClientRect().height.toString());
        });
      },
    });

    // Convert to blob
    const blob = await new Promise<Blob | null>((resolve) => {
      if (opts.format === 'jpeg') {
        canvas.toBlob(resolve, 'image/jpeg', opts.quality);
      } else {
        canvas.toBlob(resolve, 'image/png');
      }
    });

    if (!blob) {
      throw new Error('Failed to create image blob');
    }

    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${opts.filename}-${getTimestamp()}.${opts.format}`;
    
    // Trigger download
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Cleanup
    URL.revokeObjectURL(url);
    
    return true;
  } catch (error) {
    console.error('Error downloading chart:', error);
    return false;
  }
}

/**
 * Get a timestamp string for filenames
 */
function getTimestamp(): string {
  const now = new Date();
  return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
}

/**
 * Format bytes to human readable string
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

