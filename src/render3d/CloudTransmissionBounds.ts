import { CLOUD_FIELD_SCALE_M } from "../engine/atmosphere/CloudField.js"
import { CLOUD_BOUNDS_QUERY, CLOUD_BOUNDS_TIGHTEN } from "./CloudFieldBounds.js"

/** Diagnostic GPU port of the CPU ground-field enclosure. This bounds the supplied
 * bilinear map, not unresolved cloud structure. It is not installed in playback.
 * Numerical margins still require verification on each supported GPU backend. */
export const CLOUD_TRANSMISSION_BOUNDS = `
${CLOUD_BOUNDS_QUERY}
${CLOUD_BOUNDS_TIGHTEN}
uniform highp sampler2D cloudBoundsMap;
uniform vec3 cloudBoundsEye,cloudBoundsMapEye,cloudBoundsProjection;
uniform float cloudBoundsThrough;
#ifdef CLOUD_FIELD_SIGNED
const vec2 cbDomain=vec2(-1.,1.);
#else
const vec2 cbDomain=vec2(0.,1.);
#endif
vec2 cbPad(vec2 x){float e=0.000002*(1.+max(abs(x.x),abs(x.y)));return x+vec2(-e,e);}
vec2 cbProduct(vec2 a,vec2 b){vec4 p=vec4(a.x*b,a.y*b);return cbPad(vec2(min(min(p.x,p.y),min(p.z,p.w)),max(max(p.x,p.y),max(p.z,p.w))));}
float cbMinAbs(vec2 p){return p.x<=0.&&p.y>=0.?0.:min(abs(p.x),abs(p.y));}
vec2 cbAbs(vec2 p){return vec2(cbMinAbs(p),max(abs(p.x),abs(p.y)));}
float cbWarp(float v){float a=(12./${CLOUD_FIELD_SCALE_M}.)*abs(v);return sign(v)*a/(6.*(sqrt(1.+a)+1.));}
vec2 cbWarpRange(vec2 p){return cbPad(vec2(cbWarp(p.x),cbWarp(p.y)));}
vec2 cbWarpSlope(vec2 q,vec2 speed){vec2 s=cbAbs(q);return cbProduct(speed,vec2(1./(${CLOUD_FIELD_SCALE_M}.*(1.+6.*s.y)),1./(${CLOUD_FIELD_SCALE_M}.*(1.+6.*s.x))));}
float cbFadeSlope(float x){float t=clamp((x-.85)/.15,0.,1.);return 6.*t*(1.-t)/.15;}
// Preserve exact flat regions by geometry, not a smoothstep result that can
// round to one just inside the boundary. Interior fade endpoints round outward.
vec2 cbFadeRange(vec2 edge){
 vec2 value=vec2(smoothstep(.85,1.,edge.x),smoothstep(.85,1.,edge.y));
 vec2 fade=clamp(cbPad(value),0.,1.);
 if(edge.x<=.85)fade.x=0.;if(edge.x>=1.)fade.x=1.;
 if(edge.y<=.85)fade.y=0.;if(edge.y>=1.)fade.y=1.;return fade;
}
struct CloudTransmissionRange{vec2 value;vec2 derivative;bool valid;
#ifdef CB_GEOMETRIC_VARIATION
float variation;
#endif
};
bool cloudTransmissionInputsValid(vec3 rayLo,vec3 rayHi,float a,float b,
 highp usampler2D cloudBoundsEven,highp usampler2D cloudBoundsOdd,vec3 cloudBoundsEye,vec3 cloudBoundsMapEye,vec3 cloudBoundsProjection,float cloudBoundsThrough,vec2 cbDomain){
 return a>=0.&&a<=b&&b<=1.&&cloudBoundsProjection.z>0.&&cloudBoundsThrough>=cbDomain.x&&cloudBoundsThrough<=cbDomain.y
    &&all(lessThanEqual(rayLo,rayHi))&&!any(isnan(rayLo))&&!any(isinf(rayLo))&&!any(isnan(rayHi))&&!any(isinf(rayHi))
    &&!any(isnan(cloudBoundsEye))&&!any(isinf(cloudBoundsEye))&&!any(isnan(cloudBoundsMapEye))&&!any(isinf(cloudBoundsMapEye))
    &&!any(isnan(cloudBoundsProjection))&&!any(isinf(cloudBoundsProjection))&&boundsMetadataValid(cloudBoundsNode(ivec2(0),7,cloudBoundsEven,cloudBoundsOdd).w);
}
bool cloudTransmissionInputsValid(vec3 rayLo,vec3 rayHi,float a,float b){return cloudTransmissionInputsValid(rayLo,rayHi,a,b,cloudBoundsEven,cloudBoundsOdd,cloudBoundsEye,cloudBoundsMapEye,cloudBoundsProjection,cloudBoundsThrough,cbDomain);}
CloudTransmissionRange cloudTransmissionBundleBounds(vec3 rayLo,vec3 rayHi,float a,float b,
  highp sampler2D cloudBoundsMap,highp usampler2D cloudBoundsEven,highp usampler2D cloudBoundsOdd,
  vec3 cloudBoundsEye,vec3 cloudBoundsMapEye,vec3 cloudBoundsProjection,float cloudBoundsThrough,vec2 cbDomain){
  CloudTransmissionRange result;result.value=cbDomain;result.derivative=vec2(-1.e30,1.e30);
  #ifdef CB_GEOMETRIC_VARIATION
  result.variation=1.e30;
  #endif
  result.valid=cloudTransmissionInputsValid(rayLo,rayHi,a,b,cloudBoundsEven,cloudBoundsOdd,cloudBoundsEye,cloudBoundsMapEye,cloudBoundsProjection,cloudBoundsThrough,cbDomain);
  if(!result.valid)return result;
  #ifdef CB_GEOMETRIC_VARIATION
  result.variation=0.;
  #endif
  vec3 eye=cloudBoundsEye-cloudBoundsMapEye;
  vec2 py0=rayLo.y*cloudBoundsProjection.xy,py1=rayHi.y*cloudBoundsProjection.xy;
  vec2 speedLo=rayLo.xz-max(py0,py1),speedHi=rayHi.xz-min(py0,py1);
  vec2 base=eye.xz-eye.y*cloudBoundsProjection.xy;
  vec2 p=base+min(speedLo*a,speedLo*b),q=base+max(speedHi*a,speedHi*b);
  vec3 rayMagnitude=max(abs(rayLo),abs(rayHi));
  vec2 speedMagnitude=max(abs(speedLo),abs(speedHi));
  // Includes origin subtraction, projection, ray evaluation, warp and grid conversion allowance.
  vec3 originError=0.000002*(vec3(1.)+abs(cloudBoundsEye)+abs(cloudBoundsMapEye));
  vec2 speedError=0.000002*(vec2(1.)+rayMagnitude.xz+rayMagnitude.y*abs(cloudBoundsProjection.xy));
  vec2 baseError=originError.xz+originError.y*abs(cloudBoundsProjection.xy)+0.000002*(vec2(1.)+abs(eye.xz)+abs(eye.y)*abs(cloudBoundsProjection.xy));
  vec2 error=baseError+speedError+0.000002*(vec2(1.)+abs(base)+speedMagnitude);
  vec2 x=cbWarpRange(vec2(min(p.x,q.x)-error.x,max(p.x,q.x)+error.x));
  vec2 z=cbWarpRange(vec2(min(p.y,q.y)-error.y,max(p.y,q.y)+error.y));
  vec2 h=cbPad(vec2(eye.y+min(rayLo.y*a,rayLo.y*b)-originError.y,eye.y+max(rayHi.y*a,rayHi.y*b)+originError.y)/cloudBoundsProjection.z);
  if(any(isnan(x))||any(isinf(x))||any(isnan(z))||any(isinf(z))||any(isnan(h))||any(isinf(h))){result.valid=false;return result;}
  vec2 ax=cbAbs(x),az=cbAbs(z),edge=vec2(max(max(ax.x,az.x),h.x),max(max(ax.y,az.y),h.y));
  vec2 fade=cbFadeRange(edge);
  if(edge.x>=1.){result.value=vec2(cloudBoundsThrough);result.derivative=vec2(0.);return result;}
  vec2 lower=vec2(x.x,z.x)*48.+48.,upper=vec2(x.y,z.y)*48.+48.;
  // Grid-conversion rounding must not drop a cell touched by the exact rectangle.
  lower-=.00002;upper+=.00002;
  #ifdef CB_CLIPPED_GRADIENT
  CloudRawBounds raw=cloudRawBoundsClipped(cloudBoundsMap,lower,upper,cloudBoundsEven,cloudBoundsOdd);
  #else
  CloudRawBounds raw=cloudRawBoundsTight(cloudBoundsMap,lower,upper,cloudBoundsEven,cloudBoundsOdd);
  #endif
  result.valid=result.valid&&raw.valid;
  // Equal outward endpoints prove a constant raw field throughout this rectangle.
  // Preserve exact uniform regions instead of inventing derivative/numerical width there.
  if(result.valid&&raw.value.x==raw.value.y&&(fade.y==0.||raw.value.x==cloudBoundsThrough)){
    result.value=raw.value;result.derivative=vec2(0.);return result;
  }
  vec2 t0=mix(raw.value,vec2(cloudBoundsThrough),fade.x),t1=mix(raw.value,vec2(cloudBoundsThrough),fade.y);
  result.value=clamp(cbPad(vec2(min(t0.x,t1.x),max(t0.y,t1.y))),cbDomain.x,cbDomain.y);
  if(x.x<=-1.||x.y>=1.)raw.dx=vec2(min(raw.dx.x,0.),max(raw.dx.y,0.));
  if(z.x<=-1.||z.y>=1.)raw.dy=vec2(min(raw.dy.x,0.),max(raw.dy.y,0.));
  vec2 sx=cbWarpSlope(x,vec2(speedLo.x-speedError.x,speedHi.x+speedError.x)),sz=cbWarpSlope(z,vec2(speedLo.y-speedError.y,speedHi.y+speedError.y));
  vec2 rawSlope=cbPad(cbProduct(raw.dx*48.,sx)+cbProduct(raw.dy*48.,sz));
  vec2 signx=x.x>=0.?vec2(1.):x.y<=0.?vec2(-1.):vec2(-1.,1.);
  vec2 signz=z.x>=0.?vec2(1.):z.y<=0.?vec2(-1.):vec2(-1.,1.);
  vec2 dx=cbProduct(signx,sx),dz=cbProduct(signz,sz),dh=cbPad(vec2(rayLo.y,rayHi.y)/cloudBoundsProjection.z);
  vec2 slope=vec2(1.e30,-1.e30);
  if(ax.y>=edge.x)slope=vec2(min(slope.x,dx.x),max(slope.y,dx.y));
  if(az.y>=edge.x)slope=vec2(min(slope.x,dz.x),max(slope.y,dz.y));
  if(h.y>=edge.x)slope=vec2(min(slope.x,dh.x),max(slope.y,dh.y));
  float fa=cbFadeSlope(edge.x),fb=cbFadeSlope(edge.y);
  vec2 fadeSlope=cbProduct(cbPad(vec2(min(fa,fb),edge.x<=.925&&edge.y>=.925?10.:max(fa,fb))),slope);
  result.derivative=cbPad(cbProduct(vec2(1.-fade.y,1.-fade.x),rawSlope)+cbProduct(fadeSlope,vec2(cloudBoundsThrough-raw.value.y,cloudBoundsThrough-raw.value.x)));
  #ifdef CB_GEOMETRIC_VARIATION
  // Each projected coordinate is affine in t followed by a monotone warp.
  // Its clamped total variation is at most the rectangle's clamped width.
  vec2 width=vec2(clamp(x.y,-1.,1.)-clamp(x.x,-1.,1.),clamp(z.y,-1.,1.)-clamp(z.x,-1.,1.));
  float rawVariation=48.*(max(abs(raw.dx.x),abs(raw.dx.y))*width.x+max(abs(raw.dy.x),abs(raw.dy.y))*width.y);
  // |warp(affine)| and affine height have interval sublevel sets. Their max,
  // followed by monotone smoothstep, is quasiconvex on this 1D path, hence
  // unimodal. TV(fade)<=2*(maxFade-minFade), without a derivative supremum.
  float fadeVariation=2.*max(0.,fade.y-fade.x);
  float amplitude=max(abs(cloudBoundsThrough-raw.value.x),abs(cloudBoundsThrough-raw.value.y));
  result.variation=a==b?0.:((1.-fade.x)*rawVariation+amplitude*fadeVariation)*1.000016+1.e-30;
  result.valid=result.valid&&!isnan(result.variation)&&!isinf(result.variation)&&result.variation>=0.;
  #endif
  result.valid=result.valid&&!any(isnan(result.value))&&!any(isinf(result.value))&&!any(isnan(result.derivative))&&!any(isinf(result.derivative));
  return result;
}
CloudTransmissionRange cloudTransmissionBundleBounds(vec3 rayLo,vec3 rayHi,float a,float b){return cloudTransmissionBundleBounds(rayLo,rayHi,a,b,cloudBoundsMap,cloudBoundsEven,cloudBoundsOdd,cloudBoundsEye,cloudBoundsMapEye,cloudBoundsProjection,cloudBoundsThrough,cbDomain);}
CloudTransmissionRange cloudTransmissionBounds(vec3 ray,float a,float b){return cloudTransmissionBundleBounds(ray,ray,a,b);}
`
