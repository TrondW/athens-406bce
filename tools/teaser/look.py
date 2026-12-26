#!/usr/bin/env python3.11
"""look.py OUT.jpg SHOT START t…   finished frames, picture and lettering together, before the cut"""
import json,cv2,numpy as np,subprocess,sys
o,s,a,*ts=sys.argv[1:];a=float(a);k=json.load(open('type/map.json'));r=[]
night=np.array([10,17,13],np.float32)
for t in map(float,ts):
    b=subprocess.run(['ffmpeg','-v','error','-ss',str(t-a),'-i',f'shots/{s}.mp4','-frames:v','1','-vf','scale=1920:1080:flags=area,format=bgr24','-f','rawvideo','-'],capture_output=True).stdout
    b=np.frombuffer(b,np.uint8).reshape(1080,1920,3).astype(np.float32)
    n=k[int(t*30+1e-6)]
    if n:x=cv2.resize(cv2.imread('type/'+n,-1),(1920,1080),interpolation=cv2.INTER_AREA);m=x[:,:,3:]/255.;b=b*(1-m)+x[:,:,:3]*m
    r.append(np.clip(b,0,255).astype(np.uint8))
if len(r)%2:r.append(r[-1]*0)
cv2.imwrite(o,cv2.resize(np.vstack([np.hstack(r[i:i+2]) for i in range(0,len(r),2)]),(2400,675*(len(r)//2)),interpolation=cv2.INTER_AREA),[1,90])
