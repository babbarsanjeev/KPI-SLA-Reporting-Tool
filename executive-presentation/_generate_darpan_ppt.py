"""
Darpan - KPI & SLA Performance Tool
Executive Presentation Generator
Digital COE Gen AI Team - Amdocs
"""
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
import os

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

BG      = RGBColor(238, 242, 249)
HEADER  = RGBColor(30, 27, 75)
TEXT    = RGBColor(15, 23, 42)
MUTED   = RGBColor(71, 85, 105)
ACCENT  = RGBColor(91, 33, 182)
TEAL    = RGBColor(13, 148, 136)
WHITE   = RGBColor(255, 255, 255)
LIGHT_B = RGBColor(219, 234, 254)
LIGHT_T = RGBColor(204, 251, 241)
LIGHT_V = RGBColor(237, 233, 254)
GREEN   = RGBColor(22, 163, 74)
AMBER   = RGBColor(217, 119, 6)

def add_header(slide, right_text):
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, Inches(0.42))
    bar.fill.solid(); bar.fill.fore_color.rgb = HEADER
    bar.line.fill.background()
    tf = slide.shapes.add_textbox(Inches(0.3), Inches(0.06), Inches(8.5), Inches(0.3)).text_frame
    p = tf.paragraphs[0]; run = p.add_run()
    run.text = 'Amdocs \u00b7 LLA Managed Services \u00b7 Digital COE Gen AI Team'
    run.font.name = 'Segoe UI'; run.font.size = Pt(10); run.font.color.rgb = WHITE
    tf2 = slide.shapes.add_textbox(Inches(8.8), Inches(0.06), Inches(4.2), Inches(0.3)).text_frame
    p2 = tf2.paragraphs[0]; p2.alignment = PP_ALIGN.RIGHT
    r2 = p2.add_run(); r2.text = right_text
    r2.font.name = 'Segoe UI'; r2.font.size = Pt(10); r2.font.color.rgb = WHITE

def add_title(slide, kicker, title, subtitle):
    k = slide.shapes.add_textbox(Inches(0.6), Inches(0.6), Inches(5), Inches(0.3)).text_frame
    p = k.paragraphs[0]; r = p.add_run(); r.text = kicker.upper()
    r.font.name = 'Segoe UI'; r.font.bold = True; r.font.size = Pt(10); r.font.color.rgb = TEAL

    t = slide.shapes.add_textbox(Inches(0.6), Inches(0.9), Inches(12.1), Inches(0.8)).text_frame
    p = t.paragraphs[0]; r = p.add_run(); r.text = title
    r.font.name = 'Segoe UI'; r.font.bold = True; r.font.size = Pt(34); r.font.color.rgb = HEADER

    s = slide.shapes.add_textbox(Inches(0.6), Inches(1.65), Inches(12.0), Inches(0.7)).text_frame
    p = s.paragraphs[0]; r = p.add_run(); r.text = subtitle
    r.font.name = 'Segoe UI'; r.font.size = Pt(16); r.font.color.rgb = MUTED

def add_benefit_card(slide, x, y, w, h, title_text, body_text, border_color=None):
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    box.fill.solid(); box.fill.fore_color.rgb = WHITE
    box.line.color.rgb = RGBColor(203, 213, 225)
    if border_color:
        box.line.color.rgb = border_color
    tf = box.text_frame; tf.word_wrap = True
    tf.margin_left = Inches(0.15); tf.margin_right = Inches(0.15)
    tf.margin_top = Inches(0.1); tf.margin_bottom = Inches(0.08)
    p = tf.paragraphs[0]
    r = p.add_run(); r.text = title_text
    r.font.name = 'Segoe UI'; r.font.bold = True; r.font.size = Pt(13); r.font.color.rgb = HEADER
    p2 = tf.add_paragraph()
    r2 = p2.add_run(); r2.text = body_text
    r2.font.name = 'Segoe UI'; r2.font.size = Pt(11.5); r2.font.color.rgb = TEXT

