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
vec2 cbPad(vec2 x){float e=0.000002*(1.+max(abs(x.x),abs(x.y)));return x+vec2(-e,e);}
vec2 cbProduct(vec2 a,vec2 b){vec4 p=vec4(a.x*b,a.y*b);return cbPad(vec2(min(min(p.x,p.y),min(p.z,p.w)),max(max(p.x,p.y),max(p.z,p.w))));}
float cbMinAbs(vec2 p){return p.x<=0.&&p.y>=0.?0.:min(abs(p.x),abs(p.y));}
vec2 cbAbs(vec2 p){return vec2(cbMinAbs(p),max(abs(p.x),abs(p.y)));}
float cbWarp(float v){float a=(12./${CLOUD_FIELD_SCALE_M}.)*abs(v);return sign(v)*a/(6.*(sqrt(1.+a)+1.));}
vec2 cbWarpRange(vec2 p){return cbPad(vec2(cbWarp(p.x),cbWarp(p.y)));}
vec2 cbWarpSlope(vec2 q,vec2 speed){vec2 s=cbAbs(q);return cbProduct(speed,vec2(1./(${CLOUD_FIELD_SCALE_M}.*(1.+6.*s.y)),1./(${CLOUD_FIELD_SCALE_M}.*(1.+6.*s.x))));}
float cbFadeSlope(float x){float t=clamp((x-.85)/.15,0.,1.);return 6.*t*(1.-t)/.15;}
struct CloudTransmissionRange{vec2 value;vec2 derivative;bool valid;};
CloudTransmissionRange cloudTransmissionBounds(vec3 ray,float a,float b){
  CloudTransmissionRange result;result.value=vec2(0.,1.);result.derivative=vec2(-1.e30,1.e30);
  result.valid=a>=0.&&a<=b&&b<=1.&&cloudBoundsProjection.z>0.&&cloudBoundsThrough>=0.&&cloudBoundsThrough<=1.
    &&!any(isnan(ray))&&!any(isinf(ray));
  if(!result.valid)return result;
  vec3 eye=cloudBoundsEye-cloudBoundsMapEye;
  vec2 speed=ray.xz-ray.y*cloudBoundsProjection.xy,base=eye.xz-eye.y*cloudBoundsProjection.xy;
  vec2 p=base+speed*a,q=base+speed*b;
  // Includes origin subtraction, projection, ray evaluation, warp and grid conversion allowance.
  vec3 originError=0.000002*(vec3(1.)+abs(cloudBoundsEye)+abs(cloudBoundsMapEye));
  vec2 speedError=0.000002*(vec2(1.)+abs(ray.xz)+abs(ray.y)*abs(cloudBoundsProjection.xy));
  vec2 baseError=originError.xz+originError.y*abs(cloudBoundsProjection.xy)+0.000002*(vec2(1.)+abs(eye.xz)+abs(eye.y)*abs(cloudBoundsProjection.xy));
  vec2 error=baseError+speedError+0.000002*(vec2(1.)+abs(base)+abs(speed));
  vec2 x=cbWarpRange(vec2(min(p.x,q.x)-error.x,max(p.x,q.x)+error.x));
  vec2 z=cbWarpRange(vec2(min(p.y,q.y)-error.y,max(p.y,q.y)+error.y));
  vec2 h=cbPad(vec2(min(eye.y+ray.y*a,eye.y+ray.y*b)-originError.y,max(eye.y+ray.y*a,eye.y+ray.y*b)+originError.y)/cloudBoundsProjection.z);
  vec2 ax=cbAbs(x),az=cbAbs(z),edge=vec2(max(max(ax.x,az.x),h.x),max(max(ax.y,az.y),h.y));
  vec2 fade=vec2(smoothstep(.85,1.,edge.x),smoothstep(.85,1.,edge.y));
  if(fade.x>=1.){result.value=vec2(cloudBoundsThrough);result.derivative=vec2(0.);return result;}
  vec2 lower=vec2(x.x,z.x)*48.+48.,upper=vec2(x.y,z.y)*48.+48.;
  // Grid-conversion rounding must not drop a cell touched by the exact rectangle.
  lower-=.00002;upper+=.00002;
  CloudRawBounds raw=cloudRawBoundsTight(cloudBoundsMap,lower,upper);
  result.valid=result.valid&&raw.valid;
  vec2 t0=mix(raw.value,vec2(cloudBoundsThrough),fade.x),t1=mix(raw.value,vec2(cloudBoundsThrough),fade.y);
  result.value=clamp(cbPad(vec2(min(t0.x,t1.x),max(t0.y,t1.y))),0.,1.);
  if(x.x<=-1.||x.y>=1.)raw.dx=vec2(min(raw.dx.x,0.),max(raw.dx.y,0.));
  if(z.x<=-1.||z.y>=1.)raw.dy=vec2(min(raw.dy.x,0.),max(raw.dy.y,0.));
  vec2 sx=cbWarpSlope(x,vec2(speed.x-speedError.x,speed.x+speedError.x)),sz=cbWarpSlope(z,vec2(speed.y-speedError.y,speed.y+speedError.y));
  vec2 rawSlope=cbPad(cbProduct(raw.dx*48.,sx)+cbProduct(raw.dy*48.,sz));
  vec2 signx=x.x>=0.?vec2(1.):x.y<=0.?vec2(-1.):vec2(-1.,1.);
  vec2 signz=z.x>=0.?vec2(1.):z.y<=0.?vec2(-1.):vec2(-1.,1.);
  vec2 dx=cbProduct(signx,sx),dz=cbProduct(signz,sz),dh=cbPad(vec2(ray.y/cloudBoundsProjection.z));
  vec2 slope=vec2(1.e30,-1.e30);
  if(ax.y>=edge.x)slope=vec2(min(slope.x,dx.x),max(slope.y,dx.y));
  if(az.y>=edge.x)slope=vec2(min(slope.x,dz.x),max(slope.y,dz.y));
  if(h.y>=edge.x)slope=vec2(min(slope.x,dh.x),max(slope.y,dh.y));
  float fa=cbFadeSlope(edge.x),fb=cbFadeSlope(edge.y);
  vec2 fadeSlope=cbProduct(cbPad(vec2(min(fa,fb),edge.x<=.925&&edge.y>=.925?10.:max(fa,fb))),slope);
  result.derivative=cbPad(cbProduct(vec2(1.-fade.y,1.-fade.x),rawSlope)+cbProduct(fadeSlope,vec2(cloudBoundsThrough-raw.value.y,cloudBoundsThrough-raw.value.x)));
  result.valid=result.valid&&!any(isnan(result.value))&&!any(isinf(result.value))&&!any(isnan(result.derivative))&&!any(isinf(result.derivative));
  return result;
}
`
