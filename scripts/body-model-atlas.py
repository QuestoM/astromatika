"""Pack selected BodyParts3D 3.0 organs into self-contained little-endian mesh data.

Run python scripts/body-model-atlas.py /path/to/BodyParts3D_3.0_obj_99.zip.
See BODY_MODEL_SOURCES.md for credit, limitations, and build requirements.
"""
from base64 import b64encode
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile

import fast_simplification
import numpy as np
from scipy.spatial import cKDTree

SOURCE = ZipFile(sys.argv[1])
DEST = Path(__file__).resolve().parents[1] / 'assets' / 'body-model-atlas.js'
groups = {}

# Positive X = person's left. Convert Z-up millimetres to the diagram's
# Y-up frame, fit longitudinally to the landmarks of the clothed figure.
def fit(p, region):
    x, front, h = p[:, 0], -p[:, 1], p[:, 2]
    if region == 'head':
        return np.column_stack([(x+1)*.146, 150+(h-1436)*.133, (front-97)*.121])
    if region == 'arm':
        y = np.interp(h, [805, 1046, 1347, 1398], [87,112,138,142])
        offset = np.interp(h, [805, 1046, 1347, 1398], [-35,-28.9,-20.5,-18])
        mid = np.interp(h, [805, 1046, 1347, 1398], [-236,-213,-167,-152])
        depth = np.interp(h, [805,1046,1347], [101,71,73])
        return np.column_stack([offset+(x-mid)*.10, y, (front-depth)*.099])
    if region == 'leg':
        y = np.interp(h, [0,400,850], [1,40,83])
        offset = np.interp(h, [0,395,700,850], [-12,-11.65,-10,-10])
        mid = np.interp(h, [0,395,700,850], [-88,-83,-96,-92])
        return np.column_stack([offset+(x-mid)*.095, y, (front-75)*.096])
    y = np.interp(h, [820,1000,1085,1200,1280,1380,1470,1510], [99.2,105,110,119,129,139,154,159])
    z = (front-99)*.103
    if region == 'belly':
        # Give intestinal loops room in the short gap between the diaphragm
        # and waistband without changing the relative position of the liver.
        y = np.interp(h, [850,985,1070,1160,1200,1280], [99.1,106.7,111.6,116.5,119,129])
    if region == 'heart':
        z += 1.55
    if region == 'neck':
        z -= .85
    return np.column_stack([(x+1)*.132, y, z])

def unit(v):
    return v/np.maximum(1e-10,np.linalg.norm(v,axis=1)[:,None])

def component(part, region, budget):
    code = 'FMA'+part if part[0].isdigit() else part
    text = SOURCE.read('BodyParts3D_3.0_obj_99/'+code+'.obj').decode().splitlines()
    original = np.fromstring(' '.join(s[2:] for s in text if s.startswith('v ')),sep=' ').reshape((-1,3))
    faces = np.fromstring(' '.join(re.sub('//[0-9]+','',s[2:]) for s in text if s.startswith('f ')),sep=' ',dtype=np.int32).reshape((-1,3))-1
    # The archive repeats geometry vertices along shading seams. Weld them
    # before simplification to preserve closed contours and smooth lighting.
    original, lookup = np.unique(original.round(4),axis=0,return_inverse=True)
    faces = lookup.reshape(-1)[faces].astype(np.int32)
    if len(faces)>budget:
        original,faces = fast_simplification.simplify(original, faces, target_count=budget, agg=6)
    used,remap = np.unique(faces,return_inverse=True)
    faces = remap.reshape((-1,3)).astype(np.int32)
    coords = fit(original[used],region)
    if part in {'7206','7207','7208','14543nsn'}:
        # Preserve the tube shapes while taking the sharpest corners off
        # heavily reduced small structures in the source.
        i,j = faces.ravel(), np.roll(faces,-1,axis=1).ravel()
        for step in [.43,-.33,.43,-.32]:
            total = np.zeros_like(coords)
            np.add.at(total,i,coords[j])
            coords += step*(total/np.maximum(1,np.bincount(i))[:,None]-coords)
    a,b,c = coords[faces].transpose((1,0,2))
    normals = np.zeros_like(coords)
    face_normals = np.cross(b-a,c-a)
    for i in range(3):
        np.add.at(normals,faces[:,i],face_normals)
    normals = unit(normals)
    empty = np.linalg.norm(normals,axis=1)<.8
    normals[empty] = [0,0,1]
    return coords,normals,faces

