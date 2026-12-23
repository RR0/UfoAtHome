import {CLOUD_FIELD_SCALE_M} from '../engine/atmosphere/CloudField.js'
import type {CloudTransmissionGrid} from '../engine/atmosphere/CloudTransmissionBounds.js'

export interface CloudFieldSupport {entry:number;exit:number;valid:boolean}
type Geometry=Pick<CloudTransmissionGrid,'eye'|'mapEye'|'projection'|'scaleM'>

/** Support of T-throughAtEye in the declared ground-map/height-fade model.
 * Inverse warp at |q|=1 is |ground|=4*scale. The intersection of two slabs
 * and ONE upper height plane is convex. There is deliberately no lower plane.
 * entry>exit denotes an empty support; invalid geometry must use the full path.
 * This does not claim that real clouds have compact support at the map edge.
 */
export function cloudFieldSupport(grid:Geometry,ray:CloudTransmissionGrid['eye']):CloudFieldSupport{
 const fallback:CloudFieldSupport={entry:0,exit:1,valid:false},scale=grid.scaleM??CLOUD_FIELD_SCALE_M
 const values=[...[grid.eye,grid.mapEye,grid.projection,ray].flatMap(p=>[p.x,p.y,p.z]),scale]
 if(!values.every(Number.isFinite)||!(scale>0)||!(grid.projection.z>0))return fallback
 const eye={x:grid.eye.x-grid.mapEye.x,y:grid.eye.y-grid.mapEye.y,z:grid.eye.z-grid.mapEye.z}
 const base=[eye.x-eye.y*grid.projection.x,eye.z-eye.y*grid.projection.y,eye.y]
 const speed=[ray.x-ray.y*grid.projection.x,ray.z-ray.y*grid.projection.y,ray.y]
 const limits=[4*scale,4*scale,grid.projection.z]
 if(![...base,...speed,...limits].every(Number.isFinite))return fallback
 let entry=0,exit=1
 for(let axis=0;axis<3;axis++){
  // Outward double-arithmetic allowance. GPU uses a separate Float32 margin.
  const pad=64*Number.EPSILON*(1+Math.abs(base[axis])+Math.abs(speed[axis])+limits[axis])
  const lo=axis<2?-limits[axis]-pad:-Infinity,hi=limits[axis]+pad
  const a=base[axis],b=a+speed[axis]
  if(!Number.isFinite(b))return fallback
  if(Math.min(a,b)>hi||Math.max(a,b)<lo)return {entry:1,exit:0,valid:true}
  if(Math.min(a,b)>=lo&&Math.max(a,b)<=hi)continue
  if(speed[axis]===0)continue
  let from=axis<2?(lo-a)/speed[axis]:(speed[axis]<0?Infinity:-Infinity),to=(hi-a)/speed[axis]
  if(speed[axis]<0)[from,to]=[to,from]
  const rounding=64*Number.EPSILON
  entry=Math.max(entry,Math.max(0,from)-rounding);exit=Math.min(exit,Math.min(1,to)+rounding)
  if(entry>exit)return {entry:1,exit:0,valid:true}
 }
 return {entry:Math.max(0,entry),exit:Math.min(1,exit),valid:true}
}

/** Conservative Float32 support, padded for projection, warp and interval
 * division. These are engineering margins, not a proof for every GPU backend.
 * Invalid support returns valid=false and [0,1], never a false empty interval. */
export const CLOUD_FIELD_SUPPORT_GLSL=`
struct CloudFieldSupport{float entry;float exit;bool valid;};
bool cfsFinite(vec3 x){return !any(isnan(x))&&!any(isinf(x));}
CloudFieldSupport cloudFieldSupport(vec3 ray,vec3 eye,vec3 mapEye,vec3 projection){
 CloudFieldSupport r;r.entry=0.;r.exit=1.;r.valid=false;
 if(!cfsFinite(ray)||!cfsFinite(eye)||!cfsFinite(mapEye)||!cfsFinite(projection)||!(projection.z>0.))return r;
 vec3 relative=eye-mapEye,base=vec3(relative.xz-relative.y*projection.xy,relative.y);
 vec3 speed=vec3(ray.xz-ray.y*projection.xy,ray.y);
 vec3 originError=.000002*(vec3(1.)+abs(eye)+abs(mapEye));
 vec2 speedError=.000002*(vec2(1.)+abs(ray.xz)+abs(ray.y)*abs(projection.xy));
 vec2 baseError=originError.xz+originError.y*abs(projection.xy)+.000002*(vec2(1.)+abs(relative.xz)+abs(relative.y)*abs(projection.xy));
 vec3 error=vec3(baseError+speedError,originError.y)+.000002*(vec3(1.)+abs(base)+abs(speed));
 vec3 limit=vec3(${4*CLOUD_FIELD_SCALE_M}.,${4*CLOUD_FIELD_SCALE_M}.,projection.z);
 // The fixed support margin also encloses warp/fade rounding at |q|=1.
 vec3 extent=limit+error+.0001*(vec3(1.)+limit);
 if(!cfsFinite(base)||!cfsFinite(speed)||!cfsFinite(extent))return r;
 float entry=0.,exit=1.;
 for(int axis=0;axis<3;axis++){
  float a=base[axis],b=a+speed[axis],hi=extent[axis];
  if(isnan(b)||isinf(b))return r;
  if(min(a,b)>hi||(axis<2&&max(a,b)<-hi)){r.entry=1.;r.exit=0.;r.valid=true;return r;}
  if(max(a,b)<=hi&&(axis==2||min(a,b)>=-hi))continue;
  if(speed[axis]==0.)continue;
  float from=axis<2?(-hi-a)/speed[axis]:(speed[axis]<0.?1.e30:-1.e30),to=(hi-a)/speed[axis];
  if(speed[axis]<0.){float saved=from;from=to;to=saved;}
  if(isnan(from)||isnan(to))return r;
  // Infinite roots are outside the finite segment and clamp safely.
  from=clamp(from,0.,1.);to=clamp(to,0.,1.);
  entry=max(entry,max(0.,from-.00001));exit=min(exit,min(1.,to+.00001));
  if(entry>exit){r.entry=1.;r.exit=0.;r.valid=true;return r;}
 }
 r.entry=entry;r.exit=exit;r.valid=true;return r;
}
`
