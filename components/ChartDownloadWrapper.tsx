'use client';

// Chart Download Wrapper Component
// Sanjeev Babbar - Amdocs
// Digital COE Gen AI Team
//
// Wraps any chart/visual and provides HD download functionality

import { useRef, useState, ReactNode } from 'react';
import { Download, Check, Loader2, ImageIcon } from 'lucide-react';
import { downloadElementAsImage, DownloadOptions } from '@/lib/chart-download';
import { cn } from '@/lib/utils';

interface ChartDownloadWrapperProps {
  children: ReactNode;
  filename: string;
  title?: string;
  className?: string;
  downloadOptions?: Partial<DownloadOptions>;
  showTitle?: boolean;
}

export default function ChartDownloadWrapper({
  children,
  filename,
  title,
  className,
  downloadOptions = {},
  showTitle = true,
}: ChartDownloadWrapperProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleDownload = async () => {
    if (downloading) return;
    
    setDownloading(true);
    setSuccess(false);

    try {
      const result = await downloadElementAsImage(chartRef.current, {
        filename: filename.replace(/\s+/g, '-').toLowerCase(),
        ...downloadOptions,
      });

      if (result) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 2000);
      }
    } catch (error) {
      console.error('Download failed:', error);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className={cn("relative group", className)}>
      {/* Download Button - Appears on hover */}
      <button
        onClick={handleDownload}
        disabled={downloading}
        className={cn(
          "absolute top-2 right-2 z-10 flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200",
          "bg-violet-700 text-white hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-500",
          "opacity-0 group-hover:opacity-100 transform translate-y-1 group-hover:translate-y-0",
          "shadow-lg shadow-black/15 dark:shadow-violet-500/20",
          downloading && "opacity-100 cursor-wait",
          success && "bg-emerald-600 dark:bg-emerald-500 opacity-100"
        )}
        title="Download as HD image"
      >
        {downloading ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Exporting...</span>
          </>
        ) : success ? (
          <>
            <Check className="w-3.5 h-3.5" />
            <span>Downloaded!</span>
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5" />
            <span>Download HD</span>
          </>
        )}
      </button>

      {/* Chart Container */}
      <div ref={chartRef} className="relative">
        {/* Watermark for downloaded image (hidden normally, visible in export) */}
        <div className="absolute bottom-2 right-2 text-[10px] text-[var(--color-text-muted)] opacity-0 pointer-events-none download-watermark">
          LLA KPI/SLA Report | Amdocs Digital COE
        </div>
        {children}
      </div>
    </div>
  );
}

// Standalone download button for custom implementations
interface DownloadButtonProps {
  onClick: () => void;
  downloading?: boolean;
  success?: boolean;
  className?: string;
  variant?: 'default' | 'icon' | 'compact';
}

export function DownloadButton({
  onClick,
  downloading = false,
  success = false,
  className,
  variant = 'default',
}: DownloadButtonProps) {
  if (variant === 'icon') {
    return (
      <button
        onClick={onClick}
        disabled={downloading}
        className={cn(
          "p-2 rounded-lg transition-all duration-200",
          "bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-hover)]",
          downloading && "cursor-wait",
          success && "bg-emerald-500/20 text-emerald-400",
          className
        )}
        title="Download as HD image"
      >
        {downloading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : success ? (
          <Check className="w-4 h-4" />
        ) : (
          <Download className="w-4 h-4" />
        )}
      </button>
    );
  }

  if (variant === 'compact') {
    return (
      <button
        onClick={onClick}
        disabled={downloading}
        className={cn(
          "flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium transition-all",
          "bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-control-hover)]",
          downloading && "cursor-wait",
          success && "bg-emerald-500/20 text-emerald-400",
          className
        )}
        title="Download as HD image"
      >
        {downloading ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : success ? (
          <Check className="w-3 h-3" />
        ) : (
          <Download className="w-3 h-3" />
        )}
        <span className="hidden sm:inline">HD</span>
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      disabled={downloading}
      className={cn(
        "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
        "bg-violet-700 text-white hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-500",
        downloading && "cursor-wait",
        success && "bg-emerald-600 text-white dark:bg-emerald-500",
        className
      )}
      title="Download as HD image"
    >
      {downloading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Exporting...</span>
        </>
      ) : success ? (
        <>
          <Check className="w-4 h-4" />
          <span>Downloaded!</span>
        </>
      ) : (
        <>
          <ImageIcon className="w-4 h-4" />
          <span>Download HD</span>
        </>
      )}
    </button>
  );
}

// Hook for custom download implementations
export function useChartDownload(filename: string, options?: Partial<DownloadOptions>) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [success, setSuccess] = useState(false);

  const download = async () => {
    if (downloading) return;
    
    setDownloading(true);
    setSuccess(false);

    try {
      const result = await downloadElementAsImage(chartRef.current, {
        filename: filename.replace(/\s+/g, '-').toLowerCase(),
        ...options,
      });

      if (result) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 2000);
      }
    } catch (error) {
      console.error('Download failed:', error);
    } finally {
      setDownloading(false);
    }
  };

  return {
    chartRef,
    download,
    downloading,
    success,
  };
}

