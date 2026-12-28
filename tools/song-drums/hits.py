"""Step 2 of 3: find every kick, snare / clap and hat, and write js/hits.js and tracks/drums/<id>.mp3.
   python3 tools/song-drums/hits.py          all songs separated so far (also prints each song's drum pattern, bar by bar: read it)
   Step 3: node tests/qa-keys.js             checks every note, and that a hit gives the song back exactly."""
import json,sys,os,subprocess,numpy as np
from scipy.signal import butter,sosfiltfilt
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); WORK=os.environ.get('SONG_DRUMS_WORK','/tmp/song-drums')
SR=44100; HOP=64; FR=SR/HOP
T={t['id']:t for t in json.load(open(WORK+'/tracks.json'))}
def env(x,lo,hi,sm):
    sos=butter(4,[lo,hi],btype='band',fs=SR,output='sos') if hi<SR/2-500 else butter(4,lo,btype='high',fs=SR,output='sos')
    y=np.sqrt((sosfiltfilt(sos,x,axis=1)**2).sum(0)); n=len(y)//HOP; y=y[:n*HOP].reshape(n,HOP); y=np.sqrt((y**2).mean(1))
    k=max(1,int(sm*FR)); return np.convolve(y,np.ones(k)/k,'same') if k>1 else y
def analyse(id):
    t=T[id]; D=np.load(WORK+f'/drums/{id}.npy').astype(np.float64)
    B={'low':env(D,38,110,.006),'body':env(D,170,450,.004),'clap':env(D,750,2300,.003),'crack':env(D,1400,5000,.003),'high':env(D,8000,22000,.003)}
    unit=60/t['bpm']/4; first=t['first'] if t['made']=='ai' else t['first']+t['lead']
    n=len(B['low']); steps=int(min(t['bars']*16,(n/FR-first)/unit-1)); att={}
    pre=int(.018*FR); post=int(.028*FR)
    for k,e in B.items():
        # attack: how much louder just after than just before, at every frame
        c=np.concatenate([[0],np.cumsum(e)]); f=np.arange(n)
        a=(c[np.minimum(f+post,n)]-c[f])/post; b=(c[f]-c[np.maximum(f-pre,0)])/pre
        att[k]=np.maximum(0,a-b)
    ref={k:np.percentile(np.array([att[k][max(0,int((first+s*unit-.02)*FR)):int((first+s*unit+.03)*FR)+1].max() for s in range(steps)]),96)+1e-9 for k in att}
    out=[]
    for s in range(steps):
        c=first+s*unit; w=min(.036,unit*.33); i0=max(0,int((c-w)*FR)); i1=min(n,int((c+w)*FR)+1)
        if i1<=i0: continue
        v={k:att[k][i0:i1].max()/ref[k] for k in att}
        z=sum(att[k][i0:i1]/ref[k]*q for k,q in (('low',1),('clap',.5),('crack',1),('high',.7),('body',.6)))
        j=i0+int(z.argmax()); out.append((s,v['low'],v['body'],v['crack'],v['high'],(j/FR-c)*1000,v['clap']))
    return t,np.array(out),ref,B