def add_arch_box(slide, x, y, w, h, text, is_db=False, is_security=False):
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    if is_security:
        box.fill.solid(); box.fill.fore_color.rgb = RGBColor(254, 243, 199)
        box.line.color.rgb = RGBColor(245, 158, 11)
        box.line.width = Pt(2)
    elif is_db:
        box.fill.solid(); box.fill.fore_color.rgb = LIGHT_T
        box.line.color.rgb = RGBColor(45, 212, 191)
        box.line.width = Pt(2)
    else:
        box.fill.solid(); box.fill.fore_color.rgb = LIGHT_V
        box.line.color.rgb = RGBColor(167, 139, 250)
        box.line.width = Pt(2)
    tf = box.text_frame; tf.word_wrap = True
    tf.margin_left = Inches(0.08); tf.margin_right = Inches(0.08)
    tf.margin_top = Inches(0.05); tf.margin_bottom = Inches(0.05)
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = text
    r.font.name = 'Segoe UI'; r.font.bold = True; r.font.size = Pt(11)
    if is_security:
        r.font.color.rgb = RGBColor(120, 53, 15)
    elif is_db:
        r.font.color.rgb = RGBColor(17, 94, 89)
    else:
        r.font.color.rgb = RGBColor(76, 29, 149)

def add_arrow_text(slide, x, y, text):
    tf = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(1), Inches(0.3)).text_frame
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = text
    r.font.name = 'Segoe UI'; r.font.bold = True; r.font.size = Pt(12); r.font.color.rgb = MUTED


# ============================================================================
# SLIDE 1: Executive Overview
# ============================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
slide.background.fill.solid(); slide.background.fill.fore_color.rgb = BG
add_header(slide, 'Darpan \u2014 KPI & SLA Performance Tool \u00b7 April 2026')
add_title(slide, 'Executive overview',
          'Darpan \u2014 KPI & SLA Performance Tool',
          'Single pane of glass for SLA and KPI performance \u2014 Fed from production data, views for MGS, Customer business and Leadership consumption.')

benefits = [
    ('\u2713  Time savings',
     'Eliminates roughly 10\u201312 hours/week of manual Excel and PowerPoint consolidation.'),
    ('\u2713  Near real-time view',
     'Daily SLA/KPI tracking from production databases, without batch spreadsheet refresh.'),
    ('\u2713  Single source of truth',
     'One governed dataset: no reconciliation wars and no version drift across teams.'),
    ('\u2713  Automated calculation',
     'SLA/KPI values recalculate automatically as operational data changes.'),
    ('\u2713  Executive-ready reports',
     'Steering-ready outputs: HD charts, CSV export, print/PDF for management packs.'),
    ('\u2713  Proactive signals',
     'Color-coded indicators surface KPIs that need attention before SLA breach.'),
    ('\u2713  Security compliance',
     'Windows DPAPI vault encrypts all database credentials; secrets never stored in source code or plain text.'),
    ('\u2713  Scalable by design',
     'Modular architecture: add new KPIs, markets, or business units without rebuilding the platform.'),
]

cols = 3
y_start = 2.35
card_h = 0.68
gap_y = 0.04
card_w = 3.95
gap_x = 0.1
x_start = 0.6

for i, (title, body) in enumerate(benefits):
    if i < 6:
        row = i // cols
        col = i % cols
        x = x_start + col * (card_w + gap_x)
        y = y_start + row * (card_h + gap_y)
        add_benefit_card(slide, x, y, card_w, card_h, title, body)
    elif i == 6:
        y = y_start + 2 * (card_h + gap_y)
        add_benefit_card(slide, x_start, y, (card_w * 2) + gap_x, card_h, title, body,
                         border_color=RGBColor(245, 158, 11))
    elif i == 7:
        y = y_start + 2 * (card_h + gap_y)
        add_benefit_card(slide, x_start + (card_w * 2) + (gap_x * 2), y,
                         card_w, card_h, title, body,
                         border_color=RGBColor(196, 181, 253))

# Wide bottom card
y_bottom = y_start + 3 * (card_h + gap_y)
full_w = (card_w * 3) + (gap_x * 2)
bottom_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,
    Inches(x_start), Inches(y_bottom), Inches(full_w), Inches(0.55))
