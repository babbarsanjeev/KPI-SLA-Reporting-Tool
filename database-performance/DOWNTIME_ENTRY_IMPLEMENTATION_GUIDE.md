# 📋 DOWNTIME ENTRY & AUTO-CALCULATION - IMPLEMENTATION GUIDE

**Creator:** Digital COE Gen AI Team - Amdocs  
**Date:** 2026-02-18  
**Purpose:** Implement downtime-based auto-calculation for System Availability

---

## 🎯 OVERVIEW

### **Current State (Manual)**
- User manually enters availability percentages
- Complex calculations required
- Prone to errors
- No category-level auto-aggregation

### **New State (Automatic)**
- User enters downtime in minutes (simple)
- System auto-calculates everything:
  - Component availability %
  - Uptime minutes
  - SLA status (MET/WARNING/BREACHED)
  - Category averages (Infrastructure vs Application)
  - Overall site availability

---

## 📐 CALCULATION FORMULA

### **Component Level**
```
Total Minutes in Week = 10,080 minutes (7 days × 24 hours × 60 min)
Availability % = ((Total Minutes - Downtime Minutes) / Total Minutes) × 100
Uptime Minutes = Total Minutes - Downtime Minutes
```

### **Examples**
| Downtime | Calculation | Availability | SLA Status |
|----------|-------------|--------------|------------|
| 0 mins   | ((10080-0)/10080)×100 | 100.00% | MET |
| 20 mins  | ((10080-20)/10080)×100 | 99.80% | MET |
| 50 mins  | ((10080-50)/10080)×100 | 99.50% | MET (at target) |
| 55 mins  | ((10080-55)/10080)×100 | 99.45% | WARNING |
| 100 mins | ((10080-100)/10080)×100 | 99.01% | BREACHED |

###  **Category Level (Infrastructure / Application)**
```
Category Average = Average of all component availabilities in that category
```

### **Site Level**
```
Overall Site Availability = Average of all component availabilities
```

---

## 🗄️ STEP 1: DATABASE ENHANCEMENT

### **1.1 Install Enhanced Trigger**

**File:** `database-performance/ENHANCED_SYSAVAIL_TRIGGER.sql`

**What it does:**
- ✅ Auto-calculates `AVAILABILITY_PCT` from `DOWNTIME_MINUTES`
- ✅ Auto-calculates `UPTIME_MINUTES`
- ✅ Auto-updates `SLA_STATUS` (MET/WARNING/BREACHED)
- ✅ Updates timestamps and user tracking

**Execute in SQL Developer:**
```sql
-- Connect to DC-PROD-CUST
-- Open: ENHANCED_SYSAVAIL_TRIGGER.sql
-- Press F5 (Run Script)
```

**Expected Output:**
```
✓ Enhanced trigger TRG_SYSAVAIL_AUTO_CALC created successfully
✅ TEST PASSED: Availability correctly calculated as 99.21%
✅ All scenarios calculated correctly
```

**Verification:**
```sql
-- Test: Update downtime and verify auto-calculation
UPDATE CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
SET DOWNTIME_MINUTES = 20, INCIDENT_COUNT = 1
WHERE SITE_CODE = 'DC' AND COMPONENT_ID = 'dc-sdp' AND WEEK_START_DATE = DATE '2026-01-06';

-- Check result (should show 99.80% availability)
SELECT COMPONENT_NAME, DOWNTIME_MINUTES, AVAILABILITY_PCT, UPTIME_MINUTES, SLA_STATUS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE SITE_CODE = 'DC' AND COMPONENT_ID = 'dc-sdp' AND WEEK_START_DATE = DATE '2026-01-06';
```

---

## 🌐 STEP 2: API ENDPOINT (Backend)

### **2.1 Create Downtime Update Function**

**File:** `lib/db/system-availability-queries.ts`

