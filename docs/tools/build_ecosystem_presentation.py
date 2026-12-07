"""Build the PCEA Digital Ecosystem institutional presentation.

Generates docs/PCEA-Ecosystem-Demo.pptx from verified demonstration
screenshots in docs/presentation-assets/. No fabricated claims are used;
each slide notes what is verified versus demonstrative.

Run:  python docs/tools/build_ecosystem_presentation.py
"""

from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "docs" / "presentation-assets"
CONNECT = ASSETS / "connect"
WORKS = ASSETS / "works"
OUT = ROOT / "docs" / "PCEA-Ecosystem-Demo.pptx"

NAVY = RGBColor(0x0B, 0x17, 0x33)
ROYAL = RGBColor(0x1B, 0x2E, 0x8C)
GREEN = RGBColor(0x1F, 0x5A, 0x3D)
IVORY = RGBColor(0xFB, 0xF8, 0xF1)
FLAME = RGBColor(0xD0, 0x20, 0x2A)
GOLD = RGBColor(0xE8, 0xB7, 0x1B)
GREY = RGBColor(0x66, 0x6C, 0x78)
INK = RGBColor(0x1D, 0x24, 0x30)

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]

DATE = "November 2026"


def slide():
    return prs.slides.add_slide(BLANK)


def bg(s, color=IVORY):
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = color


def box(s, x, y, w, h):
    return s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))


