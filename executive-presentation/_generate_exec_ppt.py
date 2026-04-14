from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

BG = RGBColor(238, 242, 249)
HEADER = RGBColor(30, 27, 75)
TEXT = RGBColor(15, 23, 42)
MUTED = RGBColor(71, 85, 105)
ACCENT = RGBColor(91, 33, 182)
TEAL = RGBColor(13, 148, 136)
WHITE = RGBColor(255, 255, 255)

def add_header(slide, right_text):
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, Inches(0.42))
    bar.fill.solid(); bar.fill.fore_color.rgb = HEADER
    bar.line.fill.background()
    tf = slide.shapes.add_textbox(Inches(0.3), Inches(0.06), Inches(8.5), Inches(0.3)).text_frame
    p = tf.paragraphs[0]; run = p.add_run(); run.text = 'Amdocs · LLA Managed Services · Digital COE Gen AI Team'
    run.font.name = 'Segoe UI'; run.font.size = Pt(10); run.font.color.rgb = WHITE
    tf2 = slide.shapes.add_textbox(Inches(8.8), Inches(0.06), Inches(4.2), Inches(0.3)).text_frame
    p2 = tf2.paragraphs[0]; p2.alignment = PP_ALIGN.RIGHT
    r2 = p2.add_run(); r2.text = right_text
    r2.font.name = 'Segoe UI'; r2.font.size = Pt(10); r2.font.color.rgb = WHITE

def add_title(slide, kicker, title, subtitle):
    k = slide.shapes.add_textbox(Inches(0.6), Inches(0.6), Inches(5), Inches(0.3)).text_frame
    p = k.paragraphs[0]; r = p.add_run(); r.text = kicker.upper(); r.font.name='Segoe UI'; r.font.bold=True; r.font.size=Pt(10); r.font.color.rgb = TEAL
    t = slide.shapes.add_textbox(Inches(0.6), Inches(0.9), Inches(12.1), Inches(0.8)).text_frame
    p = t.paragraphs[0]; r = p.add_run(); r.text = title; r.font.name='Segoe UI'; r.font.bold=True; r.font.size=Pt(34); r.font.color.rgb = HEADER
    s = slide.shapes.add_textbox(Inches(0.6), Inches(1.65), Inches(12.0), Inches(0.7)).text_frame
    p = s.paragraphs[0]; r = p.add_run(); r.text = subtitle; r.font.name='Segoe UI'; r.font.size=Pt(16); r.font.color.rgb = MUTED

# Slide 1
slide = prs.slides.add_slide(prs.slide_layouts[6])
slide.background.fill.solid(); slide.background.fill.fore_color.rgb = BG
add_header(slide, 'KPI / SLA Reporting Tool · March 2026')
add_title(slide, 'Executive overview', 'KPI / SLA Governance Tool', 'Single pane of glass for SLA and KPI performance from production data.')

benefits = [
    'Time savings: eliminates ~10–12 hours/week of manual consolidation.',
    'Near real-time view from production databases without spreadsheet lag.',
    'Single source of truth across MGS, customer business, and leadership.',
    'Automated SLA/KPI recalculation as operational data changes.',
    'Executive-ready exports: HD charts, CSV, print/PDF.',
    'Proactive signals via color-coded risk indicators.',
    'Scalable modular design for new KPIs, markets, and business units.'
]
y = 2.4
for i, b in enumerate(benefits):
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.7), Inches(y), Inches(12.0), Inches(0.52))
    box.fill.solid(); box.fill.fore_color.rgb = WHITE
    box.line.color.rgb = RGBColor(203,213,225)
    tf = box.text_frame; tf.clear(); p = tf.paragraphs[0]
    r = p.add_run(); r.text = '✓  ' + b
    r.font.name='Segoe UI'; r.font.size=Pt(14); r.font.color.rgb=TEXT
    y += 0.58

# Slide 2
slide = prs.slides.add_slide(prs.slide_layouts[6])
slide.background.fill.solid(); slide.background.fill.fore_color.rgb = BG
add_header(slide, 'KPI / SLA Reporting Tool · Confidential')
add_title(slide, 'Overview of the tool', 'KPIs tracked - definitions, targets and domains', 'Twelve governed metrics across infrastructure, billing, operations, incidents, PCAT/Limeware, and governance.')

rows = [
    ('1','System Availability (App & Infra)','99.5%','Infrastructure'),
    ('2','Payment Success Rate','99.5%','Billing'),
    ('3','Order Fallout Rate','< 1%','Operations'),
    ('4','Bill Cycle (M20-DC / M01-ANU)','100%','Billing'),
    ('5','Correct Invoices','93%','Billing'),
    ('6','Recharges Processing (CBOL & Others)','99.5%','Recharges'),
    ('7','Journals Delivery (Feed/DB Reconciliation)','100%','JNL / Revenue'),
    ('8','Preliminary RCA Delivery','24 hours','Incident'),
    ('9','Final RCA Delivery','7 business days','Incident'),
    ('10','Incident Escalation on Time','< 60 mins','Incident'),
    ('11','App Config Management (PCAT)','90%','PCAT / Limeware'),
    ('12','Governance - Reporting & Meetings','100%','Governance'),
]
shape = slide.shapes.add_table(len(rows)+1, 4, Inches(0.55), Inches(2.3), Inches(12.25), Inches(4.85))
table = shape.table
table.columns[0].width = Inches(0.7)
table.columns[1].width = Inches(7.0)
table.columns[2].width = Inches(1.5)
table.columns[3].width = Inches(3.0)
headers = ['#','KPI','SLA target','Domain']
for c,h in enumerate(headers):
    cell = table.cell(0,c); cell.text = h
    cell.fill.solid(); cell.fill.fore_color.rgb = HEADER
    p = cell.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.CENTER if c==0 else PP_ALIGN.LEFT
    for r in p.runs:
        r.font.name='Segoe UI'; r.font.size=Pt(12); r.font.bold=True; r.font.color.rgb=WHITE
