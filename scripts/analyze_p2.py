"""Reproduce the diagram-based P2 coupling analysis from the replacement p2.pdf.

Requires pypdf and reportlab. Run from any directory with Python.
Edges are manually transcribed and reviewed, not inferred by PDF text parsing.
"""

from collections import defaultdict
import csv
from pathlib import Path
from xml.sax.saxutils import escape

from pypdf import PdfReader
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak,
)


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "p2.pdf"
DATA = ROOT / "output" / "p2"
REPORT = ROOT / "output" / "pdf" / "p2-fan-in-fan-out.pdf"
CLASSES = [
    "HomeGUI", "RoomJoinGUI", "RoomSettingsGUI", "HostRoomGUI",
    "StudentStatusGUI", "RoomController", "QueueController", "Room", "Topic",
    "Request", "RequestStatus", "CodeGenerator", "RoomRepository",
    "RequestRepository", "AuthService",
]
# Source pages are PDF page numbers, not figure numbers.
EDGES = [
    ("HomeGUI", "RoomController", "call", "p. 2 architecture I1; p. 5 UC01 step 2.2.1"),
    ("RoomSettingsGUI", "RoomController", "call", "p. 2 architecture I1; p. 3 interface I1"),
    ("RoomJoinGUI", "QueueController", "call", "p. 2 architecture I2; p. 6 UC03 step 2"),
    ("HostRoomGUI", "QueueController", "call", "p. 2 architecture I2; p. 8 UC06 steps 1, 4.1.2, 4.2.2"),
    ("StudentStatusGUI", "QueueController", "call", "p. 2 architecture I2; p. 3 interface I2"),
    ("RoomController", "AuthService", "call", "p. 5 UC01 step 2.2.2"),
    ("RoomController", "CodeGenerator", "call", "p. 5 UC01 step 2.2.4"),
    ("RoomController", "Room", "creation", "p. 5 UC01 step 2.2.6"),
    ("RoomController", "RoomRepository", "call", "p. 5 UC01 step 2.2.7"),
    ("QueueController", "AuthService", "call", "p. 6 UC03 step 3"),
    ("QueueController", "RoomRepository", "call", "p. 6 UC03 step 5"),
    ("QueueController", "Request", "creation", "p. 6 UC03 step 7.2.1"),
    ("QueueController", "RequestRepository", "call", "p. 7 UC03 steps 7.2.2, 7.2.5; p. 8 UC06 steps 2, 4.1.3, 4.2.3"),
    ("RequestRepository", "HostRoomGUI", "callback", "p. 7 UC03 step 7.2.4; p. 8 UC06 step 3"),
    ("RequestRepository", "StudentStatusGUI", "callback", "p. 8 UC06 step 5.2.2"),
]


