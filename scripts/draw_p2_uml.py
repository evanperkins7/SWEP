"""Generate a proposed UML model of the replacement P2 as SVG, PDF and PlantUML.

Run with Python and reportlab. Coordinates are shared by both vector renderers.
PNG preview: pdftoppm -scale-to 3000 -singlefile -png OUTPUT.pdf OUTPUT_PREFIX
"""

from pathlib import Path
from math import atan2, cos, sin, pi
from reportlab.graphics.shapes import Drawing, Rect, String, Line, PolyLine
from reportlab.graphics import renderPDF, renderSVG
from reportlab.lib import colors
from reportlab.pdfbase.pdfmetrics import stringWidth

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output" / "p2"
PDF = ROOT / "output" / "pdf" / "p2-uml-class-diagram.pdf"
W, H = 2400, 2060
BLUE = "#315f8c"
GOLD = "#a46c16"
ORANGE = "#aa4c3c"
INK = "#1b2d3e"

# name, stereotype, bounds, proposed attributes, operations (parameters proposed)
CLASSES = [
    ("HomeGUI", "boundary", (80, 190, 380, 140), [], ["+ createRoom(name)"]),
    ("RoomSettingsGUI", "boundary", (530, 190, 380, 172), [], ["+ addTopic(roomId, name)", "+ removeTopic(roomId, topicId)", "+ setRoomOpen(roomId, open)"]),
    ("HostRoomGUI", "boundary", (980, 190, 380, 196), [], ["+ callNext(roomId)", "+ callTopic(roomId, topicId)", "+ markHelped(roomId, requestId)", "+ onQueueChanged(queue)"]),
    ("RoomJoinGUI", "boundary", (1430, 190, 380, 164), [], ["+ joinQueue(code, name, question, topicId)", "+ saveRequestId(roomId, requestId)"]),
    ("StudentStatusGUI", "boundary", (1880, 190, 380, 164), [], ["+ leaveQueue(roomId, requestId)", "+ onRequestChanged(request)"]),
    ("RoomController", "control", (440, 530, 600, 224), [], ["+ createRoom(name)", "+ addTopic(roomId, name)", "+ removeTopic(roomId, topicId)", "+ setRoomOpen(roomId, open)"]),
    ("QueueController", "control", (1320, 530, 700, 296), [], ["+ joinQueue(code, name, question, topicId)", "+ leaveQueue(roomId, requestId)", "+ callNext(roomId)", "+ callTopic(roomId, topicId)", "+ markHelped(roomId, requestId)", "+ subscribeToQueue(roomId)", "+ subscribeToRequest(requestId)"]),
    ("RoomRepository", "repository", (90, 1030, 600, 224), [], ["+ save(room)", "+ findByCode(code)", "+ addTopic(roomId, name)", "+ removeTopic(roomId, topicId)", "+ setOpen(roomId, open)"]),
    ("AuthService", "service", (800, 1030, 400, 136), [], ["+ signIn(): String"]),
    ("RequestRepository", "repository", (1330, 1030, 710, 296), [], ["+ add(roomId, request)", "+ getPosition(roomId, requestId)", "+ changeStatus(roomId, requestId, status)", "+ takeNext(roomId)", "+ takeTopic(roomId, topicId)", "+ watchRoom(roomId)", "+ watchRequest(requestId)"]),
    ("CodeGenerator", "utility", (2080, 1030, 260, 136), [], ["+ generate(): String"]),
    ("Room", "entity", (80, 1550, 500, 228), ["- id: String", "- name: String", "- code: String", "- hostId: String", "- isOpen: Boolean"], []),
    ("Topic", "entity", (680, 1550, 330, 156), ["- id: String", "- name: String"], []),
    ("Request", "entity", (1100, 1550, 620, 300), ["- id: String", "- studentId: String", "- studentName: String", "- question: String", "- joinedAt: DateTime", "- calledAt: DateTime [0..1]", "- helpedAt: DateTime [0..1]", "- status: RequestStatus"], []),
    ("RequestStatus", "enumeration", (1860, 1550, 360, 204), ["Waiting", "Helping", "LeftQueue", "Helped"], []),
]