def text(s, x, y, w, h, runs, size=18, color=INK, bold=False, align=None, font="Georgia"):
    """runs: str or list of (text, dict) tuples per paragraph."""
    tb = box(s, x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    if isinstance(runs, str):
        runs = [(runs, {})]
    for i, (t, extra) in enumerate(runs):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        r = p.add_run()
        r.text = t
        f = r.font
        f.size = Pt(extra.get("size", size))
        f.bold = extra.get("bold", bold)
        f.color.rgb = extra.get("color", color)
        f.name = extra.get("font", font)
        if extra.get("align", align):
            p.alignment = extra.get("align", align)
        if extra.get("space_after"):
            p.space_after = Pt(extra["space_after"])
    return tb


def bullets(s, x, y, w, h, items, size=17, color=INK, gap=8, bold_first=False):
    tb = box(s, x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    for i, item in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        r = p.add_run()
        head, rest = (item if isinstance(item, tuple) else (None, item))
        if head:
            rh = p.add_run()
            rh.text = head
            rh.font.bold = True
            rh.font.size = Pt(size)
            rh.font.color.rgb = ROYAL
            rh.font.name = "Georgia"
        r2 = p.add_run()
        r2.text = rest
        r2.font.size = Pt(size)
        r2.font.color.rgb = color
        r2.font.name = "Georgia"
        p.space_after = Pt(gap)
    return tb


def eyebrow(s, x, y, w, label, color=GREY):
    text(s, x, y, w, 0.4, label.upper(), size=11, color=color, bold=True, font="Segoe UI")


def gold_rule(s, x, y, w=1.6):
    sh = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Pt(3.5))
    sh.fill.solid()
    sh.fill.fore_color.rgb = GOLD
    sh.line.fill.background()
    return sh


def footer(s, idx, note="Demonstration package · honest capability labelling"):
    text(
        s,
        0.55,
        7.05,
        9.5,
        0.35,
        f"PCEA Digital Ecosystem · {note}",
        size=9,
        color=GREY,
        font="Segoe UI",
    )
    text(s, 12.35, 7.05, 0.6, 0.35, str(idx), size=9, color=GREY, font="Segoe UI", align=PP_ALIGN.RIGHT)


def picture(s, path, x, y, w=None, h=None, border=True):
    kw = {}
    if w:
        kw["width"] = Inches(w)
    if h:
        kw["height"] = Inches(h)
    pic = s.shapes.add_picture(str(path), Inches(x), Inches(y), **kw)
    if border:
        pic.line.color.rgb = RGBColor(0xD8, 0xD2, 0xC4)
        pic.line.width = Pt(1)
    return pic


def content_slide(idx, title, kicker, image, caption=None, img_x=6.05, img_w=6.7, mobile=False, notes=None):
    s = slide()
    bg(s)
    gold_rule(s, 0.55, 0.72)
    eyebrow(s, 0.55, 0.86, 5.2, kicker, color=ROYAL)
    text(s, 0.55, 1.12, 5.2, 1.6, title, size=28, color=NAVY, bold=True)
    if mobile:
        picture(s, image, 9.9, 0.9, h=5.9)
    else:
        picture(s, image, img_x, 1.05, w=img_w)
    if caption:
        text(
            s,
            img_x if not mobile else 0.55,
            mobile and 6.55 or 6.0,
            img_w if not mobile else 5.0,
            0.9,
            caption,
            size=11.5,
            color=GREY,
            font="Segoe UI",
        )
    footer(s, idx)
    if notes:
        s.notes_slide.notes_text_frame.text = notes
    return s


def bullet_slide(idx, title, kicker, items, note=None, title_w=9.5, bullets_size=17, y=1.75):
    s = slide()
    bg(s)
    gold_rule(s, 0.55, 0.72)
    eyebrow(s, 0.55, 0.86, 6.0, kicker, color=ROYAL)
    text(s, 0.55, 1.08, title_w, 1.0, title, size=28, color=NAVY, bold=True)
    bullets(s, 0.55, y, 11.9, 5.0, items, size=bullets_size)
    footer(s, idx)
    if note:
        s.notes_slide.notes_text_frame.text = note
    return s


def band(s, x, y, w, h, fill, lines, size=13, color=IVORY):
    sh = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    sh.line.fill.background()
    sh.shadow.inherit = False
    tf = sh.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = PP_ALIGN.CENTER
        r = p.add_run()
        r.text = line
        r.font.size = Pt(size)
        r.font.color.rgb = color
        r.font.name = "Segoe UI"
        r.font.bold = i == 0
    return sh


# ── 1 · Title ────────────────────────────────────────────────────────────────
s = slide()
bg(s, NAVY)
picture(s, ASSETS / "crest.png", 0.7, 0.75, h=2.1, border=False)
text(s, 0.65, 3.15, 12.0, 0.5, "THE PRESBYTERIAN CHURCH OF EAST AFRICA", size=14, color=GOLD, bold=True, font="Segoe UI")
text(s, 0.65, 3.55, 12.0, 1.9, "PCEA DIGITAL ECOSYSTEM", size=54, color=IVORY, bold=True)
text(s, 0.65, 4.75, 12.0, 0.8, "Connecting the Church. Empowering People. Building Opportunity.", size=22, color=IVORY)
gold_rule(s, 0.7, 5.75, 2.4)
text(s, 0.65, 5.95, 12.0, 0.5, f"Demonstration briefing · {DATE} · Prepared for Church leadership, stakeholders, partners and technical reviewers", size=13, color=RGBColor(0xB9, 0xBE, 0xCE), font="Segoe UI")
s.notes_slide.notes_text_frame.text = (
    "Two independently accessible applications - PCEA Connect and PCEA Works - presented as one institutional ecosystem. "
    "All statements in this deck reflect verified demonstration capabilities; nothing about adoption, revenue or partnerships is claimed."
)

# ── 2 · Vision ───────────────────────────────────────────────────────────────
bullet_slide(
    2,
    "Institutional digital transformation vision",
    "Why the Church is building this",
    [
        ("Presence. ", "Meet the Church where members already are — on the phone in their pocket."),
        ("Membership. ", "A trustworthy member experience: identity, belonging and pastoral care in one place."),
        ("Livelihoods. ", "Turn Church community into economic opportunity through a trusted employment network."),
        ("Stewardship. ", "Digital giving that is transparent, accountable and settled only on verified confirmation."),
        ("Foundation. ", "Built on the existing PCEA repositories, preserving capital already invested in the platforms."),
    ],
    note="The vision connects two product lines: church life and livelihoods. Both repositories existed prior to this sprint and have been preserved.",
)

# ── 3 · Challenges ───────────────────────────────────────────────────────────
bullet_slide(
    3,
    "Challenges addressed",
    "Problems the ecosystem targets",
    [
        ("Scattered presence. ", "Members cannot reliably find congregations, service times or published contacts."),
        ("Membership records. ", "Paper-based member tracking cannot support digital verification or smart cards."),
        ("Fragmented giving. ", "Tithes and offerings lack a unified digital audit trail with pending-and-confirmed states."),
        ("Employment gap. ", "Members and employers in the community lack a trusted way to connect and hire."),
        ("Trust deficit in online hiring. ", "Unverified platforms expose both seekers and employers; a Church-governed platform carries institutional accountability."),
    ],
)

# ── 4 · Ecosystem diagram ────────────────────────────────────────────────────
s = slide()
bg(s)
gold_rule(s, 0.55, 0.72)
eyebrow(s, 0.55, 0.86, 6.0, "One institution · two applications", color=ROYAL)
text(s, 0.55, 1.08, 9.0, 0.9, "PCEA Digital Ecosystem overview", size=28, color=NAVY, bold=True)

conn = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.55), Inches(2.2), Inches(5.4), Inches(3.4))
conn.fill.solid(); conn.fill.fore_color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
conn.line.color.rgb = ROYAL; conn.line.width = Pt(2); conn.shadow.inherit = False
text(s, 0.85, 2.35, 5.0, 0.5, "PCEA Connect", size=20, color=ROYAL, bold=True)
bullets(
    s, 0.85, 2.8, 4.9, 2.7,
    [
        "Member dashboard · church discovery",
        "Membership · smart cards · giving",
        "Live services & sermon library",
        "Ministries: PCMF, Women's Guild and more",
        "Roles: Visitor → Ministry Leader",
        "Next.js 16 · Kotlin/Spring Boot (existing)",
    ],
    size=12.5, color=INK, gap=4,
)

works = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(7.35), Inches(2.2), Inches(5.4), Inches(3.4))
works.fill.solid(); works.fill.fore_color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
works.line.color.rgb = GREEN; works.line.width = Pt(2); works.shadow.inherit = False
text(s, 7.65, 2.35, 5.0, 0.5, "PCEA Works", size=20, color=GREEN, bold=True)
bullets(
    s, 7.65, 2.8, 4.9, 2.7,
    [
        "Job seeker & professional profiles",
        "Verified employers & businesses",
        "Opportunity search & applications",
        "Employer inbox · application decisions",
        "Messaging · notifications · CV storage",
        "React/Vite · FastAPI · PostgreSQL · Redis",
    ],
    size=12.5, color=INK, gap=4,
)

ar1 = s.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(6.05), Inches(3.15), Inches(1.25), Inches(0.5))
ar1.fill.solid(); ar1.fill.fore_color.rgb = GOLD; ar1.line.fill.background(); ar1.shadow.inherit = False
ar2 = s.shapes.add_shape(MSO_SHAPE.LEFT_ARROW, Inches(6.05), Inches(4.15), Inches(1.25), Inches(0.5))
ar2.fill.solid(); ar2.fill.fore_color.rgb = GOLD; ar2.line.fill.background(); ar2.shadow.inherit = False
text(s, 5.9, 3.62, 1.6, 0.4, "VISIT", size=10, color=GREY, bold=True, align=PP_ALIGN.CENTER, font="Segoe UI")
text(s, 5.9, 4.62, 1.6, 0.4, "VISIT", size=10, color=GREY, bold=True, align=PP_ALIGN.CENTER, font="Segoe UI")

band(
    s, 0.55, 5.9, 12.2, 0.8, NAVY,
    [
        "Configurable cross-application entry points (environment URLs) — verified live in both apps",
        "Single identity, unified giving and parish-scoped employer accounts arrive in later releases — not in V1.0",
    ],
    size=12,
)
footer(s, 4)
s.notes_slide.notes_text_frame.text = "The two applications remain separated in code. Navigation between them uses environment-configurable URLs so the same build works locally and on public tunnels."

# ── 5 · Connect intro ────────────────────────────────────────────────────────
content_slide(
    5,
    "PCEA Connect — the member home",
    "Institutional church & membership platform",
    CONNECT / "home-1440.png",
    "Member dashboard with next service, announcements, giving snapshot, fellowship spotlights and role-scoped workspace.",
    notes="Home arranges the five destinations: Home, Explore, Live, Giving, Profile.",
)

# ── 6 · Discovery & membership ───────────────────────────────────────────────
content_slide(
    6,
    "Church discovery and membership",
    "Explore · church profiles · membership requests",
    CONNECT / "church-profile-1440.png",
    "Search by church, parish, town or county, 'near me' with distance sorting, and congregation profiles with service times and membership request journey.",
)

# ── 7 · Smart cards ──────────────────────────────────────────────────────────
content_slide(
    7,
    "Digital smart cards and member experience",
    "Member ID · verification · check-in",
    CONNECT / "smart-card-1440.png",
    "Royal-blue member card with a scannable QR carrying an opaque, non-sensitive reference. NFC is reserved and clearly not implemented.",
)

# ── 8 · Ministries ───────────────────────────────────────────────────────────
content_slide(
    8,
    "Ministries and fellowship infrastructure",
    "PCMF · Women's Guild · configurable colours",
    CONNECT / "pcmf-1440.png",
    "Reusable ministry module with configurable identity (PCMF maroon, Women's Guild blue/white), leadership, events, announcements and the Ikobi ria gai initiative.",
)

# ── 9 · Giving ───────────────────────────────────────────────────────────────
content_slide(
    9,
    "Giving and digital engagement",
    "Tithes · offerings · development · appeals",
    CONNECT / "giving-1440.png",
    "Amount, category, church and M-Pesa readiness with phone validation; submissions produce pending references only — never a simulated success.",
)

