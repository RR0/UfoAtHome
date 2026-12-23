/** Include after AERIAL_KERNEL_BOUNDS_GLSL, CLOUD_TRANSMISSION_BOUNDS and
 * CLOUD_TRANSMISSION_DRIFT_GLSL. Fixed source/medium/map/projection epochs only.
 * This encloses reuse of one canonical signed cloud-weighted integral throughout
 * a ray box and a relative-origin box. The producer still owns source epochs,
 * point integration error, units, projection rounding and material composition.
 * A valid bound is NOT acceptance: compare every component to its current budget.
 */
export const AERIAL_PATH_BOUNDS_GLSL=`
AkbBound aerialPathReuseBound(AkbKernel k,AkbDomain domain,vec3 originRadius,float sourceWeight,vec3 inheritedError,int bins){
 AkbBound r;r.radius=vec3(1.e30);r.valid=false;
 if(!domain.valid||bins<1||bins>32||!akbFinite(originRadius)||any(lessThan(originRadius,vec3(0.)))
  ||!akbFinite(inheritedError)||any(lessThan(inheritedError,vec3(0.)))||isnan(sourceWeight)||isinf(sourceWeight)
  ||sourceWeight<cbDomain.x||sourceWeight>cbDomain.y||k.height!=cloudBoundsEye.y)return r;
 float originPad=originRadius.y==0.?0.:.000002*(1.+abs(k.height)+originRadius.y);
 if(k.lowerHeight>k.height-originRadius.y-originPad||k.upperHeight<k.height+originRadius.y+originPad)return r;
 CloudTransmissionRange end=cloudTransmissionBounds(k.ray,1.,1.);
 AkbBound endpoint=akbDifferenceBounds(k,domain,1.,1.);
 if(!end.valid||!endpoint.valid)return r;
 if(all(equal(k.lower,k.upper))&&all(equal(originRadius,vec3(0.)))){r.radius=inheritedError;r.valid=true;return r;}
 float endpointWeight=max(abs(end.value.x-sourceWeight),abs(end.value.y-sourceWeight));
 vec3 error=inheritedError+endpointWeight*endpoint.radius;
 // Inew-I0 = integral (Tnew-T0)dCnew + (T0(1)-w)DeltaC(1)
 //          - integral DeltaC dT0. All products use component-wise TV bounds.
 for(int i=0;i<32;i++){
  if(i>=bins)break;float a=float(i)/float(bins),b=float(i+1)/float(bins);
  CloudTransmissionRange cloud=cloudTransmissionBounds(k.ray,a,b);
  CloudTransmissionDrift drift=cloudTransmissionDrift(k.ray,k.lower,k.upper,originRadius,a,b);
  AkbBound difference=akbDifferenceBounds(k,domain,a,b),variation=akbVariationBounds(k,domain,a,b);
  if(!cloud.valid||!drift.valid||!difference.valid||!variation.valid)return r;
  float cloudVariation=max(abs(cloud.derivative.x),abs(cloud.derivative.y))*(b-a);
  error+=drift.bound*variation.radius+cloudVariation*difference.radius;
 }
 error=error*1.000016+vec3(1.e-36);
 r.valid=akbFinite(error)&&all(greaterThanEqual(error,vec3(0.)));if(r.valid)r.radius=error;return r;
}
`