bottom_box.fill.solid(); bottom_box.fill.fore_color.rgb = RGBColor(250, 245, 255)
bottom_box.line.color.rgb = RGBColor(196, 181, 253)
btf = bottom_box.text_frame; btf.word_wrap = True
btf.margin_left = Inches(0.15); btf.margin_top = Inches(0.06)
bp = btf.paragraphs[0]
br = bp.add_run()
br.text = 'Developed by Digital COE Gen AI Team using Cursor AI-accelerated engineering \u2014 demonstrating AI-assisted development velocity.'
br.font.name = 'Segoe UI'; br.font.size = Pt(12); br.font.color.rgb = ACCENT; br.font.italic = True


# ============================================================================
# SLIDE 2: KPIs Tracked
# ============================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
slide.background.fill.solid(); slide.background.fill.fore_color.rgb = BG
add_header(slide, 'Darpan \u2014 KPI & SLA Performance Tool \u00b7 Confidential')
add_title(slide, 'Overview of the tool',
          'KPIs tracked \u2014 definitions, targets & domains',
          'Twelve governed metrics across infrastructure, billing, operations, incidents, PCAT/Limeware, and governance.')

rows_data = [
    ('#', 'KPI', 'SLA Target', 'Domain'),
    ('1', 'System Availability (App & Infra)', '99.5%', 'Infrastructure'),
    ('2', 'Payment Success Rate', '99.5%', 'Billing'),
    ('3', 'Order Fallout Rate', '< 1%', 'Operations'),
    ('4', 'Bill Cycle (M20-DC / M01-ANU)', '100%', 'Billing'),
    ('5', 'Correct Invoices', '93%', 'Billing'),
    ('6', 'Recharges Processing (CBOL & Others)', '99.5%', 'Recharges'),
    ('7', 'Journals Delivery (Feed/DB Recon)', '100%', 'JNL / Revenue'),
    ('8', 'Preliminary RCA Delivery', '24 hours', 'Incident'),
    ('9', 'Final RCA Delivery', '7 business days', 'Incident'),
    ('10', 'Incident Escalation on Time', '< 60 mins', 'Incident'),
    ('11', 'App Config Management (PCAT)', '90%', 'PCAT / Limeware'),
    ('12', 'Governance \u2014 Reporting & Meetings', '100%', 'Governance'),
]

shape = slide.shapes.add_table(len(rows_data), 4, Inches(0.55), Inches(2.3), Inches(12.25), Inches(4.85))
table = shape.table
table.columns[0].width = Inches(0.7)
table.columns[1].width = Inches(7.0)
table.columns[2].width = Inches(1.8)
table.columns[3].width = Inches(2.75)

for i, row in enumerate(rows_data):
    for c, v in enumerate(row):
        cell = table.cell(i, c); cell.text = v
        p = cell.text_frame.paragraphs[0]
        for rr in p.runs:
            rr.font.name = 'Segoe UI'
            if i == 0:
                rr.font.size = Pt(11); rr.font.bold = True; rr.font.color.rgb = WHITE
                cell.fill.solid(); cell.fill.fore_color.rgb = HEADER
            else:
                rr.font.size = Pt(11); rr.font.color.rgb = TEXT
                if c == 1:
                    rr.font.bold = True
                if i % 2 == 0:
                    cell.fill.solid(); cell.fill.fore_color.rgb = RGBColor(248, 250, 252)


# ============================================================================
# SLIDE 3: Architecture & Functionality
# ============================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
slide.background.fill.solid(); slide.background.fill.fore_color.rgb = BG
add_header(slide, 'Darpan \u2014 KPI & SLA Performance Tool \u00b7 Architecture')
add_title(slide, 'Architecture & functionality',
          'Modular design, secure data path, leadership-ready outputs',
          'Next.js with dedicated API routes, DPAPI-secured credentials, reusable data-access modules \u2014 scalable to new KPIs and markets.')

# LEFT PANEL: Architecture
left = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,
    Inches(0.6), Inches(2.25), Inches(6.2), Inches(5.0))
left.fill.solid(); left.fill.fore_color.rgb = WHITE
left.line.color.rgb = RGBColor(203, 213, 225)

ltf = left.text_frame; ltf.clear()
p = ltf.paragraphs[0]; r = p.add_run(); r.text = 'ARCHITECTURE & DATA FLOW'
r.font.name = 'Segoe UI'; r.font.bold = True; r.font.size = Pt(11); r.font.color.rgb = ACCENT

