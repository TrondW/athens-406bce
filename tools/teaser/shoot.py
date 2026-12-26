#!/usr/bin/env python3.11
"""shoot.py MODE shots.json ID [--every N] [--size WxH] [--blur N] [--fps 30] [--sheet N]   films one shot of the list; a sheet of N pictures beside it"""
import sys,json,os,subprocess
D=os.getcwd();T=os.path.dirname(os.path.abspath(__file__));a=sys.argv[1:]
def opt(n,d):
    if '--'+n in a:
        i=a.index('--'+n);v=a[i+1];del a[i:i+2];return v
    return d
every=int(opt('every',1));size=opt('size','960x540');blur=int(opt('blur',1));fps=int(opt('fps',30));sheet=int(opt('sheet',0));tail=opt('out','prev');t=opt('timeout','580')
mode,lst,*ids=a;shots={s['id']:s for s in json.load(open(lst))}
for i in ids:
    s=dict(shots[i]);play=s.pop('play',False);js=s.pop('js',None);out=f'{D}/{tail}/{i}.mp4'
    o={'shot':s,'out':out,'fps':fps,'blur':blur,'every':every,'size':[int(v) for v in size.split('x')],'play':play}
    if js:o['js']=js
    if s.get('ui'):o['size']=[1280,720];o['dsf']=int(size.split('x')[0])/1280;o['blur']=1
    f=f'{D}/o-{os.getpid()}.json';json.dump(o,open(f,'w'));r=subprocess.run(['node',T+'/ask.mjs',D,mode,'@'+f,t],capture_output=True,text=True);os.remove(f);print(i,r.stdout.strip()[-700:])
    if sheet and os.path.exists(out):
        n=int(subprocess.check_output(['ffprobe','-v','error','-count_packets','-select_streams','v','-show_entries','stream=nb_read_packets','-of','csv=p=0',out]).decode().strip().strip(','))
        k=max(1,n//sheet);c=min(4,sheet);subprocess.run(['ffmpeg','-y','-loglevel','error','-i',out,'-vf',f"select='not(mod(n\\,{k}))',scale=640:-2,tile={c}x{-(-sheet//c)}",'-frames:v','1',f'{D}/{tail}/{i}.jpg'])
