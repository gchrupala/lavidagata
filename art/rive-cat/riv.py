"""Minimal writer for Rive runtime files (.riv, format 7).

A .riv file is the header ("RIVE", major, minor, file id, property table of
contents) followed by a flat list of objects. Each object is its type key and a
list of (property key, value) pairs ending in 0. Components point at their
parent by index within the artboard (the artboard itself is 0); animations,
keyed objects/properties and key frames follow the artboard's components.

Type and property keys come from the generated definitions in Rive's open
source runtimes (rive-runtime / rive-flutter); only what this project uses is
listed here.
"""
import struct

# type name -> type key
T = {
    "Backboard": 23, "Artboard": 1, "Node": 2, "Shape": 3, "Ellipse": 4,
    "PointsPath": 16, "StraightVertex": 5, "CubicMirroredVertex": 35, "CubicDetachedVertex": 6,
    "Fill": 20, "Stroke": 24, "SolidColor": 18, "LinearGradient": 22, "RadialGradient": 17,
    "GradientStop": 19, "ClippingShape": 42,
    "LinearAnimation": 31, "KeyedObject": 25, "KeyedProperty": 26, "KeyFrameDouble": 30,
    "StateMachine": 53, "StateMachineLayer": 57, "EntryState": 63, "AnyState": 62, "ExitState": 64,
    "AnimationState": 61, "StateTransition": 65,
}

# property name -> (key, field type); names are shared where the key is shared
P = {
    "name": (4, "string"), "parentId": (5, "uint"),
    # artboard
    "width": (7, "double"), "height": (8, "double"), "abX": (9, "double"), "abY": (10, "double"),
    "originX": (11, "double"), "originY": (12, "double"), "clip": (196, "bool"),
    # transform components
    "x": (13, "double"), "y": (14, "double"), "rotation": (15, "double"),
    "scaleX": (16, "double"), "scaleY": (17, "double"), "opacity": (18, "double"),
    # ellipse
    "ewidth": (20, "double"), "eheight": (21, "double"), "eoriginX": (123, "double"), "eoriginY": (124, "double"),
    # vertices
    "vx": (24, "double"), "vy": (25, "double"), "radius": (26, "double"),
    "vrotation": (82, "double"), "distance": (83, "double"),
    "inRotation": (84, "double"), "inDistance": (85, "double"),
    "outRotation": (86, "double"), "outDistance": (87, "double"),
    "isClosed": (32, "bool"),
    # paints
    "colorValue": (37, "color"), "fillRule": (40, "uint"), "isVisible": (41, "bool"),
    "startX": (42, "double"), "startY": (33, "double"), "endX": (34, "double"), "endY": (35, "double"),
    "gopacity": (46, "double"), "stopColor": (38, "color"), "position": (39, "double"),
    "thickness": (47, "double"), "cap": (48, "uint"), "join": (49, "uint"),
    # clipping
    "sourceId": (92, "uint"), "clipFillRule": (93, "uint"), "clipVisible": (94, "bool"),
    # animation
    "animName": (55, "string"), "fps": (56, "uint"), "duration": (57, "uint"), "speed": (58, "double"),
    "loopValue": (59, "uint"), "objectId": (51, "uint"), "propertyKey": (53, "uint"),
    "frame": (67, "uint"), "interpolationType": (68, "uint"), "value": (70, "double"),
    # state machine
    "animationId": (149, "uint"), "stateToId": (151, "uint"),
}

# property key of an animatable value, by the name used in Riv.key()
ANIM = {"x": 13, "y": 14, "rotation": 15, "scaleX": 16, "scaleY": 17, "opacity": 18,
        "vx": 24, "vy": 25, "vrotation": 82, "distance": 83,
        "inRotation": 84, "inDistance": 85, "outRotation": 86, "outDistance": 87}


def varuint(n):
    out = bytearray()
    while True:
        b = n & 0x7F
        n >>= 7
        if n:
            out.append(b | 0x80)
        else:
            out.append(b)
            return bytes(out)


