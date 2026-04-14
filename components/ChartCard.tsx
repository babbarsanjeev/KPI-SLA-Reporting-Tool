'use client';

// ChartCard Component with HD Download
// Sanjeev Babbar - Amdocs
// Digital COE Gen AI Team
//
// A card wrapper for charts with built-in HD download functionality

import { useRef, useState, ReactNode } from 'react';
import { Download, Check, Loader2 } from 'lucide-react';
import { downloadElementAsImage } from '@/lib/chart-download';
import { cn } from '@/lib/utils';

interface ChartCardProps {
  children: ReactNode;
  title: string;
  titleIcon?: ReactNode;
  filename: string;
  className?: string;
  headerClassName?: string;
  height?: string;
  subtitle?: string;
  rightContent?: ReactNode;
}

export default function ChartCard({
  children,
  title,
  titleIcon,
  filename,
  className,
  headerClassName,
  height = 'h-80',
  subtitle,
  rightContent,
}: ChartCardProps) {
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
        scale: 3, // HD quality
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
    <div 
      ref={chartRef}
      className={cn(
        "rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] p-6 group relative",
        className
      )}
    >
      {/* Header */}
      <div className={cn("flex items-center justify-between mb-6", headerClassName)}>
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
            {titleIcon}
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-[var(--color-text-secondary)] mt-1">{subtitle}</p>
          )}
        </div>
        
        <div className="flex items-center gap-3">
          {rightContent}
          
          {/* Download Button */}
          <button
            onClick={handleDownload}
            disabled={downloading}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200",
              "opacity-0 group-hover:opacity-100",
              success 
                ? "bg-emerald-500/20 text-emerald-400" 
                : "bg-violet-500/20 text-violet-400 hover:bg-violet-500/30",
              downloading && "opacity-100 cursor-wait"
            )}
            title="Download chart as HD image"
          >
            {downloading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span className="hidden sm:inline">Exporting...</span>
              </>
            ) : success ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Done!</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">HD</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Chart Content */}
      <div className={height}>
        {children}
      </div>

      {/* Watermark (visible in exports) */}
      <div className="absolute bottom-2 right-3 text-[9px] text-[var(--color-text-muted)] opacity-50 font-medium">
        LLA KPI Dashboard | Amdocs
      </div>
    </div>
  );
}

// Simple download button for tables or other elements
interface TableDownloadButtonProps {
  elementRef: React.RefObject<HTMLElement>;
  filename: string;
  className?: string;
}

export function TableDownloadButton({ elementRef, filename, className }: TableDownloadButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleDownload = async () => {
    if (downloading || !elementRef.current) return;
    
    setDownloading(true);
    setSuccess(false);

    try {
      const result = await downloadElementAsImage(elementRef.current, {
        filename: filename.replace(/\s+/g, '-').toLowerCase(),
        scale: 2,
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
    <button
      onClick={handleDownload}
      disabled={downloading}
      className={cn(
        "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all",
        success 
          ? "bg-emerald-500/20 text-emerald-400" 
          : "bg-[var(--color-control-bg)] text-[var(--color-text-secondary)] hover:bg-[var(--color-control-hover)] hover:text-[var(--color-text-primary)]",
        downloading && "cursor-wait",
        className
      )}
      title="Download as HD image"
    >
      {downloading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : success ? (
        <Check className="w-3.5 h-3.5" />
      ) : (
        <Download className="w-3.5 h-3.5" />
      )}
      <span>Export</span>
    </button>
  );
}

