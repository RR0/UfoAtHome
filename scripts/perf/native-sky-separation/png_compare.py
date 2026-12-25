"""Read-only PNG comparison using stdlib. No image edits, scaling or GPU."""
import struct,zlib,pathlib,json,sys

def png(path):
 b=path.read_bytes();p=8;data=[]
 while p<len(b):
  n=struct.unpack('>I',b[p:p+4])[0];kind=b[p+4:p+8];payload=b[p+8:p+8+n];p+=12+n
  if kind==b'IHDR':w,h,depth,color,_,_,interlace=struct.unpack('>IIBBBBB',payload)
  if kind==b'IDAT':data.append(payload)
 assert depth==8 and color in(2,6) and interlace==0
 c=3 if color==2 else 4;stride=w*c;raw=zlib.decompress(b''.join(data));out=bytearray(h*stride);pos=0
 for y in range(h):
  f=raw[pos];pos+=1;row=raw[pos:pos+stride];pos+=stride;base=y*stride
  for x,v in enumerate(row):
   a=out[base+x-c] if x>=c else 0;bb=out[base+x-stride] if y else 0;cc=out[base+x-stride-c] if y and x>=c else 0
   if f==1:v+=a
   elif f==2:v+=bb
   elif f==3:v+=(a+bb)//2
   elif f==4:
    q=a+bb-cc;da,db,dc=abs(q-a),abs(q-bb),abs(q-cc);v+=a if da<=db and da<=dc else(bb if db<=dc else cc)
   out[base+x]=v&255
 return w,h,c,out
if __name__=='__main__':
 a,b=map(pathlib.Path,sys.argv[1:3]);w,h,c,p=png(a);ww,hh,cc,q=png(b);assert(w,h,c)==(ww,hh,cc)
 changed=0;maximum=0;bbox=[w,h,0,0];skyChanged=0;skyComponents=0
 for y in range(min(1126,h)):
  for x in range(w):
   i=(y*w+x)*c;d=max(abs(p[i+k]-q[i+k]) for k in range(3));maximum=max(maximum,d)
   if d:changed+=1;bbox=[min(bbox[0],x),min(bbox[1],y),max(bbox[2],x),max(bbox[3],y)]
   if x>=1200 and y<300:skyComponents+=3;skyChanged+=sum(p[i+k]!=q[i+k] for k in range(3))
 print(json.dumps({'size':[w,h],'changedPixelsInCanvas':changed,'maxRgb8Difference':maximum,'changedBoundingBox':bbox,'fixedSkyRegion':[1200,0,w,300],'skyChangedComponents':skyChanged,'skyComponents':skyComponents,'note':'Same displayed sky pixels corroborate equal finishing/exposure in this pair; no independent radiometric calibration or global quality proof.'},indent=2))