**Add new function:**
```typescript
export async function updateComponentDowntime(params: {
  siteCode: string;
  componentId: string;
  weekStartDate: string;
  downtimeMinutes: number;
  incidentCount?: number;
}): Promise<{ success: boolean; data?: any; error?: string }> {
  let connection;
  try {
    connection = await getConnection('DC-PROD-CUST');
    
    const result = await connection.execute(
      `UPDATE CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
       SET DOWNTIME_MINUTES = :downtimeMinutes,
           INCIDENT_COUNT = :incidentCount
       WHERE SITE_CODE = :siteCode
         AND COMPONENT_ID = :componentId
         AND WEEK_START_DATE = TO_DATE(:weekStartDate, 'YYYY-MM-DD')`,
      {
        downtimeMinutes: params.downtimeMinutes,
        incidentCount: params.incidentCount || 0,
        siteCode: params.siteCode,
        componentId: params.componentId,
        weekStartDate: params.weekStartDate,
      },
      { autoCommit: true }
    );
    
    // Fetch updated record with auto-calculated values
    const updated = await connection.execute(
      `SELECT COMPONENT_NAME, DOWNTIME_MINUTES, AVAILABILITY_PCT, 
              UPTIME_MINUTES, SLA_STATUS, UPDATED_AT
       FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
       WHERE SITE_CODE = :siteCode
         AND COMPONENT_ID = :componentId
         AND WEEK_START_DATE = TO_DATE(:weekStartDate, 'YYYY-MM-DD')`,
      {
        siteCode: params.siteCode,
        componentId: params.componentId,
        weekStartDate: params.weekStartDate,
      }
    );
    
    return {
      success: true,
      data: {
        rowsUpdated: result.rowsAffected,
        updatedRecord: updated.rows?.[0],
      },
    };
  } catch (error) {
    console.error('Error updating downtime:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error('Error closing connection:', err);
      }
    }
  }
}
```

### **2.2 Update API Route**

**File:** `app/api/kpi/system-availability/route.ts`

**Replace the PUT endpoint:**
```typescript
// PATCH - Update downtime for a specific component/week
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { siteCode, componentId, weekStartDate, downtimeMinutes, incidentCount } = body;
    
    if (!siteCode || !componentId || !weekStartDate || downtimeMinutes === undefined) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields: siteCode, componentId, weekStartDate, downtimeMinutes',
      }, { status: 400 });
    }
    
    const result = await updateComponentDowntime({
      siteCode,
      componentId,
      weekStartDate,
      downtimeMinutes: Number(downtimeMinutes),
      incidentCount: incidentCount ? Number(incidentCount) : 0,
    });
    
    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'Downtime updated successfully. Availability auto-calculated.',
        data: result.data,
      });
    } else {
      return NextResponse.json({
        success: false,
        error: result.error,
      }, { status: 500 });
    }
  } catch (error) {
    console.error('Update downtime error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update downtime',
    }, { status: 500 });
  }
}
```

---

## 🎨 STEP 3: FRONTEND UI UPDATES

### **3.1 Remove "Response Time" Column**

**File:** `app/kpi/system-availability/page.tsx`

**Find and remove:**
```tsx
{selectedPeriod === '4-weeks' && (
  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-400 uppercase w-28">
    Response Time
  </th>
)}
```

**And remove the corresponding cell:**
```tsx
{selectedPeriod === '4-weeks' && (
  <td className="px-4 py-3 text-center text-sm text-gray-300">
    <span className={cn(
      app.responseTime < 100 ? 'text-emerald-400' :
      app.responseTime < 150 ? 'text-green-400' :
      app.responseTime < 200 ? 'text-yellow-400' : 'text-orange-400'
    )}>
      {app.responseTime}ms
    </span>
  </td>
)}
```

### **3.2 Add "Downtime (mins)" Editable Column**

**Add after the "Average" column header:**
```tsx
{selectedPeriod === '4-weeks' && (
  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-400 uppercase w-28">
    Downtime (mins)
  </th>
)}
```

**Add corresponding editable cell:**
```tsx
{selectedPeriod === '4-weeks' && (
  <td className="px-4 py-3 text-center text-sm">
    {editingAppId === app.id && editingAppWeek === index ? (
      <div className="flex items-center justify-center gap-2">
        <input
          type="number"
          value={editAppValue}
          onChange={(e) => setEditAppValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSaveDowntime(app.id, index, 'application');
            if (e.key === 'Escape') handleCancelEdit('application');
          }}
          className="w-16 px-2 py-1 text-sm bg-gray-800 border border-violet-500/30 rounded-md text-center focus:outline-none focus:border-violet-500"
          autoFocus
          min="0"
          max="10080"
        />
        <button
          onClick={() => handleSaveDowntime(app.id, index, 'application')}
          className="p-1 text-emerald-400 hover:text-emerald-300"
        >
          <Check className="w-4 h-4" />
        </button>
        <button
          onClick={() => handleCancelEdit('application')}
          className="p-1 text-gray-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    ) : (
      <button
        onClick={() => handleStartEditDowntime(app.id, index, 'application')}
        className="group flex items-center justify-center gap-2 w-full hover:bg-white/5 rounded px-2 py-1 transition-colors"
      >
        <span className={cn(
          "text-sm",
          (app.downtimeMinutes || 0) === 0 ? 'text-emerald-400' : 'text-orange-400'
        )}>
          {app.downtimeMinutes || 0}
        </span>
        <Pencil className="w-3 h-3 text-gray-500 group-hover:text-violet-400 opacity-0 group-hover:opacity-100 transition-opacity" />
      </button>
    )}
  </td>
)}
```