for i,row in enumerate(rows, start=1):
    for c,v in enumerate(row):
        cell = table.cell(i,c); cell.text = v
        p = cell.text_frame.paragraphs[0]
        for rr in p.runs:
            rr.font.name='Segoe UI'; rr.font.size=Pt(11); rr.font.color.rgb=TEXT

# Slide 3
slide = prs.slides.add_slide(prs.slide_layouts[6])
slide.background.fill.solid(); slide.background.fill.fore_color.rgb = BG
add_header(slide, 'KPI / SLA Reporting Tool · Architecture')
add_title(slide, 'Architecture and functionality', 'Modular design, clear data path, leadership-ready outputs', 'Next.js API routes, reusable data modules, Oracle + optional JSON stores.')

left = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.6), Inches(2.25), Inches(6.2), Inches(4.7))
left.fill.solid(); left.fill.fore_color.rgb = WHITE; left.line.color.rgb = RGBColor(203,213,225)
ltf = left.text_frame; ltf.clear()
steps = [
    'Browser UI (Dashboard, KPI pages, Reports, Analytics)',
    'Next.js API routes',
    'Query layer (lib/db) and shared KPI definitions',
    'Oracle production data + optional JSON stores'
]
for idx, s in enumerate(steps):
    p = ltf.paragraphs[0] if idx == 0 else ltf.add_paragraph()
    p.text = ('Architecture and data flow\n' if idx==0 else '') + ('\n- ' + s if idx==0 else '- ' + s)
    p.level = 0
    for rr in p.runs:
        rr.font.name='Segoe UI'; rr.font.size=Pt(14 if idx==0 else 13); rr.font.color.rgb = ACCENT if idx==0 else TEXT; rr.font.bold = idx==0

right = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.95), Inches(2.25), Inches(5.8), Inches(4.7))
right.fill.solid(); right.fill.fore_color.rgb = WHITE; right.line.color.rgb = RGBColor(203,213,225)
rtf = right.text_frame; rtf.clear()
items = [
    'Key features',
    'Executive dashboard with weighted KPI portfolio view',
    'Per-KPI drill-down with trends and thresholds',
    'Reports: weekly executive, monthly performance, fallout, pending orders',
    'Exports: HD charts, CSV, print/PDF',
    'Definitions catalog aligned to customer SLA language'
]
for idx, it in enumerate(items):
    p = rtf.paragraphs[0] if idx==0 else rtf.add_paragraph()
    p.text = it if idx==0 else '- ' + it
    for rr in p.runs:
        rr.font.name='Segoe UI'; rr.font.size=Pt(14 if idx==0 else 12.5); rr.font.bold=idx==0; rr.font.color.rgb = ACCENT if idx==0 else TEXT

# Slide 4
slide = prs.slides.add_slide(prs.slide_layouts[6])
slide.background.fill.solid(); slide.background.fill.fore_color.rgb = BG
add_header(slide, 'KPI / SLA Reporting Tool · Roadmap and vision')
add_title(slide, 'Impact, roadmap and future vision', 'SLA/KPI benefits, phased rollout, and AI horizon', 'Connect operational metrics to outcomes, scale deliberately, then layer intelligence.')

cards = [
    ('Efficiency', 'About 10-12 hours/week saved, faster data-to-decision cycles, less manual reconciliation.'),
    ('Compliance', 'Consistent SLA language, governed definitions, and audit-friendly reporting outputs.'),
    ('Customer satisfaction', 'Earlier visibility on billing, payments and incidents to reduce surprises in QBRs.'),
]
x = 0.6
for t,b in cards:
    sh = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(2.25), Inches(4.15), Inches(1.25))
    sh.fill.solid(); sh.fill.fore_color.rgb=WHITE; sh.line.color.rgb=RGBColor(203,213,225)
    tf = sh.text_frame; tf.clear()
    p=tf.paragraphs[0]; p.text=t
    for rr in p.runs: rr.font.name='Segoe UI'; rr.font.bold=True; rr.font.size=Pt(15); rr.font.color.rgb=HEADER
    p2=tf.add_paragraph(); p2.text=b
    for rr in p2.runs: rr.font.name='Segoe UI'; rr.font.size=Pt(11.5); rr.font.color.rgb=MUTED
    x += 4.28

road = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.6), Inches(3.7), Inches(12.15), Inches(2.2))
road.fill.solid(); road.fill.fore_color.rgb=WHITE; road.line.color.rgb=RGBColor(203,213,225)
rt = road.text_frame; rt.clear()
phase_lines = [
    'Phase 1 (Complete): Customer demo, Optima management review, MGS enablement.',
    'Phase 2 (Q2 2026): Rollout to other Optima MGS accounts; replication server setup; infra sizing and cost estimate.',
    'Phase 3 (Q3 2026): Broader business-user access feasibility + AI use cases (pattern detection, anomaly detection).',
    'Challenge note: current solution runs on production DB in controlled access model; Phase 2 reporting tier mitigates risk.'
]
for i, line in enumerate(phase_lines):
    p = rt.paragraphs[0] if i==0 else rt.add_paragraph(); p.text='- ' + line
    for rr in p.runs:
        rr.font.name='Segoe UI'; rr.font.size=Pt(13); rr.font.color.rgb=TEXT

output = r'C:\Users\babbars\Desktop\Cursor AI Tutorial\KPI-SLA Reporting Tool\executive-presentation\KPI-SLA-Executive-4Slides.pptx'
prs.save(output)
print(output)
