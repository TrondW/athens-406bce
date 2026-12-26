#!/usr/bin/env python3.11
"""final.py FILM.mp4   length, sound, black and frozen frames, and whether each cut falls where the music does"""
import sys,subprocess,json,re,numpy as np
f=sys.argv[1];run=lambda *a:subprocess.run(a,capture_output=True,text=True)
p=json.loads(run('ffprobe','-v','error','-count_packets','-show_entries','stream=codec_name,width,height,nb_read_packets,duration,pix_fmt,color_space,r_frame_rate,sample_rate:format=duration,size,bit_rate','-of','json',f).stdout)
for s in p['streams']:print({k:v for k,v in s.items()})
print('%.1f MB'%(int(p['format']['size'])/1e6))
a=subprocess.Popen(['ffmpeg','-hide_banner','-nostats','-i',f,'-vn','-af','ebur128=peak=true','-f','null','-'],stderr=subprocess.PIPE,text=True)
W,H=192,108
v=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={W}:{H}:flags=area,format=gray','-f','rawvideo','-'],capture_output=True).stdout
x=np.frombuffer(v,np.uint8).reshape(-1,H,W).astype(np.float32);d=np.abs(np.diff(x,axis=0)).mean((1,2));m=x.mean((1,2))
print(len(x),'frames; dark (<14):',[(round(i/30,2)) for i in np.where(m<14)[0]][:3],'…',int((m<14).sum()),'frames')
still=np.where(d<.02)[0]
runs=[];
for i in still:
    if runs and i==runs[-1][1]+1:runs[-1][1]=i
    else:runs.append([i,i])
print('standing still:',[(round(a/30,2),round((b+1)/30,2)) for a,b in runs if b-a>=2])
import statistics
med=np.array([np.median(d[max(0,i-6):i+7]) for i in range(len(d))]);cut=[i+1 for i in range(len(d)) if d[i]>8 and d[i]>4*med[i]+3]
print('cuts at',[round(i/30,3) for i in cut])
e=a.communicate()[1];t=e[e.rindex('Summary'):];print(re.sub(r'\s+',' ',t))
