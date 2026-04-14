# DC-Payment-Others (BMF) KPI - Complete Documentation
**Created by:** Sanjeev Babbar - Amdocs Digital COE Gen AI Team  
**Date:** March 3, 2026  
**Database:** DC-PROD-CUST (CBS_OWNER.BMF)

---

## 📊 Overview

The **DC-Payment-Others** KPI tracks BMF payment transactions by submitter, excluding BIP-related transactions. It provides comprehensive analytics on payment processing activities across various submission sources.

---

## 🎯 Key Features

### 1. **Flexible Time Periods**
Users can view data for:
- **Days**: 1d, 3d, 5d, 7d, 14d, 30d
- **Weeks**: 1w, 2w
- **Months**: 1m, 2m

### 2. **Real-time Data**
- Direct Oracle database queries
- Optimized with 10-second timeout
- Live refresh capability
- Query performance metrics displayed

### 3. **Comprehensive Visualizations**
Multiple chart types and views (detailed below)

---

## 📈 Visualizations & Data Presentations

### **A. Summary Cards (Top Section)**

#### 1. Total Transactions Card
- **Metric**: Total count of all BMF transactions
- **Visual**: Large number with cyan gradient background
- **Icon**: Dollar sign
- **Additional Info**: Date range displayed

#### 2. Unique Submitters Card
- **Metric**: Count of distinct submitters
- **Visual**: Large number with emerald gradient
- **Icon**: Users
- **Additional Info**: "Active payment sources"

#### 3. Top Submitter Volume Card
- **Metric**: Transaction count of highest-volume submitter
- **Visual**: Large number with amber gradient
- **Icon**: Building
- **Additional Info**: Submitter name (truncated with tooltip)

#### 4. Daily Average Card
- **Metric**: Average transactions per day
- **Visual**: Calculated value with violet gradient
- **Icon**: Activity
- **Additional Info**: "Transactions per day"

---

### **B. Main Charts**

#### 1. Daily Transaction Trend (Area Chart)
- **Type**: Time-series area chart
- **Purpose**: Shows transaction volume over time
- **Features**:
  - Smooth gradient fill (cyan)
  - Grid lines for easy reading
  - Hover tooltips with exact values
  - Date formatting on X-axis
  - Auto-scaling Y-axis
- **Insights**: 
  - Identify peak transaction days
  - Spot trends and patterns
  - Detect anomalies or drops

#### 2. Top Submitters Distribution (Pie/Donut Chart)
- **Type**: Donut chart
- **Purpose**: Shows proportional distribution of top 8 submitters
- **Features**:
  - Color-coded segments
  - Percentage labels
  - "Others" category for remaining submitters
  - Interactive hover tooltips
- **Insights**:
  - Market share of each submitter
  - Concentration of transactions
  - Diversity of payment sources

#### 3. Top 10 Submitters Bar Chart (Horizontal)
- **Type**: Horizontal bar chart
- **Purpose**: Ranks top 10 submitters by transaction volume
- **Features**:
  - Sorted by volume (highest to lowest)
  - Cyan bars with rounded corners
  - Full submitter names in tooltip
  - Truncated names for display
- **Insights**:
  - Quick comparison of top performers
  - Volume differences between submitters
  - Identify major contributors

---

### **C. Interactive Data Table**

#### Features:
1. **Search Functionality**
   - Real-time search by submitter name
   - Case-insensitive matching

2. **Sorting Options**
   - Sort by Submitter Name (A-Z or Z-A)
   - Sort by Transaction Count (High to Low or Low to High)
   - Toggle ascending/descending order

