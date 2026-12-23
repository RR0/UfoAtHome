/** Diagnostic coupled Cnew-Cold enclosure. Same RGB/atlas model as the CPU
 * ScatteringKernelDifference. Float32 pads are engineering allowances, not a
 * formal proof for all GPU arithmetic. Invalid ranges must never certify reuse.
 * Source textures contain the 25 raw physical atlas nodes for each path. */
export const GPU_SCATTERING_KERNEL_DIFFERENCE=`
struct GkKernel{float lengthM;float riseM;float eyeHeightM;float atlasAltitudeM;vec3 air;vec3 haze;};
uniform GkKernel gkOld,gkNew;
uniform highp sampler2D gkOldNodes,gkNewNodes;
vec3 gkOldSourceScale=vec3(1.);
struct GkRange{vec3 lo;vec3 hi;bool valid;};
bool gkFinite(vec3 x){return !any(isnan(x))&&!any(isinf(x));}
vec3 gkNode(bool next,int i){return next?texelFetch(gkNewNodes,ivec2(i,0),0).rgb:texelFetch(gkOldNodes,ivec2(i,0),0).rgb*gkOldSourceScale;}
float gkExtent(GkKernel k){return max(k.lengthM/65536.,-k.riseM/k.atlasAltitudeM);}
float gkParameter(float extent,float t){float f=clamp(extent*t,0.,1.),q=sqrt(f);return q/(q+sqrt(1.-f));}
vec3 gkRaw(bool next,float u){float x=u*24.;int i=min(23,int(floor(x)));return mix(gkNode(next,i),gkNode(next,i+1),x-float(i));}
float gkLoss(float x){if(abs(x)<.125)return x*(1.-x*(.5-x*(.16666666666666667-x*(.04166666666666667-x*(.008333333333333333-x*.001388888888888889)))));return 1.-exp(-x);}
float gkLog1p(float x){if(abs(x)<.125)return x*(1.-x*(.5-x*(.3333333333333333-x*(.25-x*(.2-x*(.1666666666666667-x*(.1428571428571429-x*.125)))))));return log(1.+x);}
float gkLogRatio(float numerator,float denominator,out float magnitude){
 if(numerator>=denominator*.5&&numerator<=denominator*2.){float r=gkLog1p((numerator-denominator)/denominator);magnitude=abs(r);return r;}
 float a=log(numerator),b=log(denominator);magnitude=abs(a)+abs(b);return a-b;
}
float gkMean(GkKernel k,float t,float height){float x=abs(k.riseM*t/height);return exp(-min(k.eyeHeightM,k.eyeHeightM+k.riseM*t)/height)*(x==0.?1.:gkLoss(x)/x);}
float gkTau(GkKernel k,float t,int c,float height){return k.lengthM*t*(height==8000.?k.air[c]:k.haze[c])*gkMean(k,t,height);}
float gkTau(GkKernel k,float t,int c){return gkTau(k,t,c,8000.)+gkTau(k,t,c,1200.);}
vec3 gkCumulative(GkKernel k,bool next,float t){vec3 loss=vec3(gkLoss(gkTau(k,t,0)),gkLoss(gkTau(k,t,1)),gkLoss(gkTau(k,t,2)));vec3 source=gkRaw(next,gkParameter(gkExtent(k),t));
#ifndef GK_SIGNED_SOURCE
source=max(vec3(0.),source);
#endif
return source*loss;}
vec2 gkProduct(vec2 a,vec2 b){vec4 p=vec4(a.x*b.x,a.x*b.y,a.y*b.x,a.y*b.y);return vec2(min(min(p.x,p.y),min(p.z,p.w)),max(max(p.x,p.y),max(p.z,p.w)));}
vec2 gkRawBounds(bool next,float a,float b,int c){float x=gkRaw(next,a)[c],y=gkRaw(next,b)[c];vec2 r=vec2(min(x,y),max(x,y));for(int i=0;i<25;i++){float u=float(i)/24.;if(u>=a&&u<=b){float v=gkNode(next,i)[c];r=vec2(min(r.x,v),max(r.y,v));}}return r;}
vec2 gkRawSlopes(bool next,float a,float b,int c){vec2 r=vec2(1.e30,-1.e30);for(int i=0;i<24;i++)if(float(i+1)/24.>=a&&float(i)/24.<=b){float d=24.*(gkNode(next,i+1)[c]-gkNode(next,i)[c]);r=vec2(min(r.x,d),max(r.y,d));}return r;}
vec2 gkNodeDifference(float a,float b,int c){float x=gkRaw(true,a)[c]-gkRaw(false,a)[c],y=gkRaw(true,b)[c]-gkRaw(false,b)[c];vec2 r=vec2(min(x,y),max(x,y));for(int i=0;i<25;i++){float u=float(i)/24.;if(u>=a&&u<=b){float d=gkNode(true,i)[c]-gkNode(false,i)[c];r=vec2(min(r.x,d),max(r.y,d));}}return r;}
bool gkIdentical(){
 if(any(notEqual(gkOldSourceScale,vec3(1.))))return false;
 if(gkOld.lengthM!=gkNew.lengthM||gkOld.riseM!=gkNew.riseM||gkOld.eyeHeightM!=gkNew.eyeHeightM||gkOld.atlasAltitudeM!=gkNew.atlasAltitudeM||any(notEqual(gkOld.air,gkNew.air))||any(notEqual(gkOld.haze,gkNew.haze)))return false;
 for(int i=0;i<25;i++)if(any(notEqual(gkNode(false,i),gkNode(true,i))))return false;return true;
}
vec2 gkOpticalDifference(float a,float b,int c,float height){
 float op=height==8000.?gkOld.air[c]:gkOld.haze[c],np=height==8000.?gkNew.air[c]:gkNew.haze[c];
 if(gkOld.lengthM==gkNew.lengthM&&gkOld.riseM==gkNew.riseM&&gkOld.eyeHeightM==gkNew.eyeHeightM&&op==np)return vec2(0.);
 float dr=(gkNew.riseM-gkOld.riseM)/height;
 float root=-1.,logMagnitude=0.;
 if(op>0.&&np>0.&&dr!=0.){
  float lengthMagnitude,coefficientMagnitude;
  float lengthRatio=gkLogRatio(gkNew.lengthM,gkOld.lengthM,lengthMagnitude),coefficientRatio=gkLogRatio(np,op,coefficientMagnitude),eyeDifference=(gkNew.eyeHeightM-gkOld.eyeHeightM)/height;
  root=(lengthRatio+coefficientRatio-eyeDifference)/dr;logMagnitude=lengthMagnitude+coefficientMagnitude+abs(eyeDifference);
 }
 float lo=1.e30,hi=-1.e30,magnitude=0.;
 for(int i=0;i<3;i++){
  float t=i==0?a:i==1?b:clamp(root,a,b);
  float x=gkTau(gkOld,t,c,height),y=gkTau(gkNew,t,c,height),d=y-x;
  lo=min(lo,d);hi=max(hi,d);magnitude=max(magnitude,max(abs(x),abs(y)));
 }
 // At a stationary point the first derivative vanishes. Root rounding still
 // needs allowance: a full derivative-rate envelope times the root uncertainty.
 float rootPad=0.;
 if(op>0.&&np>0.&&dr!=0.){
  float uncertainty=(.000002*logMagnitude+1.e-36)/abs(dr)+.000002*abs(root);
  float rate=gkNew.lengthM*np*exp(-(gkNew.eyeHeightM+min(gkNew.riseM*a,gkNew.riseM*b))/height)+gkOld.lengthM*op*exp(-(gkOld.eyeHeightM+min(gkOld.riseM*a,gkOld.riseM*b))/height);
  // The stationary value can only lie within the whole interval's Lipschitz
  // range; cap a poorly conditioned root's engineering allowance accordingly.
  bool finiteRoot=!isnan(root)&&!isinf(root)&&!isnan(uncertainty)&&!isinf(uncertainty);
  if(!finiteRoot)rootPad=rate*(b-a);
  else if(root+uncertainty>=a&&root-uncertainty<=b)rootPad=rate*min(uncertainty,b-a);
 }
 float pad=.000002*magnitude+rootPad+1.e-36;return vec2(lo-pad,hi+pad);
}
float gkParameterError(float extent,float a,float b){
 float eta=.000002;if(extent*a>1.+eta)return 0.;float f=min(1.,extent*b);
 float drift=(1.+eta)*f<1.?eta*sqrt(f)/(2.*sqrt((1.-eta)*(1.-(1.+eta)*f))):sqrt(eta);
 return drift+.000002*sqrt(f)+1.e-36;
}
float gkNodeMagnitude(bool next,float a,float b,int c){float m=0.;for(int i=0;i<25;i++)if(float(i+1)/24.>=a&&float(i-1)/24.<=b)m=max(m,abs(gkNode(next,i)[c]));return m;}
bool gkNormalCoefficients(vec3 coefficients){for(int c=0;c<3;c++){uint bits=floatBitsToUint(coefficients[c])&0x7fffffffu;if(bits!=0u&&bits<0x00800000u)return false;}return true;}
bool gkValidKernel(GkKernel k){return gkNormalCoefficients(k.air)&&gkNormalCoefficients(k.haze)&&k.lengthM>0.&&k.atlasAltitudeM>0.&&gkFinite(vec3(k.lengthM,k.riseM,k.eyeHeightM))&&gkFinite(vec3(k.atlasAltitudeM))&&gkFinite(k.air)&&gkFinite(k.haze)&&all(greaterThanEqual(k.air,vec3(0.)))&&all(greaterThanEqual(k.haze,vec3(0.)));}
#ifdef GK_VECTOR_RANGES
GkRange gkRawBoundsRgb(bool next,float a,float b){
 vec3 x=gkRaw(next,a),y=gkRaw(next,b);GkRange r;r.lo=min(x,y);r.hi=max(x,y);r.valid=true;
 for(int i=0;i<25;i++){float u=float(i)/24.;if(u>=a&&u<=b){vec3 v=gkNode(next,i);r.lo=min(r.lo,v);r.hi=max(r.hi,v);}}return r;
}
GkRange gkRawSlopesRgb(bool next,float a,float b){
 GkRange r;r.lo=vec3(1.e30);r.hi=vec3(-1.e30);r.valid=true;
 for(int i=0;i<24;i++)if(float(i+1)/24.>=a&&float(i)/24.<=b){vec3 d=24.*(gkNode(next,i+1)-gkNode(next,i));r.lo=min(r.lo,d);r.hi=max(r.hi,d);}return r;
}
GkRange gkNodeDifferenceRgb(float a,float b){
 vec3 x=gkRaw(true,a)-gkRaw(false,a),y=gkRaw(true,b)-gkRaw(false,b);GkRange r;r.lo=min(x,y);r.hi=max(x,y);r.valid=true;
 for(int i=0;i<25;i++){float u=float(i)/24.;if(u>=a&&u<=b){vec3 d=gkNode(true,i)-gkNode(false,i);r.lo=min(r.lo,d);r.hi=max(r.hi,d);}}return r;
}
vec3 gkNodeMagnitudeRgb(bool next,float a,float b){vec3 m=vec3(0.);for(int i=0;i<25;i++)if(float(i+1)/24.>=a&&float(i-1)/24.<=b)m=max(m,abs(gkNode(next,i)));return m;}
#endif
#ifdef GK_CACHE_VALIDATION
bool gkPrepared=false,gkPreparedValid=false,gkPreparedIdentical=false;
vec3 gkPreparedScale=vec3(0.);
void gkPrepareKernel(){
 if(gkPrepared&&all(equal(gkPreparedScale,gkOldSourceScale)))return;
 gkPrepared=true;gkPreparedScale=gkOldSourceScale;
 gkPreparedValid=gkFinite(gkOldSourceScale)&&all(greaterThanEqual(gkOldSourceScale,vec3(0.)))&&gkValidKernel(gkOld)&&gkValidKernel(gkNew);
 for(int i=0;i<25;i++)gkPreparedValid=gkPreparedValid&&gkFinite(gkNode(false,i))&&gkFinite(gkNode(true,i));
 gkPreparedIdentical=gkPreparedValid&&gkIdentical();
}
#endif
GkRange gkDifferenceBounds(float a,float b){
 GkRange r;r.lo=vec3(1.);r.hi=vec3(0.);r.valid=a>=0.&&a<=b&&b<=1.&&gkFinite(gkOldSourceScale)&&all(greaterThanEqual(gkOldSourceScale,vec3(0.)))&&gkValidKernel(gkOld)&&gkValidKernel(gkNew);
 if(!r.valid)return r;
 #ifdef GK_CACHE_VALIDATION
 gkPrepareKernel();r.valid=r.valid&&gkPreparedValid;if(!r.valid)return r;
 if(gkPreparedIdentical){r.lo=r.hi=vec3(0.);return r;}
 #else
 for(int i=0;i<25;i++)r.valid=r.valid&&gkFinite(gkNode(false,i))&&gkFinite(gkNode(true,i));
 if(!r.valid)return r;if(gkIdentical()){r.lo=r.hi=vec3(0.);return r;}
 #endif
 float ep=gkExtent(gkOld),eq=gkExtent(gkNew),emin=min(ep,eq),emax=max(ep,eq);
 vec2 up=vec2(gkParameter(ep,a),gkParameter(ep,b)),uq=vec2(gkParameter(eq,a),gkParameter(eq,b)),du=vec2(0.);
 if(ep!=eq&&emin*a<1.){
  float fmin=emin*a,fmax=emax*b;
  if(fmax<1.&&emin>0.){
   vec2 v=1.+2.*sqrt(vec2(fmin,fmax)*(1.-vec2(fmin,fmax)));float vmin=min(v.x,v.y),vmax=fmin<=.5&&fmax>=.5?2.:max(v.x,v.y);
   du=gkProduct(vec2(eq-ep),vec2(sqrt(a)/(2.*sqrt(emax)*sqrt(1.-fmin)*vmax),sqrt(b)/(2.*sqrt(emin)*sqrt(1.-fmax)*vmin)));
  }else{float cap=min(1.,sqrt(abs(eq-ep)*b));du=eq>ep?vec2(0.,cap):vec2(-cap,0.);}
  float pad=.000002*(abs(du.x)+abs(du.y))+1.e-36;du+=vec2(-pad,pad);
 }
 float oldUError=gkParameterError(ep,a,b),newUError=gkParameterError(eq,a,b);
 #ifdef GK_VECTOR_RANGES
 vec2 oldDomain=clamp(up+vec2(-oldUError,oldUError),0.,1.),newDomain=clamp(uq+vec2(-newUError,newUError),0.,1.);
 GkRange nrRgb=gkRawBoundsRgb(true,uq.x,uq.y),oldRgb=gkRawBoundsRgb(false,up.x,up.y),ndRgb=gkNodeDifferenceRgb(uq.x,uq.y);
 GkRange driftRgb=gkRawSlopesRgb(false,min(up.x,uq.x),max(up.y,uq.y)),oldSlopeRgb=gkRawSlopesRgb(false,oldDomain.x,oldDomain.y),newSlopeRgb=gkRawSlopesRgb(true,newDomain.x,newDomain.y);
 vec3 magnitudeRgb=max(gkNodeMagnitudeRgb(false,oldDomain.x,oldDomain.y),gkNodeMagnitudeRgb(true,newDomain.x,newDomain.y));
 #endif
 for(int c=0;c<3;c++){
  #ifdef GK_VECTOR_RANGES
  vec2 nr=vec2(nrRgb.lo[c],nrRgb.hi[c]),oldRaw=vec2(oldRgb.lo[c],oldRgb.hi[c]),nd=vec2(ndRgb.lo[c],ndRgb.hi[c]),drift=gkProduct(du,vec2(driftRgb.lo[c],driftRgb.hi[c]));
  #else
  vec2 nr=gkRawBounds(true,uq.x,uq.y,c),oldRaw=gkRawBounds(false,up.x,up.y,c),nd=gkNodeDifference(uq.x,uq.y,c),drift=gkProduct(du,gkRawSlopes(false,min(up.x,uq.x),max(up.y,uq.y),c));
  #endif
  vec2 ds=nd+drift;
#ifndef GK_SIGNED_SOURCE
if(nr.y<=0.&&oldRaw.y<=0.)ds=vec2(0.);else if(nr.x<0.||oldRaw.x<0.)ds=vec2(min(0.,ds.x),max(0.,ds.y));
  #endif
  vec2 dt=gkOpticalDifference(a,b,c,8000.)+gkOpticalDifference(a,b,c,1200.);
  vec2 oldTau=vec2(gkTau(gkOld,a,c),gkTau(gkOld,b,c)),newTau=vec2(gkTau(gkNew,a,c),gkTau(gkNew,b,c));
  vec2 dl=dt.x> -50.?gkProduct(exp(-oldTau.yx),vec2(gkLoss(dt.x),gkLoss(dt.y))):vec2(-exp(-newTau.x),exp(-oldTau.x));
  #ifndef GK_SIGNED_SOURCE
  oldRaw=max(oldRaw,vec2(0.));
#endif
  vec2 first=gkProduct(ds,vec2(gkLoss(newTau.x),gkLoss(newTau.y))),second=gkProduct(oldRaw,dl);
  float lo=first.x+second.x,hi=first.y+second.y;
  #ifdef GK_VECTOR_RANGES
  float sourceMagnitude=magnitudeRgb[c];vec2 oldSlope=vec2(oldSlopeRgb.lo[c],oldSlopeRgb.hi[c]),newSlope=vec2(newSlopeRgb.lo[c],newSlopeRgb.hi[c]);
  #else
  vec2 oldDomain=clamp(up+vec2(-oldUError,oldUError),0.,1.),newDomain=clamp(uq+vec2(-newUError,newUError),0.,1.);
  float sourceMagnitude=max(gkNodeMagnitude(false,oldDomain.x,oldDomain.y,c),gkNodeMagnitude(true,newDomain.x,newDomain.y,c));
  vec2 oldSlope=gkRawSlopes(false,oldDomain.x,oldDomain.y,c),newSlope=gkRawSlopes(true,newDomain.x,newDomain.y,c);
  #endif
  float parameterError=max(abs(oldSlope.x),abs(oldSlope.y))*oldUError*gkLoss(oldTau.y)+max(abs(newSlope.x),abs(newSlope.y))*newUError*gkLoss(newTau.y);
  float pad=parameterError+.000004*(abs(lo)+abs(hi)+sourceMagnitude*max(gkLoss(oldTau.y),gkLoss(newTau.y)))+1.e-36*max(1.,sourceMagnitude);
  r.lo[c]=lo-pad;r.hi[c]=hi+pad;
 }
 r.valid=gkFinite(r.lo)&&gkFinite(r.hi)&&all(lessThanEqual(r.lo,r.hi));return r;
}
`
