#!/usr/bin/env python3
"""Finish the Live code deck songs for ORBIT: gentle tone match, a level that rises into the drop, -13 dB RMS like every other deck track, MP3 and manifest entry.
python3 tools/deck-songs/master.py OUT_DIR [ids]   (after render.js), then python3 tools/build_songs_ai.py"""
import json,os,subprocess,sys
import numpy as np
from scipy.signal import lfilter
HERE=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.dirname(os.path.dirname(HERE)); D=sys.argv[1]; sys.path.insert(0,os.path.join(REPO,'tools')); from add_song import level
SR=44100
META={'firstlight':('First Light','house','D major','Trance · chopped voice',4,dict(hi=4.5,air=3.5,low=0)),
 'cloudhopper':('Cloud Hopper','house','E minor','Hard trance · big lead',5,dict(hi=4.5,air=4,low=0)),
 'paperhearts':('Paper Hearts','garage','B minor','Breakbeat · chopped voice',4,dict(hi=3.5,air=3,low=0)),
 'slowhaze':('Slow Haze','soul','D major','Chill beat · soft bells',2,dict(hi=5,air=5,low=0)),
 'himandher':('Him and Her','house','G# minor','Bouncy garage · two voices',4,dict(hi=2,air=2,low=0)),
 'backontop132':('Back On Top 132','garage','C minor','UK garage · melodic vocal chops',4,dict(hi=0,air=0,low=0)),
 'himandher125':('Him and Her 1.25x','garage','G# minor','Skippy garage · two voices',4,dict(hi=2,air=2,low=0)),
 'himandher15':('Him and Her 1.5x','garage','G# minor','Slow sway · half of 194',4,dict(hi=2,air=2,low=0)),
 'himandherall':('Him and Her all three speeds','house','G# minor','All speeds at once · bouncy garage',4,dict(hi=2,air=2,low=0))}
# what the narrow deck title on a phone shows first, for songs whose names start the same
SHORT={'himandher125':'1.25x Him and Her','himandher15':'1.5x Him and Her','himandherall':'All speeds Him and Her'}
LIFT={'mixin':-1.5,'verse':-1.8,'build':-1.8,'drop':0,'drop2':0.3,'break':-0.5,'mixout':-1.2}
def shelf(x,db,f0,high=True):
    if not db: return x
    A=10**(db/40); w=2*np.pi*f0/SR; c=np.cos(w); q=np.sin(w)/2*np.sqrt(2); s=2*np.sqrt(A)*q; k=-1 if high else 1
    b=[A*((A+1)-k*(A-1)*c+s),k*2*A*((A-1)-k*(A+1)*c),A*((A+1)-k*(A-1)*c-s)]; a=[(A+1)+k*(A-1)*c+s,-k*2*((A-1)+k*(A+1)*c),(A+1)+k*(A-1)*c-s]
    return lfilter(b,a,x,axis=0)
S=json.loads(subprocess.run(['node','-e',f'console.log(JSON.stringify(require("{HERE}/songs.js").SONGS.map(({{id,bpm,bars,sections}})=>({{id,bpm,bars,sections}}))))'],capture_output=True,text=True,check=True).stdout)
for s in S:
    if len(sys.argv)>2 and s['id'] not in sys.argv[2:]: continue
    title,style,key,sub,energy,eq=META[s['id']]; bar=240/s['bpm']; n=int(round(s['bars']*bar*SR))
    x=np.fromfile(f"{D}/{s['id']}.f32",dtype=np.float32).reshape(-1,2).astype(np.float64)[:n]
    x=shelf(shelf(x,eq['hi'],2200),eq['air'],7000)
    g=np.zeros(n); dropped=False
    for c in s['sections']:
        a,b=int(c['bar']*bar*SR),int((c['bar']+c['bars'])*bar*SR); v=LIFT[c['sec']]
        if c['sec']=='verse' and dropped: v=-0.6   # after the drop the groove stays up
        dropped|=c['sec'].startswith('drop'); g[a:b]=v
    k=int(.012*SR); g=np.convolve(np.pad(g,(k,k),'edge'),np.ones(k)/k,'same')[k:-k]
    x*=10**(g/20)[:,None]; f=int(.03*SR); x[-f:]*=np.linspace(1,0,f)[:,None]
    y,shaped=level(np.vstack([np.zeros((int(.05*SR),2)),x,np.zeros((int(.6*SR),2))])); first=.05
    loud=np.where(np.abs(y).max(1)>.03)[0][0]/SR
    secs=[dict(c) for c in s['sections']]
    out=os.path.join(REPO,'tracks',s['id']+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','160k',out],input=y.astype(np.float32).tobytes(),check=True)
    e={'lead':round(max(0.0,first-loud),3),'id':s['id'],'title':title,'style':style,'bpm':s['bpm'],'key':key,'file':f"tracks/{s['id']}.mp3",'first':first,'bars':s['bars'],'duration':round(len(y)/SR,3),'swing':0,'sections':secs,
       'rmsDb':round(float(20*np.log10(np.sqrt((y**2).mean()))),1),'peakDb':round(float(20*np.log10(abs(y).max())),1),'shapedPct':round(shaped,2),'made':'code','energy':energy,'sub':sub,'kb':os.path.getsize(out)//1024}
    if s['id'] in SHORT: e['short']=SHORT[s['id']]
    json.dump(e,open(os.path.join(REPO,'tools','ai-songs',s['id']+'.json'),'w'),ensure_ascii=False); print(json.dumps(e,ensure_ascii=False)[:230],e['duration'],e['rmsDb'],e['peakDb'],'shaped',e['shapedPct'],e['kb'],'KB')
