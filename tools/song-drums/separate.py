"""Step 1 of 3: take the drums out of every finished song (needs: pip install demucs, ffmpeg; about 90 s a song on 2 cores).
   python3 tools/song-drums/separate.py [song ids]     Writes <work>/drums/<id>.npy, skips songs that are done.
   Work folder: $SONG_DRUMS_WORK, default /tmp/song-drums. Then: python3 tools/song-drums/hits.py"""
import json,sys,time,subprocess,numpy as np,torch,os
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); WORK=os.environ.get('SONG_DRUMS_WORK','/tmp/song-drums'); os.makedirs(WORK+'/drums',exist_ok=True)
open(WORK+'/tracks.json','w').write(subprocess.run(['node',HERE+'/tracks.js'],check=True,capture_output=True,text=True).stdout)
from demucs.pretrained import get_model
from demucs.apply import apply_model
torch.set_num_threads(2)
T=json.load(open(WORK+'/tracks.json'))
bag=get_model('htdemucs_ft'); m=bag.models[0]; m.eval(); print('sources',m.sources,'sr',m.samplerate,flush=True)
only=sys.argv[1:]
for t in T:
    if only and t['id'] not in only: continue
    out=WORK+f"/drums/{t['id']}.npy"
    if os.path.exists(out): continue
    raw=subprocess.run(['ffmpeg','-v','error','-i',ROOT+'/'+t['file'],'-f','f32le','-ac','2','-ar','44100','-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.float32).reshape(-1,2).T.copy()
    x=torch.from_numpy(x); ref=x.mean(0); mu,sd=ref.mean(),ref.std()+1e-8; t0=time.time()
    with torch.no_grad(): y=apply_model(m,((x-mu)/sd)[None],shifts=0,split=True,overlap=0.2,num_workers=0,progress=False)[0]
    d=(y[m.sources.index('drums')]*sd).numpy(); np.save(out,d.astype(np.float32)); print(t['id'],x.shape[1]/44100,'s in',round(time.time()-t0),'s',flush=True)
print('all done',flush=True)
