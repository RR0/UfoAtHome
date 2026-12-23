import {CLOUD_FIELD_SCALE_M} from "../../src/engine/atmosphere/CloudField.js"

/** Diagnostic coupled Tnew-Told bounds. Requires CLOUD_TRANSMISSION_BOUNDS.
 * Raw delta vertices must be the exact differences of the two physical HalfFloat
 * grids. Mapping drift is bounded separately; equal scalar through values or
 * texture identities never prove unchanged transmission. Float32 pads remain
 * engineering allowances for this interpolated model, not universal proofs.
 */
export const GPU_CLOUD_TRANSMISSION_DIFFERENCE=`
struct GcdField{vec3 eye;vec3 mapEye;vec3 projection;vec3 ray;float through;};
uniform GcdField gcdOld,gcdNew;
uniform highp sampler2D gcdOldMap,gcdNewMap,gcdDeltaMap;
uniform highp usampler2D gcdOldEven,gcdOldOdd,gcdNewEven,gcdNewOdd,gcdDeltaEven,gcdDeltaOdd;
struct GcdMapping{vec3 base;vec3 speed;};
bool gcdFinite(vec3 x){return !any(isnan(x))&&!any(isinf(x));}
vec2 gcdPad(vec2 r,float magnitude){if(magnitude==0.)return r;float e=.000004*magnitude+1.e-36;return r+vec2(-e,e);}
vec2 gcdProduct(vec2 a,vec2 b){vec4 p=vec4(a.x*b.x,a.x*b.y,a.y*b.x,a.y*b.y);float m=max(max(abs(p.x),abs(p.y)),max(abs(p.z),abs(p.w)));return gcdPad(vec2(min(min(p.x,p.y),min(p.z,p.w)),max(max(p.x,p.y),max(p.z,p.w))),m);}
vec2 gcdAdd(vec2 a,vec2 b){return gcdPad(a+b,max(abs(a.x),abs(a.y))+max(abs(b.x),abs(b.y)));}
vec2 gcdLinear(float base,float speed,float a,float b){return gcdPad(vec2(base+min(speed*a,speed*b),base+max(speed*a,speed*b)),abs(base)+abs(speed)*max(abs(a),abs(b)));}
GcdMapping gcdMapping(GcdField p){vec3 eye=p.eye-p.mapEye;GcdMapping m;m.base=vec3(eye.xz-eye.y*p.projection.xy,eye.y/p.projection.z);m.speed=vec3(p.ray.xz-p.ray.y*p.projection.xy,p.ray.y/p.projection.z);return m;}
GcdMapping gcdMappingDifference(){
 vec3 oldEye=gcdOld.eye-gcdOld.mapEye,dEye=(gcdNew.eye-gcdOld.eye)-(gcdNew.mapEye-gcdOld.mapEye),dRay=gcdNew.ray-gcdOld.ray;
 vec2 dp=gcdNew.projection.xy-gcdOld.projection.xy;float dz=(gcdOld.projection.z-gcdNew.projection.z)/gcdNew.projection.z/gcdOld.projection.z;
 GcdMapping d;d.base=vec3(dEye.xz-dEye.y*gcdNew.projection.xy-oldEye.y*dp,dEye.y/gcdNew.projection.z+oldEye.y*dz);
 d.speed=vec3(dRay.xz-dRay.y*gcdNew.projection.xy-gcdOld.ray.y*dp,dRay.y/gcdNew.projection.z+gcdOld.ray.y*dz);return d;
}
vec2 gcdWarpInterval(float base,float speed,float a,float b){vec2 p=gcdLinear(base,speed,a,b);float e=.000004*(1.+abs(base)+abs(speed));return cbWarpRange(p+vec2(-e,e));}
vec2 gcdHeightInterval(float base,float speed,float a,float b){vec2 p=gcdLinear(base,speed,a,b);return gcdPad(p,1.+abs(base)+abs(speed));}
vec2 gcdWarpDifference(vec2 tube,float base,float speed,float a,float b){
 vec2 d=gcdLinear(base,speed,a,b);if(d.x==0.&&d.y==0.)return d;
 vec2 q=cbAbs(tube);return gcdProduct(d,vec2(1./(${CLOUD_FIELD_SCALE_M}.*(1.+6.*q.y)),1./(${CLOUD_FIELD_SCALE_M}.*(1.+6.*q.x))));
}
vec2 gcdAbsDifference(vec2 oldQ,vec2 newQ,vec2 difference){
 if(oldQ.x>=0.&&newQ.x>=0.)return difference;
 if(oldQ.y<=0.&&newQ.y<=0.)return -difference.yx;
 float cap=max(abs(difference.x),abs(difference.y));vec2 a=cbAbs(oldQ),b=cbAbs(newQ);return vec2(max(-cap,b.x-a.y),min(cap,b.y-a.x));
}
CloudTransmissionRange gcdFieldBounds(bool next,float a,float b){
 if(next)return cloudTransmissionBundleBounds(gcdNew.ray,gcdNew.ray,a,b,gcdNewMap,gcdNewEven,gcdNewOdd,gcdNew.eye,gcdNew.mapEye,gcdNew.projection,gcdNew.through,vec2(0.,1.));
 return cloudTransmissionBundleBounds(gcdOld.ray,gcdOld.ray,a,b,gcdOldMap,gcdOldEven,gcdOldOdd,gcdOld.eye,gcdOld.mapEye,gcdOld.projection,gcdOld.through,vec2(0.,1.));
}
CloudTransmissionRange gcdDeltaBounds(float a,float b){return cloudTransmissionBundleBounds(gcdNew.ray,gcdNew.ray,a,b,gcdDeltaMap,gcdDeltaEven,gcdDeltaOdd,gcdNew.eye,gcdNew.mapEye,gcdNew.projection,gcdNew.through-gcdOld.through,vec2(-1.,1.));}
float gcdAt(bool next,float t){
 GcdField p;if(next)p=gcdNew;else p=gcdOld;vec3 point=p.eye-p.mapEye+p.ray*t;vec2 ground=point.xz-point.y*p.projection.xy,q=vec2(cbWarp(ground.x),cbWarp(ground.y));
 float raw;if(next)raw=cloudBilinear(gcdNewMap,q*48.+48.);else raw=cloudBilinear(gcdOldMap,q*48.+48.);
 return mix(raw,p.through,smoothstep(.85,1.,max(max(abs(q.x),abs(q.y)),point.y/p.projection.z)));
}
struct GcdValueRange{vec2 value;bool valid;};
bool gcdValidPhysicalField(GcdField p,float a,float b,highp usampler2D even,highp usampler2D odd){
 if(!gcdFinite(p.eye)||!gcdFinite(p.mapEye)||!gcdFinite(p.projection)||!gcdFinite(p.ray)||!(p.projection.z>0.&&p.through>=0.&&p.through<=1.)||!boundsMetadataValid(cloudBoundsNode(ivec2(0),7,even,odd).w))return false;
 vec3 eye=p.eye-p.mapEye,lo=eye+p.ray*a,hi=eye+p.ray*b;
 return gcdFinite(eye)&&gcdFinite(lo)&&gcdFinite(hi)&&gcdFinite(vec3(lo.xz-lo.y*p.projection.xy,lo.y/p.projection.z))&&gcdFinite(vec3(hi.xz-hi.y*p.projection.xy,hi.y/p.projection.z));
}
// Coupled value enclosure only. The caller validates all physical/delta roots.
GcdValueRange gcdCoupledValue(float a,float b,vec2 delta){
 GcdValueRange r;r.value=vec2(1.,0.);r.valid=false;
 GcdMapping p=gcdMapping(gcdOld),q=gcdMapping(gcdNew),d=gcdMappingDifference();
 if(!gcdFinite(p.base)||!gcdFinite(p.speed)||!gcdFinite(q.base)||!gcdFinite(q.speed)||!gcdFinite(d.base)||!gcdFinite(d.speed))return r;
 vec2 ox=gcdWarpInterval(p.base.x,p.speed.x,a,b),oz=gcdWarpInterval(p.base.y,p.speed.y,a,b),nx=gcdWarpInterval(q.base.x,q.speed.x,a,b),nz=gcdWarpInterval(q.base.y,q.speed.y,a,b);
 vec2 tx=vec2(min(ox.x,nx.x),max(ox.y,nx.y)),tz=vec2(min(oz.x,nz.x),max(oz.y,nz.y));
 vec2 dx=gcdWarpDifference(tx,d.base.x,d.speed.x,a,b),dz=gcdWarpDifference(tz,d.base.y,d.speed.y,a,b);
 vec2 lower=vec2(tx.x,tz.x)*48.+48.-.00002,upper=vec2(tx.y,tz.y)*48.+48.+.00002;
 CloudRawBounds raw=cloudRawBoundsClipped(gcdOldMap,lower,upper,gcdOldEven,gcdOldOdd);if(!raw.valid)return r;
 vec2 rawDrift=gcdAdd(gcdProduct(raw.dx*48.,dx),gcdProduct(raw.dy*48.,dz));
 vec2 oh=gcdHeightInterval(p.base.z,p.speed.z,a,b),nh=gcdHeightInterval(q.base.z,q.speed.z,a,b),dh=gcdLinear(d.base.z,d.speed.z,a,b);
 vec2 oa=cbAbs(ox),ob=cbAbs(oz),na=cbAbs(nx),nb=cbAbs(nz);
 vec2 om=vec2(max(max(oa.x,ob.x),oh.x),max(max(oa.y,ob.y),oh.y)),nm=vec2(max(max(na.x,nb.x),nh.x),max(max(na.y,nb.y),nh.y));
 vec2 adx=gcdAbsDifference(ox,nx,dx),adz=gcdAbsDifference(oz,nz,dz),md=vec2(1.e30,-1.e30);
 // The lower difference only needs OLD active axes; the upper only NEW axes.
 if(oa.y>=om.x)md.x=min(md.x,adx.x);if(ob.y>=om.x)md.x=min(md.x,adz.x);if(oh.y>=om.x)md.x=min(md.x,dh.x);
 if(na.y>=nm.x)md.y=max(md.y,adx.y);if(nb.y>=nm.x)md.y=max(md.y,adz.y);if(nh.y>=nm.x)md.y=max(md.y,dh.y);
 float ml=min(om.x,nm.x),mh=max(om.y,nm.y),fa=cbFadeSlope(ml),fb=cbFadeSlope(mh);
 vec2 fadeDelta=gcdProduct(md,vec2(min(fa,fb),ml<=.925&&mh>=.925?10.:max(fa,fb)));
 vec2 oldFade=vec2(smoothstep(.85,1.,om.x),smoothstep(.85,1.,om.y)),newFade=vec2(smoothstep(.85,1.,nm.x),smoothstep(.85,1.,nm.y));
 fadeDelta=vec2(max(fadeDelta.x,newFade.x-oldFade.y),min(fadeDelta.y,newFade.y-oldFade.x));
 vec2 drift=gcdAdd(gcdProduct(rawDrift,1.-newFade.yx),gcdProduct(vec2(gcdOld.through-raw.value.y,gcdOld.through-raw.value.x),fadeDelta));
 vec2 coupled=delta+drift;float pad=.000004*(1.+max(abs(delta.x),abs(delta.y))+max(abs(drift.x),abs(drift.y)));
 r.value=vec2(max(-1.,coupled.x-pad),min(1.,coupled.y+pad));
 r.valid=r.value.x<=r.value.y&&!any(isnan(r.value))&&!any(isinf(r.value));return r;
}
// No derivative is promised by this type. In particular a zero signed root
// proves identical vertices, not identical geometry or through/fade values.
GcdValueRange gcdDifferenceValueBounds(float a,float b){
 GcdValueRange r;r.value=vec2(1.,0.);r.valid=false;
 if(!(a>=0.&&a<=b&&b<=1.)||!gcdValidPhysicalField(gcdOld,a,b,gcdOldEven,gcdOldOdd)||!gcdValidPhysicalField(gcdNew,a,b,gcdNewEven,gcdNewOdd))return r;
 uvec4 root=cloudBoundsNode(ivec2(0),7,gcdDeltaEven,gcdDeltaOdd);if(!boundsMetadataValid(root.w))return r;
 bool same=all(equal(gcdOld.eye,gcdNew.eye))&&all(equal(gcdOld.mapEye,gcdNew.mapEye))&&all(equal(gcdOld.projection,gcdNew.projection))&&all(equal(gcdOld.ray,gcdNew.ray));
 vec2 vertices=boundsUnpack(root.x),delta;
 if(all(equal(vertices,vec2(0.)))&&gcdOld.through==gcdNew.through){delta=vec2(0.);}
 else {CloudTransmissionRange d=gcdDeltaBounds(a,b);if(!d.valid)return r;delta=d.value;}
 if(same&&gcdOld.through==gcdNew.through){r.value=delta;r.valid=true;return r;}
 return gcdCoupledValue(a,b,delta);
}
CloudTransmissionRange gcdDifferenceBounds(float a,float b){
 CloudTransmissionRange r;r.value=vec2(1.,0.);r.derivative=vec2(1.,0.);r.valid=false;
 CloudTransmissionRange old=gcdFieldBounds(false,a,b),next=gcdFieldBounds(true,a,b),delta=gcdDeltaBounds(a,b);
 if(!old.valid||!next.valid||!delta.valid)return r;
 bool same=all(equal(gcdOld.eye,gcdNew.eye))&&all(equal(gcdOld.mapEye,gcdNew.mapEye))&&all(equal(gcdOld.projection,gcdNew.projection))&&all(equal(gcdOld.ray,gcdNew.ray));
 if(same&&gcdOld.through==gcdNew.through)return delta;
 GcdValueRange coupled=gcdCoupledValue(a,b,delta.value);if(!coupled.valid)return r;
 r.value=vec2(max(next.value.x-old.value.y,coupled.value.x),min(next.value.y-old.value.x,coupled.value.y));
 r.derivative=cbPad(vec2(next.derivative.x-old.derivative.y,next.derivative.y-old.derivative.x));
 r.valid=r.value.x<=r.value.y&&!any(isnan(r.value))&&!any(isinf(r.value))&&!any(isnan(r.derivative))&&!any(isinf(r.derivative));return r;
}
`