def main():
    DATA.mkdir(parents=True, exist_ok=True)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    diagram_dir = DATA / "diagrams"
    diagram_dir.mkdir(exist_ok=True)
    reader = PdfReader(SOURCE)
    assert len(reader.pages) == 9
    image_names = {
        (2, 0): "state-diagram.png",
        (2, 1): "architecture-diagram.png",
        (6, 0): "uc01-create-room.png",
        (7, 0): "uc03-join-queue.png",
        (9, 0): "uc06-call-students.png",
    }
    for (page, index), name in image_names.items():
        (diagram_dir / name).write_bytes(reader.pages[page - 1].images[index].data)

    incoming, outgoing = defaultdict(set), defaultdict(set)
    pairs = {(source, target) for source, target, _, _ in EDGES}
    assert len(pairs) == len(EDGES) == 15
    assert len(set(CLASSES)) == 15
    for source, target in pairs:
        assert source in CLASSES and target in CLASSES and source != target
        outgoing[source].add(target)
        incoming[target].add(source)
    rows = []
    for name in CLASSES:
        rows.append({
            "class": name,
            "fan_in": len(incoming[name]),
            "fan_out": len(outgoing[name]),
            "incoming_classes": "; ".join(sorted(incoming[name])),
            "outgoing_classes": "; ".join(sorted(outgoing[name])),
            "basis": "distinct explicit interclass calls, creation and callbacks; zero means none shown",
        })
    assert sum(row["fan_in"] for row in rows) == sum(row["fan_out"] for row in rows) == 15
    with (DATA / "fan-in-fan-out.csv").open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    with (DATA / "relationships.csv").open("w", newline="", encoding="utf-8") as stream:
        writer = csv.writer(stream)
        writer.writerow(["source", "target", "kind", "evidence"])
        writer.writerows(EDGES)

    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="Copy", fontName="Helvetica", fontSize=9.5, leading=13, spaceAfter=8))
    styles.add(ParagraphStyle(name="Cell", fontName="Helvetica", fontSize=8, leading=10, alignment=TA_LEFT))
    styles.add(ParagraphStyle(name="SmallCopy", fontName="Helvetica", fontSize=8.5, leading=11.5, spaceAfter=7))
    styles["Title"].textColor = colors.HexColor("#18334B")
    styles["Heading2"].textColor = colors.HexColor("#18334B")

    def p(text, style="Copy"):
        return Paragraph(text, styles[style])

    def table(values, widths):
        result = Table(values, colWidths=widths, repeatRows=1, hAlign="LEFT")
        result.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#18334B")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#F0F4F7"), colors.white]),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("LINEBELOW", (0, 0), (-1, 0), 0.5, colors.HexColor("#18334B")),
        ]))
        return result

    story = [
        p("TAble: Class Fan-in and Fan-out", "Title"),
        p("Source: replacement <b>p2 Import.pdf</b>, saved in this repository as <b>p2.pdf</b>. All references below use the replacement PDF's page numbers."),
        p("The document lists 15 classes on page 1. It includes a state diagram, an architecture diagram and three sequence diagrams, but no detailed UML class diagram. These are <b>observed interclass interaction counts</b>, not a complete static coupling analysis."),
        p("<b>Fan-in(C)</b> = number of distinct other classes with an explicit call, creation or callback arrow to C. <b>Fan-out(C)</b> = number of distinct other classes C calls, creates or notifies. Count each directed pair once across all diagrams and scenario tables."),
        table([["Class", "Fan-in", "Fan-out"]] + [[r["class"], r["fan_in"], r["fan_out"]] for r in rows], [330, 90, 90]),
        Spacer(1, 10),
        p("<b>Counting rules.</b> Include the two RequestRepository live-update callbacks to GUI classes and explicit object creation. Exclude return messages, RoomJoinGUI's self-call, human actors, Database and Login. Multiple methods on the same target class count once.", "SmallCopy"),
        p("<b>Zero means none shown.</b> Topic and RequestStatus have no individually resolved incoming or outgoing class arrows. Room and Request have explicit creation arrows but no outgoing class arrows. The architecture groups these four classes in one box; it does not identify their individual associations. No hidden type, attribute, inheritance or composition dependencies were invented.", "SmallCopy"),
        p("Check: 15 directed class pairs; total fan-in = total fan-out = 15. RoomController and QueueController have the highest observed fan-out (4 each); QueueController has the highest fan-in (3).", "SmallCopy"),
        PageBreak(),
        p("Relationships Behind the Counts", "Title"),
        p("An arrow A -&gt; B adds one to A's fan-out and one to B's fan-in. This table is the complete edge list used for the calculation.", "SmallCopy"),
    ]
    evidence_rows = [["Source class", "Target class", "Evidence in replacement PDF"]]
    for source, target, kind, evidence in EDGES:
        evidence_rows.append([p(escape(source), "Cell"), p(escape(target), "Cell"), p(escape(f"{kind}: {evidence}"), "Cell")])
    story.extend([
        table(evidence_rows, [132, 132, 246]),
        Spacer(1, 10),
        p("Alternative conventions", "Heading2"),
        p("<b>Calls and creation only:</b> if live-update callbacks are excluded, HostRoomGUI and StudentStatusGUI each have fan-in 0, and RequestRepository has fan-out 0. Every other value stays the same. The graph then contains 13 directed pairs.", "SmallCopy"),
        p("<b>External targets:</b> if Database and Login are counted as additional targets, add 1 to the fan-out of RoomRepository, RequestRepository and AuthService. Their fan-outs become 1, 3 and 1 respectively under the primary callback-inclusive convention. These services are not among the 15 application classes.", "SmallCopy"),
        p("<b>Static coupling:</b> callback message direction does not prove a concrete compile-time dependency on a GUI class. A complete class dependency analysis needs the missing attributes, types, associations and callback interfaces. The grouped data-class box cannot justify assigning both controllers a dependency on every class in that box.", "SmallCopy"),
        p("Companion files: output/p2/fan-in-fan-out.csv lists each class's incoming and outgoing neighbors; output/p2/relationships.csv records all edges and evidence. output/p2/diagrams contains the five original embedded diagrams extracted without redrawing. Reproduce with scripts/analyze_p2.py.", "SmallCopy"),
    ])

    def footer(canvas, doc):
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#506070"))
        canvas.drawString(42, 25, "TAble P2 | Explicit interclass interactions | Replacement source only")
        canvas.drawRightString(570, 25, str(doc.page))

    SimpleDocTemplate(str(REPORT), pagesize=(612, 792), leftMargin=51, rightMargin=51,
                      topMargin=36, bottomMargin=42,
                      title="TAble P2 - Class Fan-in and Fan-out",
                      author="").build(story, onFirstPage=footer, onLaterPages=footer)
    print(f"Analyzed {len(CLASSES)} classes and {len(EDGES)} directed pairs.")
    print(f"Report: {REPORT}")
    for row in rows:
        print(f"{row['class']}: fan-in={row['fan_in']}, fan-out={row['fan_out']}")


if __name__ == "__main__":
    main()