3. **Columns Displayed**:
   - **Rank**: Position in sorted list (#1, #2, etc.)
   - **Submitter**: Name with color-coded indicator
   - **Transactions**: Total count (formatted with commas)
   - **Percentage**: Share of total transactions
   - **Share**: Visual progress bar showing percentage

4. **Visual Enhancements**:
   - Color-coded dots matching chart colors
   - Percentage bars for visual comparison
   - Hover highlighting
   - Responsive layout

---

### **D. Export & Controls**

#### Export CSV Button
- Downloads complete dataset
- Filename includes selected period
- Columns: Submitter, Transaction Count, Percentage

#### Refresh Button
- Manual data reload
- Shows loading spinner during fetch
- Displays query execution time

#### Period Selector
- Dropdown with all available periods
- Auto-refreshes data on change
- Current selection highlighted

---

## 🗄️ Database Query

### Main Query
```sql
SELECT 
  TRANS_SUBMITTER,
  TO_CHAR(TRUNC(TRANS_DATE), 'YYYY-MM-DD') as TRANS_DATE,
  COUNT(*) as TRANSACTION_COUNT
FROM CBS_OWNER.BMF
WHERE TRUNC(TRANS_DATE) >= TRUNC(SYSDATE) - :days
  AND ACTION_CODE = 'APP'
  AND TRANS_SUBMITTER NOT LIKE '%bip%'
GROUP BY TRANS_SUBMITTER, TRUNC(TRANS_DATE)
ORDER BY TRUNC(TRANS_DATE) DESC, TRANSACTION_COUNT DESC;
```

### Date Range Query (Custom Dates)
```sql
SELECT 
  TRANS_SUBMITTER,
  TO_CHAR(TRUNC(TRANS_DATE), 'YYYY-MM-DD') as TRANS_DATE,
  COUNT(*) as TRANSACTION_COUNT
FROM CBS_OWNER.BMF
WHERE TRUNC(TRANS_DATE) >= TO_DATE(:startDate, 'YYYY-MM-DD')
  AND TRUNC(TRANS_DATE) <= TO_DATE(:endDate, 'YYYY-MM-DD')
  AND ACTION_CODE = 'APP'
  AND TRANS_SUBMITTER NOT LIKE '%bip%'
GROUP BY TRANS_SUBMITTER, TRUNC(TRANS_DATE)
ORDER BY TRUNC(TRANS_DATE) DESC, TRANSACTION_COUNT DESC;
```

---

## 🔍 Query Filters Explained

1. **`TRUNC(TRANS_DATE)`**: Removes time component, groups by day
2. **`ACTION_CODE = 'APP'`**: Only includes 'APP' (Approved) transactions
3. **`TRANS_SUBMITTER NOT LIKE '%bip%'`**: Excludes BIP-related submissions
4. **`GROUP BY TRANS_SUBMITTER, TRUNC(TRANS_DATE)`**: Aggregates by submitter per day

---

## 📊 Data Aggregations & Calculations

### In-Memory Processing (Node.js)

#### 1. Summary Statistics
- **Total Transactions**: SUM of all TRANSACTION_COUNT
- **Unique Submitters**: COUNT(DISTINCT TRANS_SUBMITTER)
- **Top Submitter**: MAX(SUM(TRANSACTION_COUNT) GROUP BY TRANS_SUBMITTER)
- **Date Range**: MIN(TRANS_DATE) to MAX(TRANS_DATE)

#### 2. By Submitter Aggregation
- Groups all records by submitter
- Calculates total count per submitter
- Sorts by count descending

#### 3. Daily Trend Calculation
- Groups by date
- Calculates total transactions per day
- Counts unique submitters per day
- Sorts chronologically

---

## 🎨 Visual Design Elements

### Color Palette
- **Primary**: Cyan (#06B6D4) - Main charts
- **Secondary**: Emerald (#10B981), Amber (#F59E0B), Violet (#8B5CF6)
- **Chart Colors**: 15-color array for pie/bar segments
- **Backgrounds**: Dark theme with glass-morphism effects

### Typography
- **Headers**: Bold, white text
- **Values**: Large, prominent display
- **Labels**: Gray-400 for secondary info
- **Hover States**: Color transitions

### Interaction States
- Hover highlights on table rows
- Button press animations
- Loading spinners
- Tooltip displays

---

## 🚀 Performance Optimizations

1. **Query Timeout**: 10 seconds max
2. **Date Range Limit**: 90 days maximum
3. **Memoized Calculations**: React useMemo for filtering/sorting
4. **Responsive Charts**: Auto-sizing to container
5. **Efficient Aggregation**: Single-pass data processing

---

## 📱 Responsive Design

- **Mobile**: Single column layout
- **Tablet**: 2-column grid for charts
- **Desktop**: Full 2-column chart grid + wide data table
- **Large Desktop**: Optimal 4-column summary cards

---

## 🔗 Navigation Integration

### Dashboard Integration
- KPI card on main dashboard
- Click navigates to `/kpi/payment-others`
- Back button returns to dashboard

### KPI Definition
```typescript
{
  id: 'payment-others',
  name: 'DC-Payment-Others (BMF)',
  shortName: 'DC-Payment-Others',
  description: 'BMF payment transactions by submitter - tracks non-BIP payment processing activities',
  category: 'billing',
  metricType: 'count',
  unit: 'transactions',
  threshold: {
    excellent: 1000,
    good: 800,
    warning: 600,
    critical: 400,
  },
  slaTarget: 800,
  weight: 8,
  color: '#06B6D4',
  icon: 'DollarSign',
}
```

---

## 📥 API Endpoints

### GET `/api/kpi/payment-others`

#### Query Parameters
- **`period`** (optional): Time period (e.g., '7d', '1m')
  - Default: '7d'
- **`days`** (optional): Number of days (alternative to period)
- **`startDate`** (optional): Custom start date (YYYY-MM-DD)
- **`endDate`** (optional): Custom end date (YYYY-MM-DD)

#### Response Format
```json
{
  "success": true,
  "summary": {
    "totalTransactions": 15420,
    "uniqueSubmitters": 12,
    "topSubmitter": "PAYMENT_PORTAL_A",
    "topSubmitterCount": 8945,
    "dateRange": {
      "start": "2026-02-24",
      "end": "2026-03-02"
    }
  },
  "bySubmitter": [
    {
      "TRANS_SUBMITTER": "PAYMENT_PORTAL_A",
      "TRANSACTION_COUNT": 8945
    }
  ],
  "dailyTrend": [
    {
      "date": "2026-02-24",
      "count": 2150,
      "submitters": 10
    }
  ],
  "rawData": [...],
  "queryTime": 234,
  "period": "7d",
  "days": 7
}
```

---

## 🎯 Business Value & Insights

### What You Can Learn
1. **Submitter Performance**: Which payment sources are most active
2. **Volume Trends**: Daily/weekly patterns in transaction volume
3. **Market Share**: Relative contribution of each submitter
4. **Anomaly Detection**: Unusual drops or spikes in activity
5. **Capacity Planning**: Average daily load for infrastructure planning
6. **Source Diversity**: How concentrated or distributed payment sources are

### Decision Support
- **Resource Allocation**: Focus support on high-volume submitters
- **Partnership Management**: Identify key payment partners
- **System Monitoring**: Set alerts based on historical averages
- **Trend Analysis**: Project future volumes based on patterns

---

## 🛠️ Technical Stack

- **Frontend**: React 18, Next.js 14, TypeScript
- **Charts**: Recharts library
- **Styling**: Tailwind CSS
- **Database**: Oracle 19c (oracledb driver)
- **API**: Next.js API Routes
- **State Management**: React hooks (useState, useEffect, useMemo)

---

## 📋 Files Created/Modified

### New Files
1. `lib/db/bmf-queries.ts` - Database queries
2. `app/api/kpi/payment-others/route.ts` - API endpoint
3. `app/kpi/payment-others/page.tsx` - Frontend page

### Modified Files
1. `data/kpi-definitions.ts` - Added new KPI, renamed old Payment
2. `app/page.tsx` - Added navigation mapping

---

## ✅ Summary

The DC-Payment-Others KPI provides a **comprehensive, visually rich, and highly interactive** analytics dashboard for BMF payment transactions. With multiple visualization types, flexible time periods, real-time data fetching, and export capabilities, it delivers deep insights into payment processing activities across various submitters.

**Key Highlights:**
- ✅ 4 Summary cards with key metrics
- ✅ 3 Chart types (Area, Pie, Bar)
- ✅ Interactive data table with search/sort
- ✅ CSV export functionality
- ✅ Flexible time period selection (10 options)
- ✅ Optimized database queries
- ✅ Responsive design for all devices
- ✅ Real-time refresh capability

---

**End of Documentation**