def encode(ftype, v):
    if ftype == "uint":
        return varuint(int(v))
    if ftype == "double":
        return struct.pack("<f", float(v))
    if ftype == "bool":
        return bytes([1 if v else 0])
    if ftype == "color":
        return struct.pack("<I", int(v) & 0xFFFFFFFF)
    if ftype == "string":
        b = v.encode("utf8")
        return varuint(len(b)) + b
    raise ValueError(ftype)


def color(hexstr, alpha=1.0):
    h = hexstr.lstrip("#")
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    return (round(alpha * 255) << 24) | (r << 16) | (g << 8) | b


class Riv:
    """Collects one artboard's components and animations, then writes the file."""

    def __init__(self, name, width, height):
        self.comps = []          # (type, props) in artboard order; index 0 is the artboard
        self.anims = []
        self.comps.append(("Artboard", {"name": name, "width": width, "height": height,
                                        "originX": 0, "originY": 0, "clip": True}))

    def add(self, typ, parent=0, **props):
        self.comps.append((typ, {"parentId": parent, **props}))
        return len(self.comps) - 1

    def animation(self, name, fps, duration, loop=1):
        a = {"name": name, "fps": fps, "duration": duration, "loop": loop, "keys": {}}
        self.anims.append(a)
        return a

    @staticmethod
    def key(anim, obj, prop, frame, value):
        anim["keys"].setdefault(obj, {}).setdefault(ANIM[prop], []).append((frame, value))

    def _obj(self, typ, props):
        out = bytearray(varuint(T[typ]))
        for k, v in props.items():
            if v is None:
                continue
            key, ftype = P[k]
            out += varuint(key) + encode(ftype, v)
        out += varuint(0)
        return bytes(out)

    def _ordered(self):
        """Shapes are added back to front (painter's order), but Rive draws the
        first drawable in the file on top. Write the non-drawable rig (nodes)
        first, then each shape with its paints, paths and vertices, last shape
        first. Inside a shape the order is kept: paints paint in file order and
        vertices trace the path in file order."""
        n = len(self.comps)
        owner = [None] * n          # index of the shape a component belongs to
        for i in range(1, n):
            typ, props = self.comps[i]
            if typ == "Shape":
                owner[i] = i
            elif typ != "Node":
                owner[i] = owner[props["parentId"]]
                assert owner[i] is not None, f"{typ} #{i} is not inside a shape"
        rig = [i for i in range(1, n) if owner[i] is None]
        shapes = [i for i in range(1, n) if owner[i] == i]
        members = {s: [] for s in shapes}
        for i in range(1, n):
            if owner[i] is not None:
                members[owner[i]].append(i)
        order = [0] + rig + [i for s in reversed(shapes) for i in members[s]]
        new_id = {old: new for new, old in enumerate(order)}
        comps = []
        for old in order:
            typ, props = self.comps[old]
            props = {k: (new_id[v] if k in ("parentId", "sourceId") and v is not None else v)
                     for k, v in props.items()}
            comps.append((typ, props))
        return comps, new_id

    def tobytes(self):
        comps, new_id = self._ordered()
        out = bytearray(b"RIVE") + varuint(7) + varuint(0) + varuint(0)
        out += varuint(0)        # empty property table: every property used is known to the runtime
        out += self._obj("Backboard", {})
        for typ, props in comps:
            if typ == "Artboard":
                props = dict(props)
                props.pop("parentId", None)
            out += self._obj(typ, props)
        for a in self.anims:
            out += self._obj("LinearAnimation", {"animName": a["name"], "fps": a["fps"],
                                                 "duration": a["duration"], "loopValue": a["loop"]})
            for obj, props in a["keys"].items():
                out += self._obj("KeyedObject", {"objectId": new_id[obj]})
                for pk, frames in props.items():
                    out += self._obj("KeyedProperty", {"propertyKey": pk})
                    for f, v in sorted(frames):
                        out += self._obj("KeyFrameDouble", {"frame": f, "interpolationType": 1, "value": v})
        return bytes(out)

    def save(self, path):
        with open(path, "wb") as fh:
            fh.write(self.tobytes())