### **3.3 Add Edit Handlers**

**Add these functions to the component:**
```typescript
// State for downtime editing
const [editingDowntime, setEditingDowntime] = useState<{
  componentId: string;
  weekIndex: number;
  type: 'infrastructure' | 'application';
  currentValue: number;
} | null>(null);

// Start editing downtime
const handleStartEditDowntime = (componentId: string, weekIndex: number, type: 'infrastructure' | 'application') => {
  const component = type === 'infrastructure' 
    ? currentSiteData.infrastructure.find(c => c.id === componentId)
    : currentSiteData.applications.find(c => c.id === componentId);
  
  if (!component) return;
  
  const weekData = component.weeklyData[weekIndex];
  setEditingDowntime({
    componentId,
    weekIndex,
    type,
    currentValue: weekData.downtimeMinutes || 0,
  });
  setEditAppValue(String(weekData.downtimeMinutes || 0));
};

// Save downtime (calls API)
const handleSaveDowntime = async (componentId: string, weekIndex: number, type: 'infrastructure' | 'application') => {
  if (!editAppValue || editAppValue === '') return;
  
  const downtimeMinutes = Number(editAppValue);
  if (isNaN(downtimeMinutes) || downtimeMinutes < 0) {
    alert('Please enter a valid number of minutes (0 or greater)');
    return;
  }
  
  try {
    const weekDate = LAST_FOUR_WEEKS[weekIndex].date; // Get week start date
    
    const response = await fetch('/api/kpi/system-availability', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        siteCode: selectedSite.toUpperCase(),
        componentId,
        weekStartDate: weekDate,
        downtimeMinutes,
        incidentCount: downtimeMinutes > 0 ? 1 : 0,
      }),
    });
    
    const result = await response.json();
    
    if (result.success) {
      // Refresh data to show auto-calculated availability
      await fetchData();
      handleCancelEdit(type);
      
      // Show success message
      alert(`Downtime updated! Availability auto-calculated to ${result.data.updatedRecord[2]}%`);
    } else {
      alert(`Error: ${result.error}`);
    }
  } catch (error) {
    console.error('Error saving downtime:', error);
    alert('Failed to save downtime');
  }
};

// Cancel editing
const handleCancelEdit = (type: 'infrastructure' | 'application') => {
  setEditingDowntime(null);
  setEditAppValue('');
  setEditInfraValue('');
};
```

### **3.4 Add "No Downtime This Week" Confirmation**

**Add button above the table:**
```tsx
<div className="flex items-center justify-between mb-4">
  <h3 className="text-lg font-semibold text-white">
    Applications/Services
  </h3>
  
  {selectedPeriod === '4-weeks' && (
    <button
      onClick={() => handleBulkConfirmNoDowntime('application')}
      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
    >
      <CheckCircle className="w-4 h-4" />
      Confirm No Downtime This Week
    </button>
  )}
</div>
```

**Add handler:**
```typescript
const handleBulkConfirmNoDowntime = async (type: 'infrastructure' | 'application') => {
  const confirmed = confirm(
    `Confirm that ALL ${type === 'infrastructure' ? 'infrastructure' : 'application'} components had NO DOWNTIME this week?`
  );
  
  if (!confirmed) return;
  
  try {
    const components = type === 'infrastructure' 
      ? currentSiteData.infrastructure 
      : currentSiteData.applications;
    
    const currentWeekIndex = 0; // Most recent week
    const weekDate = LAST_FOUR_WEEKS[currentWeekIndex].date;
    
    // Update all components in parallel
    const updates = components.map(component =>
      fetch('/api/kpi/system-availability', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteCode: selectedSite.toUpperCase(),
          componentId: component.id,
          weekStartDate: weekDate,
          downtimeMinutes: 0,
          incidentCount: 0,
        }),
      })
    );
    
    await Promise.all(updates);
    
    // Refresh data
    await fetchData();
    
    alert(`All ${type} components confirmed with 100% availability for this week!`);
  } catch (error) {
    console.error('Error confirming no downtime:', error);
    alert('Failed to update components');
  }
};
```

---

## ✅ STEP 4: TESTING

