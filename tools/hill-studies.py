"""Render the study meshes exported by hill-studies.mjs in isolation."""
import json
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector

source = Path("out/reconstruction/western")
destination = Path("docs/visual-review/hills")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 12
scene.cycles.use_denoising = True
scene.render.resolution_x = 1440
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 92
scene.world = bpy.data.worlds.new("Sky")
scene.world.color = (.76, .79, .87)
bpy.ops.object.light_add(type="SUN")
sun = bpy.context.object
sun.data.energy = 3.9
sun.data.angle = .12
sun.rotation_euler = (.45, -.65, .03)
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

for view in json.loads((source / "views.json").read_text()):
    objects = []
    for part in view["parts"]:
        count = part["n"]
        raw = (source / part["file"]).read_bytes()
        positions, colors = np.frombuffer(raw, "<f4", count=count * 6).reshape(2, count, 3)
        faces = np.frombuffer(raw, "<u4", offset=count * 24).reshape(-1, 3)
        mesh = bpy.data.meshes.new(part["file"])
        mesh.from_pydata(positions.tolist(), [], faces.tolist())
        rgba = mesh.color_attributes.new(name="color", type="FLOAT_COLOR", domain="POINT")
        rgba.data.foreach_set("color", np.column_stack([colors, np.ones(count)]).astype("f").ravel())
        obj = bpy.data.objects.new(view["name"], mesh)
        scene.collection.objects.link(obj)
        mesh.materials.append(material)
        objects.append(obj)
    scene.render.resolution_y = round(scene.render.resolution_x / view["aspect"])
    camera.data.ortho_scale = view["width"]
    camera.location = view["camera"]
    camera.rotation_euler = (-Vector(camera.location)).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(destination / (view["name"] + ".jpg"))
    bpy.ops.render.render(write_still=True)
    for obj in objects:
        bpy.data.objects.remove(obj, do_unlink=True)
