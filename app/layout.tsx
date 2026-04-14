import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import DashboardLayout from '@/components/DashboardLayout';
import { ThemeProvider } from '@/components/ThemeProvider';

export const metadata: Metadata = {
  title: 'KPI/SLA Governance Tool | LLA Operations',
  description: 'Operations KPI and SLA Reporting Dashboard for LLA Customer - Digital COE Gen AI Team, Amdocs',
  keywords: ['KPI', 'SLA', 'Operations', 'Dashboard', 'Amdocs', 'LLA'],
};

const themeInitScript = `(function(){try{var k='kpi-sla-theme';var t=localStorage.getItem(k);if(t!=='light'&&t!=='dark')t='dark';document.documentElement.setAttribute('data-theme',t);if(t==='dark')document.documentElement.classList.add('dark');else document.documentElement.classList.remove('dark');}catch(e){document.documentElement.setAttribute('data-theme','dark');document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        <ThemeProvider>
          <div className="aurora-bg" />
          <div className="bg-grid-pattern min-h-screen">
            <DashboardLayout>{children}</DashboardLayout>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}

