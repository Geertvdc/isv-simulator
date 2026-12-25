import sys
from PIL import Image
out,*fs=sys.argv[1:]
W=900
ims=[Image.open(f).convert('RGB') for f in fs]
ims=[i.resize((W,int(i.height*W/i.width))) for i in ims]
rows=[ims[k:k+2] for k in range(0,len(ims),2)]
H=sum(max(i.height for i in r)+8 for r in rows)
s=Image.new('RGB',(W*2+8,H),'#111'); y=0
for r in rows:
    for k,i in enumerate(r): s.paste(i,(k*(W+8),y))
    y+=max(i.height for i in r)+8
s.save(out)