B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
def lvl(v,a,b,c): return 0 if v<a else 1 if v<b else 2 if v<c else 3
def dec(path):
    raw=subprocess.run(['ffmpeg','-v','error','-i',path,'-f','f32le','-ac','2','-ar','44100','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).reshape(-1,2).T.astype(np.float64)
def mix(id): return dec(ROOT+'/'+T[id]['file'])
def gamebars(t): return int(min(t['bars'],max(8,round(90/(240/t['bpm'])/4)*4)))
def song(id):
    t,o,ref,B=analyse(id); n=len(o); st=o[:,0].astype(int)
    low,body,crack,high=o[:,1],o[:,2],o[:,3],o[:,4]
    hit=np.maximum(body,np.maximum(crack,o[:,6])); K=np.array([lvl(v,.32,.5,.75) if hit[i]>=.25 else 0 for i,v in enumerate(low)]) # a kick has a knock; a bass swell has none
    sn=np.minimum(o[:,6],crack) # a clap or snare is loud at 750-2300 Hz and above; a hat only above, a kick's click only below
    # how clap-like is the kick on its own? A clap on top of a kick has to beat that.
    alone=sn[(st%8==0)&(K>=2)]; two=sn[(st%8==4)&(K>=2)]; c0=np.median(alone) if len(alone)>8 else 0; c1=np.median(two) if len(two)>8 else 1; clap=c1>=1.2*c0
    S=np.array([lvl(v if K[i]<2 else (v if clap and v>=1.2*c0 else 0),.5,.66,.85) for i,v in enumerate(sn)]); hats=20*np.log10(ref['high'])>-37
    H=np.array([0 if S[i]>=2 or not hats else lvl(high[i],.3,.45,.7) for i in range(n)])
    if not clap and (H[(st%4==2)]>=2).mean()<.3: S=np.where((st%8==4)&(K>=2),K,S) # nothing but kicks: beats 2 and 4 go to the other pad
    unit=60/t['bpm']/4; first=t['first'] if t['made']=='ai' else t['first']+t['lead']
    D=np.load(WORK+f'/drums/{id}.npy')
    # exact start of every hit: the moment the drum track jumps the most (low, middle and high bands together)
    fr=FR; bd=[(env(D.astype(np.float64),lo,hi,.0025),w) for lo,hi,w in ((38,150,.7),(300,3000,1),(6000,22000,.8))]; tot=None; g=int(.004*fr)
    for e,w in bd:
        rf=20*np.log10(np.percentile(e,99)+1e-9); d=np.maximum(20*np.log10(e+1e-9),rf-34); rise=np.zeros(len(d)); rise[g:-g]=np.clip(d[2*g:]-d[:-2*g],0,34); tot=rise*w if tot is None else tot+rise*w
    off=np.full(n,np.nan)
    for i in range(n):
        if not (K[i]>=2 or S[i]>=2 or H[i]>=2): continue
        c=(first+i*unit)*fr; a=max(0,int(c-.036*fr)); b=min(len(tot),int(c+.045*fr))
        if b-a<20: continue
        w=tot[a:b]; off[i]=((a+int(w.argmax()))/fr-(first+i*unit))*1000
    med=[]
    for p in range(16):
        v=off[(st%16==p)&~np.isnan(off)]; med.append(np.median(v) if len(v)>=4 else np.nan)
    ev=np.nanmedian([med[p] for p in range(0,16,2)]) if not all(np.isnan(med[p]) for p in range(0,16,2)) else 0
    od=[med[p] for p in range(1,16,2) if not np.isnan(med[p])]; odd=np.median(od) if od else ev
    med=[(ev if p%2==0 else odd) if np.isnan(med[p]) else med[p] for p in range(16)]
    O=np.array([med[i%16] if np.isnan(off[i]) or abs(off[i]-med[i%16])<4 else off[i] for i in range(n)]); O=np.clip(O,-46,46)
    at=np.array([i*unit+O[i]/1000 for i in range(n)]) # a low bump less than 0.1 s after a strong hit is that hit's tail, not another kick
    for i in range(1,n):
        if K[i] and S[i]<2 and H[i]<2 and max(K[i-1],S[i-1])>=2 and at[i]-at[i-1]<.1: K[i]=0
    dev=np.nanpercentile(np.abs(off-np.array([med[i%16] for i in range(n)])),[50,80,95])
    x=mix(id); L=min(x.shape[1],D.shape[1]); M=x[:,:L]-D[:,:L]
    en=env(M,200,5000,.006); f=np.arange(len(en)); c=np.concatenate([[0],np.cumsum(en)]); pre,post=int(.03*FR),int(.05*FR); N=len(en)
    a=np.maximum(0,(c[np.minimum(f+post,N)]-c[f])/post-(c[f]-c[np.maximum(f-pre,0)])/pre)
    mv=np.array([a[max(0,int((first+s*unit-.03)*FR)):int((first+s*unit+.04)*FR)+1].max() if (first+s*unit)*FR<N-50 else 0 for s in range(n)]); r=np.percentile(mv,93)+1e-9
    Mv=[lvl(v/r,.3,.5,.8) for v in mv]
    bars=n//16; lv=[float(20*np.log10(np.sqrt((x[:,int((first+b*16*unit)*SR):int((first+(b+1)*16*unit)*SR)]**2).mean())+1e-9)) for b in range(bars)]
    return dict(info=f'c0 {c0:.2f} c1 {c1:.2f} clap {clap} hats {hats}',id=id,bars=bars,first=round(first,4),med=[round(float(v),1) for v in med],h=''.join(B64[K[i]*16+S[i]*4+H[i]] for i in range(n)),o=''.join(B64[int(np.clip(round((O[i]+48)/1.5),0,63))] for i in range(n)),m=''.join(str(v) for v in Mv),lv=[round(v,1) for v in lv],dev=[round(float(v),1) for v in dev],K=K,S=S,H=H)
def show(r):
    K,S,H=r['K'],r['S'],r['H']; t=T[r['id']]; print(f"\n== {r['id']} {t['style']} {t['bpm']} {r['info']} game {gamebars(t)} of {t['bars']} off {r['med']} dev50/80/95 {r['dev']}")
    secs={s['bar']:s['sec'] for s in t['sections']}
    for b in range(r['bars']):
        if b%8==0: print()
        i=b*16; print(f"{b:2d}{secs.get(b,'')[:6]:>7} {r['lv'][b]:6.1f} "+''.join('#' if K[j]>=2 and S[j]>=2 else 'K' if K[j]>=2 else 'S' if S[j]>=2 else 'k' if K[j] else 's' if S[j] else 'h' if H[j]>=2 else '.' if H[j] else ' ' for j in range(i,i+16))+'|', end='   ' if b%2==0 else '\n')
if __name__=='__main__':
    os.makedirs(ROOT+'/tracks/drums',exist_ok=True); lines=[]
    for id,t in T.items():
        if not os.path.exists(WORK+f'/drums/{id}.npy'): print('missing',id); continue
        r=song(id); show(r); out=ROOT+f'/tracks/drums/{id}.mp3'
        if not os.path.exists(out): # only as long as a set lasts, at the song's own level, by the same encoder: the two must line up to the sample
            D=np.load(WORK+f'/drums/{id}.npy'); n=min(D.shape[1],int((r['first']+(gamebars(t)+1)*240/t['bpm']+.5)*SR)); x=D[:,:n].copy(); k=int(.02*SR); x[:,-k:]*=np.linspace(1,0,k)
            subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','2','-i','-','-c:a','libmp3lame','-b:a','112k',out],input=x.T.astype(np.float32).tobytes(),check=True)
        lines.append(f"  {id}: {{ first: {r['first']}, h: '{r['h']}', o: '{r['o']}', m: '{r['m']}' }}")
    open(ROOT+'/js/hits.js','w').write("/* ORBIT DJ — every real drum hit in every song, made by tools/song-drums. One character per 16th note:\n * h = how strong the kick, snare / clap and hat are (2 bits each), o = where the hit really starts (1.5 ms steps around the beat grid),\n * m = how strongly the music moves (0-3). Read by js/keys.js. */\nwindow.ORBIT_HITS = {\n"+',\n'.join(lines)+'\n};\n')