# Architecture boxes
add_arch_box(slide, 1.0, 2.85, 5.4, 0.4,
             'Browser UI \u2014 Dashboard, KPI Pages, Reports, Analytics')

add_arrow_text(slide, 3.2, 3.28, '\u25bc  HTTPS / JSON')

add_arch_box(slide, 1.0, 3.55, 2.6, 0.4, 'Next.js API Routes')
add_arch_box(slide, 3.8, 3.55, 2.6, 0.4, 'Auth & Session Layer')

add_arrow_text(slide, 3.2, 3.98, '\u25bc')

add_arch_box(slide, 1.0, 4.25, 2.6, 0.4, 'Query Layer (lib/db)')
add_arch_box(slide, 3.8, 4.25, 2.6, 0.4, 'KPI Definitions \u00b7 Shared Types')

add_arrow_text(slide, 3.2, 4.68, '\u25bc')

# VAULT/SECURITY ROW
add_arch_box(slide, 1.0, 4.95, 5.4, 0.45,
             '\U0001f512 DPAPI Vault (vault-init.ps1 \u2192 kpi-vault.dat \u2192 get-secret.ps1)',
             is_security=True)

add_arrow_text(slide, 3.2, 5.42, '\u25bc  Decrypted env vars at runtime')

add_arch_box(slide, 1.0, 5.7, 2.6, 0.4, 'Oracle PROD (CUST, CTLG)', is_db=True)
add_arch_box(slide, 3.8, 5.7, 2.6, 0.4, 'JSON Stores (RCA, Gov)', is_db=True)

# Footer note
foot = slide.shapes.add_textbox(Inches(0.85), Inches(6.2), Inches(5.7), Inches(0.6)).text_frame
foot.word_wrap = True
fp = foot.paragraphs[0]
fr = fp.add_run()
fr.text = 'Modularity: add a query module, route, and page per new KPI. Security: Windows DPAPI ensures credentials are encrypted at rest and injected only at runtime.'
fr.font.name = 'Segoe UI'; fr.font.size = Pt(10); fr.font.color.rgb = MUTED

# RIGHT PANEL: Key Features
right = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,
    Inches(6.95), Inches(2.25), Inches(5.8), Inches(5.0))
right.fill.solid(); right.fill.fore_color.rgb = WHITE
right.line.color.rgb = RGBColor(203, 213, 225)

rtf = right.text_frame; rtf.word_wrap = True
rtf.margin_left = Inches(0.15); rtf.margin_right = Inches(0.15)
rtf.margin_top = Inches(0.12)
rtf.clear()

features_title = rtf.paragraphs[0]
ftr = features_title.add_run(); ftr.text = 'KEY FEATURES (HIGH LEVEL)'
ftr.font.name = 'Segoe UI'; ftr.font.bold = True; ftr.font.size = Pt(11); ftr.font.color.rgb = ACCENT

features = [
    'Executive dashboard with weighted portfolio view and category filters',
    'Per-KPI drill-down with trends, tables, and thresholds',
    'Reports: weekly executive, executive summary, monthly performance, fallout, pending orders, markets, bill cycle',
    'Exports: HD chart capture, CSV, print/PDF for management packs',
    'Definitions catalog aligned to customer SLA language',
    'Light/dark theme support for presentation flexibility',
    'DPAPI credential vault \u2014 no hardcoded secrets in source code',
    'Secure launch wrappers (start-kpi.cmd, start-backend.cmd) inject secrets at runtime only',
]

for feat in features:
    fp = rtf.add_paragraph(); fp.space_before = Pt(4)
    fr = fp.add_run(); fr.text = '\u2022  ' + feat
    fr.font.name = 'Segoe UI'; fr.font.size = Pt(11.5); fr.font.color.rgb = TEXT

# Security highlight box in right panel
sec_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,
    Inches(7.15), Inches(6.05), Inches(5.4), Inches(0.7))
