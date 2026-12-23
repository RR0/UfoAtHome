import {CLOUD_FIELD_SCALE_M} from '../engine/atmosphere/CloudField.js'

/** Include after CLOUD_TRANSMISSION_BOUNDS. Bounds spatial displacement in the
 * SAME immutable bilinear map, projection and through value. originRadius bounds
 * changes of (observer-mapEye), not a change of map texels. A source/field epoch
 * predicate remains mandatory. This does not certify unresolved cloud structure.
 * Invalid data never returns a usable drift. Float32 pads require backend checks.
 */
export const CLOUD_TRANSMISSION_DRIFT_GLSL=`
struct CloudTransmissionDrift{float bound;bool valid;};
bool cdFinite(vec3 x){return !any(isnan(x))&&!any(isinf(x));}
CloudTransmissionDrift cloudTransmissionDrift(vec3 ray,vec3 lowerRay,vec3 upperRay,vec3 originRadius,float a,float b){
 CloudTransmissionDrift r;r.bound=1.e30;r.valid=false;
 #ifndef CD_INPUTS_ONLY
 CloudTransmissionRange baseRange=cloudTransmissionBundleBounds(lowerRay,upperRay,a,b);
 bool inputsValid=baseRange.valid;
 #else
 bool inputsValid=cloudTransmissionInputsValid(lowerRay,upperRay,a,b);
 #endif
 if(!inputsValid||!cdFinite(ray)||!cdFinite(originRadius)||any(lessThan(originRadius,vec3(0.)))
  ||any(greaterThan(lowerRay,ray))||any(greaterThan(ray,upperRay)))return r;
 // A correlated identical evaluation has exactly zero drift. Check validity first.
 if(all(equal(lowerRay,upperRay))&&all(equal(originRadius,vec3(0.)))){
  #ifdef CD_INPUTS_ONLY
  // Preserve the original point-domain numerical checks on this shortcut.
  CloudTransmissionRange point=cloudTransmissionBounds(ray,a,b);if(!point.valid)return r;
  #endif
  r.bound=0.;r.valid=true;return r;
 }
 vec3 eye=cloudBoundsEye-cloudBoundsMapEye;
 vec2 projection=cloudBoundsProjection.xy;
 vec2 py0=lowerRay.y*projection,py1=upperRay.y*projection;
 vec2 speedLo=lowerRay.xz-max(py0,py1),speedHi=upperRay.xz-min(py0,py1);
 vec2 centre=eye.xz-eye.y*projection;
 vec2 originDrift=originRadius.xz+originRadius.y*abs(projection);
 vec2 p=centre-originDrift+min(speedLo*a,speedLo*b),q=centre+originDrift+max(speedHi*a,speedHi*b);
 vec3 rayMagnitude=max(abs(lowerRay),abs(upperRay));
 vec2 speedMagnitude=max(abs(speedLo),abs(speedHi));
 vec3 originError=.000002*(vec3(1.)+abs(cloudBoundsEye)+abs(cloudBoundsMapEye)+originRadius);
 vec2 speedError=.000002*(vec2(1.)+rayMagnitude.xz+rayMagnitude.y*abs(projection));
 vec2 baseError=originError.xz+originError.y*abs(projection)+.000002*(vec2(1.)+abs(eye.xz)+abs(eye.y)*abs(projection)+originDrift);
 vec2 error=baseError+speedError+.000002*(vec2(1.)+abs(centre)+originDrift+speedMagnitude);
 vec2 x=cbWarpRange(vec2(p.x-error.x,q.x+error.x)),z=cbWarpRange(vec2(p.y-error.y,q.y+error.y));
 vec2 h=cbPad(vec2(eye.y-originRadius.y+min(lowerRay.y*a,lowerRay.y*b)-originError.y,
  eye.y+originRadius.y+max(upperRay.y*a,upperRay.y*b)+originError.y)/cloudBoundsProjection.z);
 if(any(isnan(x))||any(isinf(x))||any(isnan(z))||any(isinf(z))||any(isnan(h))||any(isinf(h)))return r;
 vec2 ax=cbAbs(x),az=cbAbs(z),edge=vec2(max(max(ax.x,az.x),h.x),max(max(ax.y,az.y),h.y));
 vec2 fade=cbFadeRange(edge);
 if(edge.x>=1.){r.bound=0.;r.valid=true;return r;}
 CloudRawBounds raw=cloudRawBoundsTight(cloudBoundsMap,vec2(x.x,z.x)*48.+48.-.00002,vec2(x.y,z.y)*48.+48.+.00002,cloudBoundsEven,cloudBoundsOdd);
 if(!raw.valid)return r;
 if(raw.value.x==raw.value.y&&(fade.y==0.||raw.value.x==cloudBoundsThrough)){r.bound=0.;r.valid=true;return r;}
 vec3 radius=max(ray-lowerRay,upperRay-ray)*(1.+.000004)+vec3(1.e-36);
 vec2 dp=(originDrift+b*(radius.xz+radius.y*abs(projection)))*1.000008;
 // The rectangle pads locate every ideal-model derivative. They are NOT
 // two independent position drifts: the inherited quadrature error already
 // encloses the ideal canonical integral. Only actual geometric displacement
 // belongs in this Lipschitz bound.
 vec2 dq=dp/(${CLOUD_FIELD_SCALE_M}.*(vec2(1.)+6.*vec2(ax.x,az.x)))*1.000008+vec2(1.e-36);
 float dh=(originRadius.y+b*radius.y)/cloudBoundsProjection.z*1.000008+1.e-36;
 float fadeSlope=edge.x<=.925&&edge.y>=.925?10.:max(cbFadeSlope(edge.x),cbFadeSlope(edge.y));
 float rawDrift=48.*(max(abs(raw.dx.x),abs(raw.dx.y))*dq.x+max(abs(raw.dy.x),abs(raw.dy.y))*dq.y);
 float fadeDrift=min(10.,fadeSlope*1.000008+.00002)*max(max(dq.x,dq.y),dh)*max(abs(cloudBoundsThrough-raw.value.x),abs(cloudBoundsThrough-raw.value.y));
 // |(1-f)deltaRaw+deltaF(through-raw)|. The first coefficient can tighten
 // outside the central footprint, but may never be dropped independently.
 float bound=(1.-fade.x)*rawDrift+fadeDrift;
 r.valid=!isnan(bound)&&!isinf(bound)&&bound>=0.;if(r.valid)r.bound=min(cbDomain.y-cbDomain.x,bound*1.000016+1.e-30);return r;
}
`
