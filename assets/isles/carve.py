"""Bake orthographic tiles with Blender 4.3.  The mask is NESW, clockwise.
blender -b -t 2 -P assets/isles/carve.py -- still
blender -b -t 2 -P assets/isles/carve.py -- spins
Encode the PNGs with cwebp -q 93 (still) and -q 77 (spins).
"""
import bpy, math, sys, random, os
from mathutils import Vector, Matrix
from math import pi, sin, cos
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
spins=sys.argv[-1]=='spins'
scene.cycles.samples=5 if spins else 12
scene.cycles.max_bounces=2
scene.cycles.use_denoising=False
scene.cycles.use_adaptive_sampling=True
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Blue sky')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.49,.73,.96,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.57
def sun(loc,energy,color,angle):
    src=bpy.data.lights.new('Sun','SUN')
    src.energy=energy
    src.color=color
    src.angle=angle
    obj=bpy.data.objects.new('Sun',src)
    scene.collection.objects.link(obj)
    obj.rotation_euler=Vector(loc).to_track_quat('Z','Y').to_euler()
sun((-5,6,6),5.2,(1,.80,.53),.19)
sun((1,-3,2),1.26,(.37,.66,1),.6)
def mat(name,tint,shine=0,rough=.68):
    material=bpy.data.materials.new(name)
    material.use_nodes=True
    nodes=material.node_tree.nodes
    links=material.node_tree.links
    bs=nodes['Principled BSDF']
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=shine
    tex=nodes.new('ShaderNodeTexCoord')
    noise=nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=.19
    noise.inputs['Detail'].default_value=5
    links.new(tex.outputs['Object'],noise.inputs['Vector'])
    ramp=nodes.new('ShaderNodeValToRGB')
    for k,m in enumerate([.48,1.3]):
        ramp.color_ramp.elements[k].position=[.24,.74][k]
        ramp.color_ramp.elements[k].color=(*[v*m for v in tint],1)
    links.new(noise.outputs['Fac'],ramp.inputs['Fac'])
    links.new(ramp.outputs[0],bs.inputs['Base Color'])
    bump=nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value=.29
    bump.inputs['Strength'].default_value=.53
    links.new(noise.outputs[0],bump.inputs['Height'])
    links.new(bump.outputs[0],bs.inputs['Normal'])
    return material