sec_box.fill.solid(); sec_box.fill.fore_color.rgb = RGBColor(254, 243, 199)
sec_box.line.color.rgb = RGBColor(245, 158, 11)
stf = sec_box.text_frame; stf.word_wrap = True
stf.margin_left = Inches(0.12); stf.margin_top = Inches(0.06)
sp = stf.paragraphs[0]
sr = sp.add_run(); sr.text = '\U0001f6e1\ufe0f Security: '
sr.font.name = 'Segoe UI'; sr.font.bold = True; sr.font.size = Pt(10.5); sr.font.color.rgb = RGBColor(120, 53, 15)
sr2 = sp.add_run()
sr2.text = 'vault-init.ps1 captures credentials once, encrypts via Windows DPAPI into kpi-vault.dat. Launcher scripts decrypt at runtime into process env vars. Zero secrets in code or on disk.'
sr2.font.name = 'Segoe UI'; sr2.font.size = Pt(10); sr2.font.color.rgb = RGBColor(120, 53, 15)


# ============================================================================
# SLIDE 4: Impact, Roadmap & Vision
# ============================================================================
slide = prs.slides.add_slide(prs.slide_layouts[6])
slide.background.fill.solid(); slide.background.fill.fore_color.rgb = BG
add_header(slide, 'Darpan \u2014 KPI & SLA Performance Tool \u00b7 Roadmap & Vision')
add_title(slide, 'Impact \u00b7 roadmap \u00b7 future vision',
          'SLA/KPI benefits, phased rollout, and AI horizon',
          'Connect operational metrics to outcomes; scale deliberately; then layer intelligence.')

# Benefit cards row
benefit_cards = [
    ('Efficiency', 'About 10\u201312 hours/week saved; faster data-to-decision cycles; far less manual reconciliation.'),
    ('Compliance', 'Documented targets and definitions, DPAPI-secured credentials, audit-friendly exports, one consistent SLA status language.'),
    ('Customer satisfaction', 'Earlier visibility on billing, payments, and incident discipline \u2014 fewer surprises in customer QBRs.'),
]

card_w_b = 4.0
x_b = 0.6
for i, (title, body) in enumerate(benefit_cards):
    bx = x_b + i * (card_w_b + 0.1)
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(bx), Inches(2.3), Inches(card_w_b), Inches(0.95))
    box.fill.solid(); box.fill.fore_color.rgb = WHITE
    box.line.color.rgb = RGBColor(203, 213, 225)
    btf = box.text_frame; btf.word_wrap = True
    btf.margin_left = Inches(0.12); btf.margin_right = Inches(0.12)
    btf.margin_top = Inches(0.08)
    bp = btf.paragraphs[0]
    br1 = bp.add_run(); br1.text = title
    br1.font.name = 'Segoe UI'; br1.font.bold = True; br1.font.size = Pt(14); br1.font.color.rgb = HEADER
    bp2 = btf.add_paragraph(); bp2.space_before = Pt(3)
    br2 = bp2.add_run(); br2.text = body
    br2.font.name = 'Segoe UI'; br2.font.size = Pt(11.5); br2.font.color.rgb = MUTED

# Phase cards
phases = [
    ('Phase 1 \u2014 Complete', 'STAKEHOLDER VALIDATION + SECURITY', [
        'Demo delivered to Customer',
        'Review with Optima Management',
        'Enablement for Optima MGS Team',
        'DPAPI Vault implementation \u2014 security compliance for production DB credentials',
        '"Darpan" branding \u2014 tool identity, logo, and theming',
    ]),
    ('Phase 2 \u2014 Scale', 'Q2\'2026 \u00b7 DEPENDENCY: LLA APPROVALS & HW', [
        'Extend to other Optima MGS accounts',
        'Replication server requirements (non-PROD reporting tier)',
        'Effort and cost estimate \u2014 infrastructure, storage, CPU, licenses',
    ]),
    ('Phase 3 \u2014 Broaden & Innovate', 'Q3\'2026', [
        'Feasibility of extending access to business users (governed self-service)',
        'Explore longer-term AI enhancements after replication server',
        'Pattern Detection: recurring trends in customer and operational data',
        'Anomaly Detection: flags unusual deviations for early alerts',
    ]),
]