# All 15 interaction edges are transcribed from P2, with callbacks distinguished.
# Relations are stored with explicit routes to keep the overview readable.
RELATIONS = [
    ("HomeGUI", "RoomController", "call", [(280,330),(280,440),(580,440),(580,530)], (370,427,"uses")),
    ("RoomSettingsGUI", "RoomController", "call", [(720,362),(720,530)], (755,464,"uses")),
    ("HostRoomGUI", "QueueController", "call", [(1200,386),(1200,450),(1450,450),(1450,530)], (1330,438,"uses")),
    ("RoomJoinGUI", "QueueController", "call", [(1620,354),(1620,530)], (1657,464,"uses")),
    ("StudentStatusGUI", "QueueController", "call", [(2070,354),(2070,465),(1860,465),(1860,530)], (1950,451,"uses")),
    ("RoomController", "RoomRepository", "call", [(550,754),(550,880),(390,880),(390,1030)], (420,866,"uses")),
    ("RoomController", "AuthService", "call", [(650,754),(650,910),(930,910),(930,1030)], (800,897,"uses")),
    ("RoomController", "CodeGenerator", "call", [(1040,610),(1245,610),(1245,900),(2210,900),(2210,1030)], (2160,887,"uses")),
    ("RoomController", "Room", "create", [(440,655),(42,655),(42,1485),(240,1485),(240,1550)], (170,1472,"creates")),
    ("QueueController", "AuthService", "call", [(1450,826),(1450,975),(1100,975),(1100,1030)], (1138,962,"uses")),
    ("QueueController", "RoomRepository", "call", [(1320,695),(1270,695),(1270,950),(555,950),(555,1030)], (690,937,"uses")),
    ("QueueController", "RequestRepository", "call", [(1750,826),(1750,1030)], (1788,946,"uses")),
    ("QueueController", "Request", "create", [(2020,730),(2060,730),(2060,1460),(1480,1460),(1480,1550)], (1530,1446,"creates")),
    ("RequestRepository", "HostRoomGUI", "callback", [(1330,1130),(1220,1130),(1220,495),(1140,495),(1140,386)], (1102,1010,"queue update")),
    ("RequestRepository", "StudentStatusGUI", "callback", [(2040,1220),(2370,1220),(2370,410),(2190,410),(2190,354)], (2258,1204,"request update")),
    ("Room", "Topic", "association", [(580,1630),(680,1630)], (630,1600,"topics")),
    ("Room", "Request", "association", [(420,1778),(420,1880),(1320,1880),(1320,1850)], (820,1866,"requests")),
    ("Request", "Topic", "association", [(1100,1670),(1010,1670)], (1055,1723,"topic")),
    ("Request", "RequestStatus", "type", [(1720,1650),(1860,1650)], (1790,1625,"status")),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    PDF.parent.mkdir(parents=True, exist_ok=True)
    drawing = Drawing(W, H)
    drawing.add(Rect(0, 0, W, H, fillColor=colors.white, strokeColor=None))

    def text(x, y, value, size=18, color=INK, bold=False, anchor="start"):
        drawing.add(String(x, H-y, value, fontName="Helvetica-Bold" if bold else "Helvetica",
                           fontSize=size, fillColor=colors.HexColor(color), textAnchor=anchor))

    def rect(x,y,w,h,fill,stroke=None, radius=0):
        drawing.add(Rect(x,H-y-h,w,h,rx=radius,ry=radius,
                         fillColor=colors.HexColor(fill) if fill else None,
                         strokeColor=colors.HexColor(stroke) if stroke else None,strokeWidth=1.5))

    def line(points, color=BLUE, dashed=False, arrow=True):
        drawing.add(PolyLine([(x,H-y) for x,y in points], strokeColor=colors.HexColor(color),
                             strokeWidth=2, strokeDashArray=[9,6] if dashed else None, fillColor=None))
        if arrow:
            (px,py),(x,y)=points[-2:]
            angle=atan2(y-py,x-px)
            heads=[(x-16*cos(angle-pi/7),y-16*sin(angle-pi/7)),(x,y),
                   (x-16*cos(angle+pi/7),y-16*sin(angle+pi/7))]
            drawing.add(PolyLine([(a,H-b) for a,b in heads],strokeColor=colors.HexColor(color),strokeWidth=2,fillColor=None))

    def label(x,y,value,color):
        width=stringWidth(value,"Helvetica",17)+14
        rect(x-width/2,y-18,width,23,"#ffffff")
        text(x,y,value,17,color,anchor="middle")

    text(80,65,"TAble | UML Class Diagram",38,bold=True)
    text(80,105,"Based on replacement P2 (p2 Import.pdf), pp. 1-9 | 15 application classes",22)
    text(80,137,"Proposed model: fields, GUI handlers, parameter signatures and gold relationships are inferred; class and called-operation names follow P2.",18)
    for y,title in [(175,"PAGES"),(510,"CONTROLLERS"),(1010,"DATA ACCESS / SUPPORT"),(1530,"DOMAIN MODEL")]:
        text(80,y,title,16,"#62758a",True)

    for source,target,kind,route,lab in RELATIONS:
        color=ORANGE if kind=="callback" else GOLD if kind in {"association","type"} else BLUE
        line(route,color,dashed=kind!="association",arrow=kind!="association")
        label(*lab,color)

    # Multiplicities for inferred, non-composite associations.
    for x,y,value in [(596,1660,"1"),(645,1660,"0..*"),
                      (450,1810,"1"),(1360,1875,"0..*"),
                      (1027,1655,"0..1"),(1065,1655,"0..*")]:
        label(x,y,value,GOLD)

    fills={"boundary":"#eaf2fb","control":"#e8f2ed","repository":"#edf0f5",
           "service":"#edf0f5","utility":"#f7eedc","entity":"#fbf2e3","enumeration":"#fbf2e3"}
    for name,stereo,(x,y,w,h),attrs,methods in CLASSES:
        rect(x,y,w,h,"#ffffff",INK)
        rect(x,y,w,68,fills[stereo],INK)
        text(x+w/2,y+24,f"<<{stereo}>>",15,"#526477",anchor="middle")
        text(x+w/2,y+52,name,23,bold=True,anchor="middle")
        current=y+96
        for attr in attrs:
            text(x+18,current,attr,19)
            current+=27
        if attrs and methods:
            line([(x,current-12),(x+w,current-12)],INK,False,False)
            current+=15
        for method in methods:
            size=17 if w<450 else 20
            assert stringWidth(method,"Helvetica",size) < w-28, (name,method)
            text(x+16,current,method,size)
            current+=28
        assert current-27<=y+h-8, name

    text(80,1950,"LEGEND",16,"#62758a",True)
    for x,color,dash,value in [(80,BLUE,True,"P2 call / creation"),(640,ORANGE,True,"P2 runtime callback"),(1230,GOLD,False,"Proposed association"),(1840,GOLD,True,"Proposed enum type use")]:
        line([(x,1980),(x+85,1980)],color,dash,arrow=value!="Proposed association")
        text(x+105,1986,value,19,color)
    text(80,2027,"+ public operation   - private field   |   0..* many   0..1 optional   |   Plain associations: no ownership/lifetime claim; no inheritance specified in P2.",18)
    renderPDF.drawToFile(drawing,str(PDF),title="TAble UML Class Diagram Based on P2")
    renderSVG.drawToFile(drawing,str(OUT/"uml-class-diagram.svg"))

    puml=["@startuml", "title TAble - proposed UML class diagram based on replacement P2", "left to right direction", "skinparam classAttributeIconSize 0", "hide empty members"]
    packages={"Pages":{"boundary"},"Controllers":{"control"},"Data access":{"repository","service"},"Domain":{"entity","enumeration","utility"}}
    for package,stereotypes in packages.items():
        puml.append(f'package "{package}" {{')
        for name,stereo,_,attrs,methods in CLASSES:
            if stereo not in stereotypes:
                continue
            keyword="enum" if stereo=="enumeration" else "class"
            puml.append(f"  {keyword} {name} <<{stereo}>> {{")
            puml.extend(f"    {member}" for member in attrs)
            if attrs and methods:
                puml.append("    --")
            puml.extend(f"    {member}" for member in methods)
            puml.append("  }")
        puml.append("}")
    for source,target,kind,_,_ in RELATIONS:
        if kind=="association":
            a,b,label_value=("0..*","0..1","topic {inferred}") if source=="Request" else ("1","0..*",("topics" if target=="Topic" else "requests")+" {inferred}")
            puml.append(f'{source} "{a}" -[#{GOLD[1:]}]- "{b}" {target} : {label_value}')
        else:
            color=ORANGE if kind=="callback" else GOLD if kind=="type" else BLUE
            verb={"call":"uses","create":"creates","callback":"runtime callback","type":"status {inferred}"}[kind]
            puml.append(f"{source} .[#{color[1:]}].> {target} : {verb}")
    puml.extend(["legend bottom", "  Source: replacement p2 Import.pdf, stored as p2.pdf.",
                 "  Fields, types, parameter signatures and GUI handlers are proposed.",
                 "  Gold relations/multiplicities are inferred; blue calls and red callbacks follow P2.",
                 "  Callbacks show runtime messages, not proven concrete compile-time GUI dependencies.",
                 "  No inheritance or composition/lifetime semantics are asserted.", "endlegend", "@enduml"])
    (OUT/"uml-class-diagram.puml").write_text("\n".join(puml)+"\n",encoding="utf-8")
    (OUT/"uml-class-diagram-notes.txt").write_text(
        "TAble UML class diagram - source and assumptions\n\n"
        "Source: replacement p2 Import.pdf, copied to repository p2.pdf.\n"
        "Class names: page 1; dependencies: architecture on page 2 and interfaces on page 3;\n"
        "operations and creation: UC01, UC03 and UC06 on pages 5-9.\n\n"
        "All 15 source classes are included. Class names and controller/repository method names\n"
        "come from P2. GUI handlers and every parameter signature, field, type and visibility\n"
        "are proposed design choices. Fields capture data described in the source, rather\n"
        "than claiming an original class specification exists. RequestStatus is modeled as\n"
        "an enumeration; its values map to the source's Waiting, Helping, Left queue and Helped.\n\n"
        "Proposed associations: a Room has zero or more Topics and Requests; each Topic and\n"
        "Request belongs to one Room; a Request has zero or one Topic; a Topic can be used by\n"
        "many Requests. Optional topics are an assumption. Request uses RequestStatus as its\n"
        "status type, represented by the gold dependency to the enumeration. Relationships\n"
        "use plain associations because ownership and deletion semantics are unspecified.\n\n"
        "Blue dashed arrows represent P2 calls and creation; red dashed callback arrows\n"
        "represent runtime notifications shown in the sequence diagrams. Callbacks do not\n"
        "prove compile-time dependencies on concrete GUI types. Database and Login are\n"
        "external services, omitted from the application class model. No inheritance is shown.\n\n"
        "The prior fan-in/fan-out report counted explicit interactions only. This proposed\n"
        "class model adds data associations and type use; its full static coupling would\n"
        "therefore require a separate calculation under a stated static dependency convention.\n\n"
        "Editable model: output/p2/uml-class-diagram.puml\n"
        "Vector image: output/p2/uml-class-diagram.svg\n"
        "Print version: output/pdf/p2-uml-class-diagram.pdf\n"
        "Reproduce: python scripts/draw_p2_uml.py\n", encoding="utf-8")
    assert len(CLASSES)==15 and len({c[0] for c in CLASSES})==15
    assert len(RELATIONS)==19
    print(f"Wrote UML diagram: {len(CLASSES)} classes, {len(RELATIONS)} relationships.")
    print(PDF)


if __name__=="__main__":
    main()