slate=mat('Basalt',(.018,.037,.042))
ledge=mat('Slate',(.045,.066,.068))
cap=mat('Verde antico',(.062,.119,.126))
onyx=mat('Onyx',(.003,.01,.016))
patina=mat('Patina',(.005,.032,.044),.23)
gold=mat('Orichalcum',(.77,.399,.088),.47,.36)
brass=mat('Antique brass',(.35,.172,.04),.29)
floor=mat('Travertine',(.77,.397,.115))
pitch=math.radians(28)
# Cache the mesh per distinct dimension/material. Keep the lighting fixed as the block turns.
cache={}
def box(x,y,z,w,d,h,r,material,angle=0):
    key=(w,d,h,r,material.name)
    if key not in cache:
        X,Y,Z=w/2,d/2,h/2
        verts=[(a*X,b*Y,c*Z) for c in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        faces=[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
        mesh=bpy.data.meshes.new('Block')
        mesh.from_pydata(verts,[],faces)
        mesh.materials.append(material)
        cache[key]=mesh
    block=bpy.data.objects.new('Ashlar',cache[key])
    assembly.objects.link(block)
    block.location=(x,y,z)
    block.rotation_euler[2]=angle
    if r:
        mod=block.modifiers.new('Hewn edges','BEVEL')
        mod.width=r
        mod.segments=2
        mod.harden_normals=True
def frame(size,width,z,material,theta=0):
    for q in range(4):
        angle=theta+q*pi/2
        box(size*cos(angle),size*sin(angle),z,width,size*2+width,.57,.18,material,angle)
def tile(mask):
    box(0,0,-3.19,73,73,6.3,2,slate)
    box(0,0,-2.55,73,73,1.3,.5,brass)
    if not mask:
        box(0,0,2,73,73,7,2.2,ledge)
        box(0,0,5.05,70,70,2.5,.9,onyx)
        box(0,0,6.12,64,64,1.55,.72,patina)
        frame(31.7,.85,6.91,brass)
        frame(20.2,.68,7.02,onyx,pi/4)
        frame(17.25,1,7.05,brass,pi/4)
        frame(14,.9,7.05,onyx,pi/4)
        for q in range(4):
            a=q*pi/2
            for x,y,w,h in [(22,28,12,1.4),(28,22,1.4,12),(22,23,1.4,7),(24,20,5,1.4)]:
                box(x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),7,w,h,.72,.25,ledge,a)
        box(0,0,7.15,16,16,1.5,.6,onyx,pi/4)
        box(0,0,8,8,8,1.5,.6,gold,pi/4)
        box(0,0,8.8,3.6,3.6,.6,.24,brass,pi/4)
        return
    for j in range(4):
        cuts=[-36.6,-12.5,12.5,36.6] if j%2 else [-36.6,-23,0,23,36.6]
        for x0,x1 in zip(cuts,cuts[1:]):
            box((x0+x1)/2,(j-1.5)*18.3,.12,x1-x0-.22,18.1,2.6,.55,floor)
    for q in range(4):
        a=-q*pi/2
        def local(x,y,z,w,d,h,r,m):
            box(x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),z,w,d,h,r,m,a)
        def wall(x,w):
            local(x,28,4,w,17.7,6.6,.68,slate)
            local(x,28,6,w,17.78,1,.39,brass)
            local(x,28,9,w,17.2,6,1.38,ledge)
            local(x,28,12,w-.36,16.92,2.86,1.38,cap)
        wall(-28,17.05)
        if not mask & (1<<q):
            wall(-9.6,18.88)
            wall(9.6,18.88)
        else:
            for x in (-17.6,17.6):
                local(x,28,1.52,.82,16.6,.48,.15,brass)
        local(-28,28,13.4,9,9,.63,.28,ledge)
        local(-28,28,13.82,3,3,.8,.39,gold)
# Each angular interval ends at the next clockwise rotated bitmask.
def spin(mask,q):
    return ((mask<<q)|(mask>>(4-q)))&15
families=[0,1,3,5,7,15]
shapes={}
for base in families:
    assembly=bpy.data.collections.new(str(base))
    tile(base)
    for q in range(4):
        shapes.setdefault(spin(base,q),(assembly,q))
steps=12
columns,rows=(steps,16) if spins else (4,4)
spacing=112 if spins else 76
size=160 if spins else 228
for mask,(assembly,q) in shapes.items():
    for step in range(steps if spins else 1):
        block=bpy.data.objects.new('Tile',None)
        block.instance_type='COLLECTION'
        block.instance_collection=assembly
        scene.collection.objects.link(block)
        col,row=(step,mask) if spins else (mask%4,mask//4)
        block.location=((col-(columns-1)/2)*spacing,((rows-1)/2-row)*spacing/cos(pitch)-2.12,0)
        block.rotation_euler[2]=-pi/2*(q+step/steps)
cam=bpy.data.cameras.new('Orthographic')
cam.type='ORTHO'
cam.ortho_scale=max(rows,columns)*spacing
cam.clip_end=5000
camera=bpy.data.objects.new('Camera',cam)
scene.collection.objects.link(camera)
camera.location=(0,-2400*sin(pitch),2400*cos(pitch))
camera.rotation_euler=(pitch,0,0)
scene.camera=camera
scene.render.resolution_x=columns*size
scene.render.resolution_y=rows*size
scene.render.resolution_percentage=100
scene.render.filepath='/tmp/'+('spins' if spins else 'still')+'.png'
bpy.ops.render.render(write_still=True)