def add(name, region, *palettes):
    positions,normals,triangles,rgb = [],[],[],[]
    total = 0
    for tint,budget,ids in palettes:
        for n in ids.split():
            v,normal,t = component(n,region,budget)
            positions.append(v)
            normals.append(normal)
            triangles.append(t+total)
            rgb.extend([[int(tint[i:i+2],16) for i in (0,2,4)]]*len(v))
            total += len(v)
    points,norms = np.vstack(positions), np.vstack(normals)
    # Creases and neighbouring tissue block light. Bake this once so that
    # schools with software rendering see the same volume as WebGL devices.
    tree = cKDTree(points)
    d,idx = tree.query(points, k=32)
    delta = points[idx]-points[:,None,:]
    shadow = np.maximum(0,np.einsum('ijk,ik->ij',delta,norms)/(.025+d))
    ao = 1-np.minimum(.49, (shadow/(1+d*.37)).mean(axis=1)*1.77)
    colors = np.clip(np.rint(np.asarray(rgb)*ao[:,None]),0,255).astype('u1')
    verts = np.empty((len(points),12),dtype='u1')
    verts[:,:6] = np.ascontiguousarray(np.rint(points*160), dtype='<i2').view('u1')
    verts[:,6:9] = np.rint(127*norms).astype('i1').view('u1')
    verts[:,9:] = colors
    assert len(verts)<65536 and np.abs(points).max()<204
    indices = np.vstack(triangles).astype('<u2')
    print(name,total,len(indices),flush=True)
    groups[name] = [total, b64encode(verts.tobytes()+indices.tobytes()).decode()]

add('brain','head',
    ('f28d8a',860,'72655 72654 72656 72653 72701 72702 72661 72662'),
    ('f8a285',810,'72669 72668 72667 72666 72665 72670 BP50 BP49'),
    ('e889a9',710,'72685 72686 72801 72804 72800 72805 72688 72687 72689 72690'),
    ('ed7e78',810,'72975 72976'),
    ('e07962',2100,'67944'),('ffbb79',440,'67943 62004 61993nsn'))
add('heart','heart',('ce3146',7900,'7274'),
    ('ffac65',680,'3895 3802 3862nsn 3818 4685'),('8280c9',460,'4707 4706 4713 71567'),
    ('ec4954',850,'3736 3768'),('438aed',660,'4720 10951'))
add('pulmonary','heart',('478fe8',4600,'66326'),('f04452',4400,'66643'))
add('lungs','trunk',('fc9392',2150,'7333 7370'),('ef848e',1880,'7383'),('e27685',2060,'7337 7371'))
add('trachea','trunk',('9adddc',1470,'7394'))
add('belly','belly',('efa851',680,'7131'),('ff9d71',1670,'7148'),('b04c43',2040,'7197'),
    ('80cc73',540,'7202'),('ffb043',850,'7198nsn'),('923657',720,'7196'),('c44d56',920,'7204 7205'),
    ('ffb77a',3900,'7206 7207 7208'),('ed7a5c',4700,'14543nsn'))
add('skull','head',('ffefca',1220,'53650 53655 53656 52788 53647 52789 53646 53649 53648 52748 52892 52893 52740 53645 54738 9710 54737 52736 52735 52734 52739 52738'),
    ('d78f79',560,'59764 59763'),
    ('fffcee',196,'57143 57142 57140 57141 55680 55694 55695 55681 55697 55683 55682 55692 55686 55687 55693 55691 55690 55689 55688 55703 55700 55704 55705 55698 55699 55706 55798 55799'))
add('ribcage','trunk',('fff1cb',430,'8283 8472 8310 8148 7957 8229 7909 8364 8445 7882 8066 8093 7488 8391 7987 7487 7486 8202 8039 8175 8012 8532 8533 8531 8256 7857 8534'),
    ('f7dfb6',790,'13322 13323 13395 13396'))
add('cartilage','trunk',('a3dbd5',180,'7875 7886 7913 7976 8070 8194 8248 BP28'))
add('spine','neck',('ffe7b7',440,'12519 12520 12521 12522 12523 12524 12525 9165 9187 9209 9248 9922 9945 9968 9991 10014 10037 10059 10081 13072 13073 13074 13075 13076'))
add('arm','arm',('fff0c5',830,'23130 23464 23467'))
add('leg','leg',('fff0c5',1140,'24474 24477 24480 24486'))
add('armMuscles','arm',('df5350',770,'34680 34682 34684 37695 37697 37699'),('f87964',980,'37684 37686 38486'))
add('legMuscles','leg',('d24847',790,'38932 38930 22558 45888 22358'),('ee765b',930,'38928 45960 45957 22544 22354'),('ffceae',390,'258847'))

credit = '// BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International\n'
credit += '// Educational adaptation: selected parts, rescaled, simplified, mirrored limbs, coloured. See BODY_MODEL_SOURCES.md.\n'
DEST.write_text(credit+'export default '+json.dumps(groups,separators=(',\n',':'))+';\n')