phase_colors = [RGBColor(109, 40, 217), TEAL, RGBColor(124, 58, 237)]
phase_w = 4.0
for i, (title, when, items) in enumerate(phases):
    px = 0.6 + i * (phase_w + 0.1)
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(px), Inches(3.5), Inches(phase_w), Inches(2.5))
    box.fill.solid(); box.fill.fore_color.rgb = WHITE
    box.line.color.rgb = RGBColor(203, 213, 225)

    # Top accent bar
    accent_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE,
        Inches(px), Inches(3.5), Inches(phase_w), Inches(0.06))
    accent_bar.fill.solid(); accent_bar.fill.fore_color.rgb = phase_colors[i]
    accent_bar.line.fill.background()

    ptf = box.text_frame; ptf.word_wrap = True
    ptf.margin_left = Inches(0.12); ptf.margin_right = Inches(0.12)
    ptf.margin_top = Inches(0.12)

    pp = ptf.paragraphs[0]
    pr = pp.add_run(); pr.text = title
    pr.font.name = 'Segoe UI'; pr.font.bold = True; pr.font.size = Pt(13); pr.font.color.rgb = HEADER

    pp2 = ptf.add_paragraph(); pp2.space_before = Pt(2)
    pr2 = pp2.add_run(); pr2.text = when
    pr2.font.name = 'Segoe UI'; pr2.font.bold = True; pr2.font.size = Pt(9); pr2.font.color.rgb = ACCENT

    for item in items:
        pp3 = ptf.add_paragraph(); pp3.space_before = Pt(3)
        pr3 = pp3.add_run(); pr3.text = '\u2022  ' + item
        pr3.font.name = 'Segoe UI'; pr3.font.size = Pt(11); pr3.font.color.rgb = MUTED

# Vision band
vision = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,
    Inches(0.6), Inches(6.15), Inches(12.15), Inches(0.55))
vision.fill.solid(); vision.fill.fore_color.rgb = RGBColor(250, 245, 255)
vision.line.color.rgb = RGBColor(196, 181, 253)
vtf = vision.text_frame; vtf.word_wrap = True
vtf.margin_left = Inches(0.15); vtf.margin_top = Inches(0.06)
vp = vtf.paragraphs[0]
vr = vp.add_run()
vr.text = 'Future Vision:  '
vr.font.name = 'Segoe UI'; vr.font.bold = True; vr.font.size = Pt(10.5); vr.font.color.rgb = HEADER
vr2 = vp.add_run()
vr2.text = 'Recurring payment failure detection  \u00b7  Recharge channel performance  \u00b7  Cross-KPI anomaly radar  \u00b7  Guided root-cause hints'
vr2.font.name = 'Segoe UI'; vr2.font.size = Pt(10.5); vr2.font.color.rgb = ACCENT

# Timeline bar
tl_labels = [
    ('Phase 1', 'Q1 2026 \u00b7 done', RGBColor(76, 29, 149)),
    ('Phase 2', 'Q2\'2026 \u00b7 scale + replication', TEAL),
    ('Phase 3', 'Q3\'2026 \u00b7 broaden + AI', RGBColor(124, 58, 237)),
]
tl_w = 4.0
for i, (label, caption, color) in enumerate(tl_labels):
    tx = 0.6 + i * (tl_w + 0.07)
    tl_seg = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(tx), Inches(6.82), Inches(tl_w), Inches(0.42))
    tl_seg.fill.solid(); tl_seg.fill.fore_color.rgb = color
    tl_seg.line.fill.background()
    ttf = tl_seg.text_frame
    ttf.margin_top = Inches(0.02)
    tp = ttf.paragraphs[0]; tp.alignment = PP_ALIGN.CENTER
    tr1 = tp.add_run(); tr1.text = label + '  '
    tr1.font.name = 'Segoe UI'; tr1.font.bold = True; tr1.font.size = Pt(10); tr1.font.color.rgb = WHITE
    tr2 = tp.add_run(); tr2.text = caption
    tr2.font.name = 'Segoe UI'; tr2.font.size = Pt(8.5); tr2.font.color.rgb = RGBColor(226, 232, 240)

# Challenge note
cn_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,
    Inches(0.6), Inches(6.82), Inches(0), Inches(0))

# Save
output = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'Darpan -KPI-SLA-Tool.pptx')
prs.save(output)
print(f'Saved: {output}')
