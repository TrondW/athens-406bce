"""Render orthographic geometry studies. Invoked by tools/house-studies.mjs."""
import json
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

source = Path("out/reconstruction/house-studies")
destination = Path("docs/visual-review/houses")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.render.resolution_x = 1400
scene.render.resolution_y = 1120
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 93
scene.world = bpy.data.worlds.new("Sky")
scene.world.color = (.63, .71, .84)
bpy.ops.object.light_add(type="SUN")
sun = bpy.context.object
sun.data.energy = 4
sun.data.angle = .104
sun.rotation_euler = (-.47, .6, .2)
bpy.ops.object.camera_add()
camera = bpy.context.object
camera.data.type = "ORTHO"
scene.camera = camera
material = bpy.data.materials.new("Model albedo")
material.use_nodes = True
nodes = material.node_tree.nodes
attribute = nodes.new("ShaderNodeAttribute")
attribute.attribute_name = "color"
material.node_tree.links.new(attribute.outputs["Color"], nodes.get("Principled BSDF").inputs["Base Color"])
objects = []
for part in json.loads((source / "parts.json").read_text()):
    count = part["n"]
    raw = (source / (str(part["i"]) + ".bin")).read_bytes()
    positions, colors = np.frombuffer(raw, "<f4", count=count * 6).reshape(2, count, 3)
    faces = np.frombuffer(raw, "<u4", offset=count * 24).reshape(-1, 3)
    mesh = bpy.data.meshes.new(part["name"])
    mesh.from_pydata(positions.tolist(), [], faces.tolist())
    rgba = mesh.color_attributes.new(name="color", type="FLOAT_COLOR", domain="POINT")
    rgba.data.foreach_set("color", np.column_stack([colors, np.ones(count)]).astype("f").ravel())
    obj = bpy.data.objects.new(part["id"], mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(material)
    objects.append((part, obj))

for site, camera_position, span in [
    ("areopagus", (21, 37, 41), 39),
    ("industrial", (-7, 27, 49), 48),
    ("kerameikos", (11, 33, 35), 33),
]:
    for part, obj in objects:
        obj.hide_render = part["id"] != site
    camera.data.ortho_scale = span
    camera.location = camera_position
    camera.rotation_euler = (Vector((0, 0, 1.6)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(destination / (site + ".jpg"))
    bpy.ops.render.render(write_still=True)