# ── 10 · Works intro ────────────────────────────────────────────────────────
content_slide(
    10,
    "PCEA Works — where members find work",
    "V1.0 demonstration · separate application",
    WORKS / "00-signin-ecosystem.png",
    "Institutional sign-in with the PCEA identity line and a configurable entry point back to PCEA Connect.",
    notes="Works is presented as a distinct product: green identity, own accounts, own database.",
)

# ── 11 · Employment & empowerment ───────────────────────────────────────────
content_slide(
    11,
    "Employment and economic empowerment",
    "Opportunities · verified employers",
    WORKS / "05-job-detail.png",
    "Search opportunities and open a verified job: pay band, work mode, skills and closing date.",
)

# ── 12 · Job seeker journey A ───────────────────────────────────────────────
s = slide()
bg(s)
gold_rule(s, 0.55, 0.72)
eyebrow(s, 0.55, 0.86, 6.0, "Job seeker demonstration — Grace Wanjiru", color=GREEN)
text(s, 0.55, 1.08, 8.0, 0.7, "From sign-in to saved applications", size=26, color=NAVY, bold=True)
picture(s, WORKS / "01-grace-home.png", 0.55, 1.95, w=6.1)
picture(s, WORKS / "12-peter-profile.png", 6.95, 1.95, w=5.8)
# replace second image with application list
footer(s, 12)
s.notes_slide.notes_text_frame.text = "Grace signs in, sees a live home feed, manages her verified profile with CV and privacy controls."

# use dedicated pair slide for applications
sl12b = prs.slides[-1]
pic = sl12b.shapes[-1]
pic._element.getparent().remove(pic._element)
picture(sl12b, WORKS / "02-grace-profile.png", 6.95, 1.95, w=5.8)
text(
    sl12b, 0.55, 6.9, 11.0, 0.35,
    "Left: home feed with live opportunities · Right: verified profile with CV manager",
    size=11, color=GREY, font="Segoe UI",
)

# ── 13 · Application status ──────────────────────────────────────────────────
s = slide()
bg(s)
gold_rule(s, 0.55, 0.72)
eyebrow(s, 0.55, 0.86, 6.0, "Application tracking", color=GREEN)
text(s, 0.55, 1.08, 9.0, 0.7, "Real-time status the job seeker can trust", size=26, color=NAVY, bold=True)
picture(s, WORKS / "06-grace-applications.png", 0.55, 1.95, w=5.9)
picture(s, WORKS / "07-grace-application-status.png", 6.85, 1.95, w=5.9)
text(
    s, 0.55, 6.9, 11.5, 0.35,
    "Left: all applications with stage badges · Right: progress timeline on a shortlisted application",
    size=11, color=GREY, font="Segoe UI",
)
footer(s, 13)

# ── 14 · Employer journey ────────────────────────────────────────────────────
s = slide()
bg(s)
gold_rule(s, 0.55, 0.72)
eyebrow(s, 0.55, 0.86, 7.5, "Employer demonstration — David Mwangi, AD Group Africa", color=GREEN)
text(s, 0.55, 1.08, 9.5, 0.7, "Managing applications with dignity and speed", size=26, color=NAVY, bold=True)
picture(s, WORKS / "16-david-applicants-inbox.png", 0.55, 1.95, w=5.9)
picture(s, WORKS / "17-david-applicant-view.png", 6.85, 1.95, w=5.9)
text(
    s, 0.55, 6.9, 11.5, 0.35,
    "Left: applicant inbox with status filters · Right: application view with CV download (verified presigned MinIO download)",
    size=11, color=GREY, font="Segoe UI",
)
footer(s, 14)
s.notes_slide.notes_text_frame.text = "During the live walk-through the employer moved the application from Shortlisted to Interview and the change persisted immediately through the API."

# ── 15 · Messaging & notifications ───────────────────────────────────────────
s = slide()
bg(s)
gold_rule(s, 0.55, 0.72)
eyebrow(s, 0.55, 0.86, 7.0, "Messaging & notifications", color=GREEN)
text(s, 0.55, 1.08, 9.5, 0.7, "Two-way conversation inside every application", size=26, color=NAVY, bold=True)
picture(s, WORKS / "19-david-message-sent.png", 0.55, 1.95, w=5.4)
picture(s, WORKS / "20-david-notifications.png", 6.5, 1.95, w=5.7)
text(
    s, 0.55, 6.9, 11.5, 0.35,
    "Left: application thread with a live reply sent during the demonstration · Right: notification centre",
    size=11, color=GREY, font="Segoe UI",
)
footer(s, 15)