### **4.1 Test Database Trigger**
```sql
-- Execute: ENHANCED_SYSAVAIL_TRIGGER.sql
-- Verify all tests pass
```

### **4.2 Test API Endpoint**
```bash
# Test with curl or Postman
curl -X PATCH http://localhost:3001/api/kpi/system-availability \
  -H "Content-Type: application/json" \
  -d '{
    "siteCode": "DC",
    "componentId": "dc-sdp",
    "weekStartDate": "2026-01-06",
    "downtimeMinutes": 20,
    "incidentCount": 1
  }'

# Expected response:
# {
#   "success": true,
#   "message": "Downtime updated successfully. Availability auto-calculated.",
#   "data": {
#     "rowsUpdated": 1,
#     "updatedRecord": ["SDP", 20, 99.80, 10060, "MET", "2026-02-18..."]
#   }
# }
```

### **4.3 Test UI**
1. Start server: `npm run dev`
2. Navigate to: `http://localhost:3001/kpi/system-availability`
3. Click edit icon next to a component's downtime
4. Enter downtime (e.g., 20 minutes)
5. Verify availability auto-updates to 99.80%
6. Test "No Downtime This Week" button
7. Verify all components show 100%

---

## 📊 STEP 5: VERIFICATION QUERIES

### **Check Auto-Calculation**
```sql
-- View all components with downtime
SELECT 
    SITE_NAME,
    COMPONENT_NAME,
    COMPONENT_TYPE,
    WEEK_LABEL,
    DOWNTIME_MINUTES,
    AVAILABILITY_PCT,
    UPTIME_MINUTES,
    SLA_STATUS
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE DOWNTIME_MINUTES > 0
ORDER BY DOWNTIME_MINUTES DESC;
```

### **Check Category Averages**
```sql
-- Infrastructure average
SELECT 
    SITE_CODE,
    WEEK_LABEL,
    ROUND(AVG(AVAILABILITY_PCT), 2) as INFRA_AVG_AVAILABILITY
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE COMPONENT_TYPE = 'INFRASTRUCTURE'
GROUP BY SITE_CODE, WEEK_LABEL, WEEK_START_DATE
ORDER BY WEEK_START_DATE DESC;

-- Application average
SELECT 
    SITE_CODE,
    WEEK_LABEL,
    ROUND(AVG(AVAILABILITY_PCT), 2) as APP_AVG_AVAILABILITY
FROM CBS_OWNER.SYSTEM_AVAILABILITY_WEEKLY
WHERE COMPONENT_TYPE = 'APPLICATION'
GROUP BY SITE_CODE, WEEK_LABEL, WEEK_START_DATE
ORDER BY WEEK_START_DATE DESC;
```

---

## 🎉 BENEFITS

### **For Users**
- ✅ Simple: Enter downtime minutes (not percentages)
- ✅ Fast: No manual calculations needed
- ✅ Accurate: Automatic calculations eliminate errors
- ✅ Bulk Actions: "No Downtime" button for clean weeks

### **For System**
- ✅ Database-enforced calculations (via trigger)
- ✅ Consistent formulas across all components
- ✅ Audit trail (UPDATED_AT, LAST_UPDATED_BY)
- ✅ Real-time aggregation (category & site levels)

---

## 📝 MAINTENANCE

### **Weekly Process**
1. Review last week's availability
2. For each incident:
   - Enter downtime in minutes
   - System auto-calculates availability
3. For components with no incidents:
   - Click "No Downtime This Week"
   - All components set to 100%

### **Monthly Review**
1. Check category averages (Infrastructure vs Application)
2. Review SLA breaches (anything below 99.5%)
3. Generate reports from database

---

## 🔧 TROUBLESHOOTING

### **Trigger Not Working**
```sql
-- Check if trigger exists
SELECT trigger_name, status, trigger_type
FROM all_triggers
WHERE owner = 'CBS_OWNER'
  AND trigger_name = 'TRG_SYSAVAIL_AUTO_CALC';

-- If status is 'DISABLED', enable it
ALTER TRIGGER CBS_OWNER.TRG_SYSAVAIL_AUTO_CALC ENABLE;
```

### **API Not Updating**
- Check connection pool status
- Verify Oracle client is running
- Check API logs for errors

### **UI Not Refreshing**
- Clear browser cache
- Check console for API errors
- Verify fetchData() is called after update

---

**END OF IMPLEMENTATION GUIDE**

*Created by: Digital COE Gen AI Team - Amdocs*  
*Date: 2026-02-18*
