/** Include after AERIAL_KERNEL_BOUNDS_GLSL, CLOUD_TRANSMISSION_BOUNDS and
 * CLOUD_TRANSMISSION_DRIFT_GLSL. Fixed source/medium/map/projection epochs only.
 * This encloses reuse of one canonical signed cloud-weighted integral throughout
 * a ray box and a relative-origin box. The producer still owns source epochs,
 * point integration error, units, projection rounding and material composition.
 * APB_ADAPTIVE subdivides at most 32 leaves; APB_EXPORT_PARTITION exports only
 * a layout proposal. APB_SHARED_PARTITION independently bounds the current
 * family after checking full tagged [0,1] coverage. No proposal is a certificate.
 * A valid bound is NOT acceptance: compare every component to its current budget.
 */
export const AERIAL_PATH_BOUNDS_GLSL=`
#ifdef APB_SHARED_PARTITION
uniform highp sampler2D apbPartition;
#endif
#ifdef APB_EXPORT_PARTITION
vec2 apbExportRanges[32];int apbExportCount=0;
#endif
#ifdef APB_DIAGNOSTICS
vec3 apbSpatial=vec3(0.),apbKernel=vec3(0.),apbEndpoint=vec3(0.);
float apbCloudVariation=0.;
#endif
struct ApbPart{vec3 spatial;vec3 kernel;float cloudVariation;bool valid;};
ApbPart apbPart(AkbKernel k,AkbDomain domain,vec3 originRadius,float a,float b){
 ApbPart p;p.spatial=p.kernel=vec3(1.e30);p.cloudVariation=1.e30;p.valid=false;
 CloudTransmissionRange cloud=cloudTransmissionBounds(k.ray,a,b);
 CloudTransmissionDrift drift=cloudTransmissionDrift(k.ray,k.lower,k.upper,originRadius,a,b);
 if(!cloud.valid||!drift.valid)return p;
 #ifdef APB_SKIP_ZERO
 // Both exact-zero proofs are required, not a small-value cutoff or a product
 // that might underflow. The global endpoint term remains outside this part.
 if(all(equal(cloud.derivative,vec2(0.)))&&drift.bound==0.){p.spatial=p.kernel=vec3(0.);p.cloudVariation=0.;p.valid=true;return p;}
 #endif
 #ifdef APB_SHARED_OPTICS
 AkbOpticalBox optical=akbPrepareOptical(k,domain,a,b);
 AkbBound difference=akbDifferencePrepared(k,domain,a,b,optical),variation=akbVariationPrepared(k,domain,a,b,optical);
 #else
 AkbBound difference=akbDifferenceBounds(k,domain,a,b),variation=akbVariationBounds(k,domain,a,b);
 #endif
 if(!cloud.valid||!drift.valid||!difference.valid||!variation.valid)return p;
 p.cloudVariation=max(abs(cloud.derivative.x),abs(cloud.derivative.y))*(b-a);
 #ifdef APB_GEOMETRIC_VARIATION
 p.cloudVariation=min(p.cloudVariation,cloud.variation);
 #endif
 p.spatial=drift.bound*variation.radius;p.kernel=p.cloudVariation*difference.radius;
 p.valid=akbFinite(p.spatial)&&akbFinite(p.kernel);return p;
}
AkbBound aerialPathReuseBound(AkbKernel k,AkbDomain domain,vec3 originRadius,float sourceWeight,vec3 inheritedError,int bins){
 AkbBound r;r.radius=vec3(1.e30);r.valid=false;
 #ifdef APB_EXPORT_PARTITION
 apbExportCount=0;
 #endif
 #ifdef APB_DIAGNOSTICS
 apbSpatial=apbKernel=apbEndpoint=vec3(0.);apbCloudVariation=0.;
 #endif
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
 vec3 endpointError=endpointWeight*endpoint.radius,correction=vec3(0.);
 #ifdef APB_DIAGNOSTICS
 apbEndpoint=endpointError;
 #endif
 // Inew-I0 = integral (Tnew-T0)dCnew + (T0(1)-w)DeltaC(1)
 //          - integral DeltaC dT0. All products use component-wise TV bounds.
 #ifdef APB_ADAPTIVE
 vec2 ranges[32];ApbPart parts[32];
 ranges[0]=vec2(0.,1.);parts[0]=apbPart(k,domain,originRadius,0.,1.);if(!parts[0].valid)return r;
 vec3 best=parts[0].spatial+parts[0].kernel;
 #ifdef APB_DIAGNOSTICS
 apbSpatial=parts[0].spatial;apbKernel=parts[0].kernel;apbCloudVariation=parts[0].cloudVariation;
 #endif
 int count=1;
 for(int step=1;step<32;step++){
  if(count>=bins)break;
  int selected=0;float priority=-1.;
  for(int j=0;j<32;j++){if(j>=count)break;vec3 e=parts[j].spatial+parts[j].kernel;float score=max(max(e.x,e.y),e.z);if(score>priority){priority=score;selected=j;}}
  float a=ranges[selected].x,b=ranges[selected].y,m=(a+b)*.5;
  if(!(a<m&&m<b))break;
  ApbPart left=apbPart(k,domain,originRadius,a,m),right=apbPart(k,domain,originRadius,m,b);
  if(!left.valid||!right.valid)return r;
  ranges[selected]=vec2(a,m);parts[selected]=left;ranges[count]=vec2(m,b);parts[count]=right;count++;
  // Re-sum nonnegative terms: no cancellation from replacing a large parent.
  vec3 spatial=vec3(0.),kernel=vec3(0.);float cloudVariation=0.;
  for(int j=0;j<32;j++){if(j>=count)break;spatial+=parts[j].spatial;kernel+=parts[j].kernel;cloudVariation+=parts[j].cloudVariation;}
  vec3 next=spatial+kernel;
  for(int c=0;c<3;c++)if(next[c]<best[c]){
   best[c]=next[c];
   #ifdef APB_DIAGNOSTICS
   apbSpatial[c]=spatial[c];apbKernel[c]=kernel[c];
   #endif
  }
  #ifdef APB_DIAGNOSTICS
  apbCloudVariation=cloudVariation;
  #endif
 }
 // Each previous partition is independently valid for the same family. Taking
 // component-wise minima preserves an enclosure even if a split widens a pad.
 correction=best;
 #ifdef APB_EXPORT_PARTITION
 // Sorting only belongs to the tiny proposal pass, not each certificate.
 for(int i=0;i<32;i++){if(i>=count)break;for(int j=i+1;j<32;j++){if(j>=count)break;if(ranges[j].x<ranges[i].x){vec2 saved=ranges[i];ranges[i]=ranges[j];ranges[j]=saved;}}}
 for(int i=0;i<32;i++)apbExportRanges[i]=i<count?ranges[i]:vec2(1.);
 apbExportCount=count;
 #endif
 #else
 #ifdef APB_SHARED_PARTITION
 if(bins!=32||any(notEqual(textureSize(apbPartition,0),ivec2(32,1))))return r;
 float previousEnd=0.;
 #endif
 for(int i=0;i<32;i++){
  if(i>=bins)break;float a=float(i)/float(bins),b=float(i+1)/float(bins);
  #ifdef APB_SHARED_PARTITION
  vec4 proposed=texelFetch(apbPartition,ivec2(i,0),0);
  if(any(isnan(proposed))||any(isinf(proposed))||proposed.z!=1.||proposed.w!=1.
   ||proposed.x!=previousEnd||proposed.x>proposed.y||proposed.x<0.||proposed.y>1.)return r;
  a=proposed.x;b=proposed.y;previousEnd=b;
  if(a==b)continue;
  #endif
  ApbPart p=apbPart(k,domain,originRadius,a,b);if(!p.valid)return r;
  correction+=p.spatial+p.kernel;
  #ifdef APB_DIAGNOSTICS
  apbSpatial+=p.spatial;apbKernel+=p.kernel;apbCloudVariation+=p.cloudVariation;
  #endif
 }
 #ifdef APB_SHARED_PARTITION
 if(previousEnd!=1.)return r;
 #endif
 #endif
 vec3 error=(inheritedError+endpointError+correction)*1.000016+vec3(1.e-36);
 r.valid=akbFinite(error)&&all(greaterThanEqual(error,vec3(0.)));if(r.valid)r.radius=error;return r;
}
`