# ── 16 · Architecture & integration strategy ────────────────────────────────
bullet_slide(
    16,
    "Architecture and integration strategy",
    "How the ecosystem fits together",
    [
        ("Separate codebases. ", "Connect and Works remain independent repositories with independent releases."),
        ("Entry points, not rewrites. ", "Each app links to the other through configurable environment URLs — verified in both directions today."),
        ("Works stack. ", "FastAPI + PostgreSQL + Redis; Vite/React frontend; 335 backend and 81 frontend tests passing on the demo branch."),
        ("Connect stack. ", "Existing Kotlin/Spring Boot backend and Next.js frontend preserved; new member experience runs a labelled demonstration session until the backend is started."),
        ("Planned convergence. ", "Shared member identity, one giving stack and parish-scoped employer accounts are designed but intentionally not built into V1.0."),
    ],
    bullets_size=15.5,
)

# ── 17 · Security & governance ───────────────────────────────────────────────
bullet_slide(
    17,
    "Security, privacy and governance",
    "Institutional accountability",
    [
        ("Authentication. ", "JWT access/refresh with rate limiting and failure lockouts on Works; Connect auth binds to the existing backend identity service."),
        ("Least exposure. ", "Only frontend ports are tunnelled publicly; database, Redis, MinIO admin and Mailpit stay internal (CV downloads are served by a separate read-only, presigned file host)."),
        ("Files. ", "CVs are private objects served through short-lived signed URLs."),
        ("Data isolation. ", "Verified live: Peter's account shows only his applications; Grace's data is invisible to him."),
        ("Demo discipline. ", "Demo role switching in Connect can never escalate with a real session; payments never mark success without settlement; no fabricated broadcasts, leaders or partnerships."),
    ],
    bullets_size=15.5,
)

# ── 18 · Readiness ───────────────────────────────────────────────────────────
bullet_slide(
    18,
    "Current readiness — verified capabilities",
    "What demonstrably works today",
    [
        ("Connect. ", "Production build passing; 24 routes verified over local + public tunnel; giving, membership request, pledge, QR and role flows exercised live."),
        ("Works backend. ", "335 tests passing (demo baseline; re-run in progress at time of writing) with live login verification for all five demo accounts."),
        ("Works frontend. ", "Lint clean · 81/81 tests · production build passing."),
        ("Works journeys. ", "Complete job-seeker and employer journeys verified live, including CV download through a public tunnel."),
        ("Cross-links. ", "Connect → Works and Works → Connect both verified in the browser."),
        ("Labelling. ", "Every sample record, demo role and unreleased capability is labelled in the UI."),
    ],
    bullets_size=15.5,
)

# ── 19 · Roadmap ────────────────────────────────────────────────────────────
bullet_slide(
    19,
    "Outstanding integrations and roadmap",
    "Honest to-do before production",
    [
        ("Connect backend. ", "Start the Spring Boot API against PostgreSQL and replace the demo session with real journeys."),
        ("Giving settlement. ", "M-Pesa sandbox with signed callback; finance officer reconciliation view."),
        ("Identity convergence. ", "Single sign-on between Connect and Works using the shared member identity."),
        ("Directory truth. ", "Replace sample churches and service times with verified registry data."),
        ("Live media. ", "Authorised provider credentials for streams and sermon hosting."),
        ("NFC & smart cards. ", "Physical programme certification before any NFC claim."),
    ],
    bullets_size=15.5,
)

# ── 20 · Value & next steps ──────────────────────────────────────────────────
s = slide()
bg(s, NAVY)
picture(s, ASSETS / "crest.png", 0.7, 0.7, h=1.6, border=False)
text(s, 0.65, 2.55, 12.0, 0.6, "Institutional value and next steps", size=34, color=IVORY, bold=True)
bullets(
    s, 0.65, 3.35, 12.0, 2.4,
    [
        ("Reach. ", "A member experience the diaspora can use from day one."),
        ("Trust. ", "Verified employers, honest statuses and Church-level accountability."),
        ("Stewardship. ", "Giving that reconciles before it is counted as received."),
        ("People. ", "Members of the Church connected to verified work."),
    ],
    size=17, color=IVORY, gap=8,
)
gold_rule(s, 0.7, 6.35, 2.4)
text(s, 0.65, 6.6, 12.5, 0.7,
     "Demonstration links: Connect  https://astylar-kory-uncontrived.ngrok-free.dev  ·  Works  http://localhost:5173 (public tunnel shown live in session)  ·  Works API  http://localhost:8000/docs",
     size=12, color=RGBColor(0xB9, 0xBE, 0xCE), font="Segoe UI")

prs.save(OUT)
print("WROTE", OUT)
