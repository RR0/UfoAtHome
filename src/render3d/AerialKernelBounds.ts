/** Optional continuous C(ray,t)-C(canonical,t) enclosure for the declared signed
 * native aerial model. Providers akbNode(i)/akbRadius(i) supply all 25 canonical
 * source values and continuous angular source radii in the SAME unexposed units.
 * Medium, atlas altitude and source epoch are fixed; observer HEIGHT may vary.
 * Density exponents outside [-80,80] or an overflowing full-path rate reject.
 * Prepare once for an immutable kernel and source-array snapshot; reuse that
 * domain only with the same snapshot.
 * This is a kernel enclosure, not a certificate for the cloud-weighted integral.
 * The latter must additionally bound cloud-path variation and inherited error.
 * Float32 pads are engineering allowances, not a universal backend proof.
 * Invalid domains return valid=false and must never authorize history reuse.
 */
export const AERIAL_KERNEL_BOUNDS_GLSL=`
struct AkbKernel{vec3 ray;vec3 lower;vec3 upper;float height;float lowerHeight;float upperHeight;float altitude;vec3 air;vec3 haze;};
struct AkbDomain{float distance;float lowerDistance;float upperDistance;float extent;float lowerExtent;float upperExtent;bool valid;};
struct AkbBound{vec3 radius;bool valid;};
bool akbFinite(vec3 x){return !any(isnan(x))&&!any(isinf(x));}
float akbLength(vec3 x){float m=max(max(abs(x.x),abs(x.y)),abs(x.z));return m==0.?0.:m*length(x/m);}
bool akbCoefficients(vec3 x){
 if(!akbFinite(x)||any(lessThan(x,vec3(0.))))return false;
 for(int c=0;c<3;c++){uint bits=floatBitsToUint(x[c]);if(bits!=0u&&bits<0x00800000u)return false;}return true;
}
AkbDomain akbPrepare(AkbKernel k){
 AkbDomain d;d.distance=d.lowerDistance=d.upperDistance=d.extent=d.lowerExtent=d.upperExtent=0.;d.valid=false;
 if(!akbFinite(k.ray)||!akbFinite(k.lower)||!akbFinite(k.upper)||!akbFinite(vec3(k.height,k.lowerHeight,k.upperHeight))
  ||isnan(k.altitude)||isinf(k.altitude)||!(k.altitude>0.)||!akbCoefficients(k.air)||!akbCoefficients(k.haze)
  ||any(greaterThan(k.lower,k.ray))||any(greaterThan(k.ray,k.upper))||k.lowerHeight>k.height||k.height>k.upperHeight)return d;
 vec3 smallest=vec3(k.lower.x<=0.&&k.upper.x>=0.?0.:min(abs(k.lower.x),abs(k.upper.x)),
  k.lower.y<=0.&&k.upper.y>=0.?0.:min(abs(k.lower.y),abs(k.upper.y)),
  k.lower.z<=0.&&k.upper.z>=0.?0.:min(abs(k.lower.z),abs(k.upper.z)));
 vec3 largest=max(abs(k.lower),abs(k.upper));
 vec2 heightRange=vec2(min(k.lowerHeight,k.lowerHeight+k.lower.y),max(k.upperHeight,k.upperHeight+k.upper.y));
 if(any(isnan(heightRange))||any(isinf(heightRange))||heightRange.x< -96000.||heightRange.y>96000.)return d;
 d.distance=akbLength(k.ray);d.lowerDistance=akbLength(smallest)*(1.-.000004);d.upperDistance=akbLength(largest)*(1.+.000004);
 if(!(d.lowerDistance>=8.673617379884035e-19)||!(d.upperDistance<=1152921504606846976.))return d;
 vec2 density=exp(-heightRange.x/vec2(8000.,1200.));
 if(!akbFinite(d.upperDistance*(k.air*density.x+k.haze*density.y)))return d;
 d.extent=max(d.distance/65536.,-k.ray.y/k.altitude);
 d.lowerExtent=max(d.lowerDistance/65536.,-k.upper.y/k.altitude)*(1.-.000004);
 d.upperExtent=max(d.upperDistance/65536.,-k.lower.y/k.altitude)*(1.+.000004);
 d.valid=akbFinite(vec3(d.extent,d.lowerExtent,d.upperExtent))&&d.lowerExtent>0.&&d.lowerExtent<=d.extent&&d.extent<=d.upperExtent;
 for(int i=0;i<25;i++)d.valid=d.valid&&akbFinite(akbNode(i))&&akbFinite(akbRadius(i))&&all(greaterThanEqual(akbRadius(i),vec3(0.)));
 return d;
}
float akbLoss(float x){if(x<.125)return x*(1.-x*(.5-x*(.16666666666666667-x*(.04166666666666667-x*(.008333333333333333-x*.001388888888888889)))));return 1.-exp(-x);}
float akbExpm1(float x){if(x<.125)return x*(1.+x*(.5+x*(.16666666666666667+x*(.04166666666666667+x*(.008333333333333333+x*.001388888888888889)))));return exp(x)-1.;}
float akbLog1p(float x){if(abs(x)<.125)return x*(1.-x*(.5-x*(.3333333333333333-x*(.25-x*(.2-x*(.1666666666666667-x*(.1428571428571429-x*.125)))))));return log(1.+x);}
float akbParameter(float e,float t){float f=clamp(e*t,0.,1.);return sqrt(f)/(sqrt(f)+sqrt(1.-f));}
float akbMean(float height,float rise,float scale){float x=abs(rise/scale);return exp(-min(height,height+rise)/scale)*(x==0.?1.:akbLoss(x)/x);}
vec3 akbTau(float distance,float height,float rise,vec3 air,vec3 haze,float t){
 return distance*t*(air*akbMean(height,rise*t,8000.)+haze*akbMean(height,rise*t,1200.));
}
vec3 akbLoss(vec3 tau){return vec3(akbLoss(tau.x),akbLoss(tau.y),akbLoss(tau.z));}
// du/de = sqrt(t)/(2 sqrt(e) sqrt(1-e*t) (sqrt(e*t)+sqrt(1-e*t))^2).
// Across saturation, quotient/square-root inequalities give |du|<=2 sqrt(|df|).
float akbParameterDrift(AkbDomain d,float a,float b){
 if(d.lowerExtent*a>=1.)return 0.;
 float de=max(abs(d.lowerExtent-d.extent),abs(d.upperExtent-d.extent));
 if(d.upperExtent*b<1.)return min(1.,de*sqrt(b)/(2.*sqrt(d.lowerExtent)*sqrt(1.-d.upperExtent*b)));
 return min(1.,2.*sqrt(de*b));
}
#ifdef AKB_COUPLED_GEOMETRY
// Reverse triangle inequality couples the two norms instead of treating their
// separately padded absolute evaluations as independent physical displacements.
// |Dnew-D0| <= ||max(|lower-ray|,|upper-ray|)|| = delta.
// Both norms >= lowerDistance, hence |log(Dnew/D0)| <= log1p(delta/lowerDistance).
// max(D/65536,-y/altitude) is Lipschitz with the maximum of the two input drifts.
// Existing absolute domains still locate source cells and derivative envelopes;
// source, parameter and kernel arithmetic margins remain separate and unchanged.
vec2 akbCoupledGeometry(AkbKernel k,AkbDomain d){
 vec3 delta=max(abs(k.lower-k.ray),abs(k.upper-k.ray));
 float distance=akbLength(delta)*1.000008+1.e-36;
 float extent=max(distance/65536.,delta.y/k.altitude)*1.000008+1.e-36;
 float logarithm=akbLog1p(distance/d.lowerDistance)*1.000008+1.e-36;
 return vec2(extent,logarithm);
}
float akbCoupledParameterDrift(AkbDomain d,float de,float a,float b){
 if(d.lowerExtent*a>=1.)return 0.;
 if(d.upperExtent*b<1.)return min(1.,de*sqrt(b)/(2.*sqrt(d.lowerExtent)*sqrt(1.-d.upperExtent*b)));
 return min(1.,2.*sqrt(de*b));
}
#endif
float akbParameterRounding(float extent,float a,float b){
 float eta=.000002;if(extent*a>1.+eta)return 0.;float f=min(1.,extent*b);
 float drift=(1.+eta)*f<1.?eta*sqrt(f)/(2.*sqrt((1.-eta)*(1.-(1.+eta)*f))):2.*sqrt(eta);
 return drift+.000002*sqrt(f)+1.e-36;
}
// TV(S*L) <= max|S| (L(b)-L(a)) + L(b) TV(S), with monotone L.
// Integrate each source-cell slope envelope over its possible u overlap.
AkbBound akbVariationBounds(AkbKernel k,AkbDomain d,float a,float b){
 AkbBound r;r.radius=vec3(1.e30);r.valid=d.valid&&a>=0.&&a<=b&&b<=1.;if(!r.valid)return r;
 if(a==b){r.radius=vec3(0.);return r;}
 float lo=akbParameter(d.lowerExtent,a),hi=akbParameter(d.upperExtent,b);
 vec3 magnitude=vec3(0.),variation=vec3(0.);
 for(int i=0;i<25;i++){
  if(float(i+1)/24.>=lo&&float(i-1)/24.<=hi)magnitude=max(magnitude,abs(akbNode(i))+akbRadius(i));
  if(i<24){float width=max(0.,min(hi,float(i+1)/24.)-max(lo,float(i)/24.));
   #ifdef AKB_SKIP_EMPTY_CELLS
   // No overlap contributes exactly zero; all source data were validated once.
   if(width==0.)continue;
   #endif
   variation+=width*24.*(abs(akbNode(i+1)-akbNode(i))+akbRadius(i+1)+akbRadius(i));}
 }
 vec3 tauLo=akbTau(d.lowerDistance,k.upperHeight,k.upper.y,k.air,k.haze,a),tauHi=akbTau(d.upperDistance,k.lowerHeight,k.lower.y,k.air,k.haze,b);
 vec3 lossLo=akbLoss(tauLo),lossHi=akbLoss(tauHi);
 r.radius=(magnitude*max(vec3(0.),lossHi-lossLo)+lossHi*variation)*1.000016
  +.000008*(1.+(abs(k.height)+max(abs(k.lower.y),abs(k.upper.y)))/1200.)*magnitude*lossHi
  +1.e-36*max(magnitude,vec3(1.));
 r.valid=akbFinite(tauLo)&&akbFinite(tauHi)&&all(greaterThanEqual(tauHi,tauLo))&&all(greaterThanEqual(tauLo,vec3(0.)))
  &&akbFinite(r.radius)&&all(greaterThanEqual(r.radius,vec3(0.)));
 if(!r.valid)r.radius=vec3(1.e30);return r;
}
AkbBound akbDifferenceBounds(AkbKernel k,AkbDomain d,float a,float b){
 AkbBound r;r.radius=vec3(1.e30);r.valid=d.valid&&a>=0.&&a<=b&&b<=1.;if(!r.valid)return r;
 if(b==0.){r.radius=vec3(0.);return r;}
 float rounding=2.*akbParameterRounding(d.upperExtent,a,b);
 float lo=max(0.,akbParameter(d.lowerExtent,a)-rounding),hi=min(1.,akbParameter(d.upperExtent,b)+rounding);
 vec3 uncertainty=vec3(0.),slope=vec3(0.),magnitude=vec3(0.);
 for(int i=0;i<25;i++){
  if(float(i+1)/24.>=lo&&float(i-1)/24.<=hi){uncertainty=max(uncertainty,akbRadius(i));magnitude=max(magnitude,abs(akbNode(i)));}
  if(i<24&&float(i+1)/24.>=lo&&float(i)/24.<=hi)slope=max(slope,24.*abs(akbNode(i+1)-akbNode(i)));
 }
 #ifdef AKB_COUPLED_GEOMETRY
 vec2 geometry=akbCoupledGeometry(k,d);
 float du=min(akbParameterDrift(d,a,b),akbCoupledParameterDrift(d,geometry.x,a,b))+rounding;
 float distanceLog=min(geometry.y,max(abs(akbLog1p((d.lowerDistance-d.distance)/d.distance)),abs(akbLog1p((d.upperDistance-d.distance)/d.distance))));
 #else
 float du=akbParameterDrift(d,a,b)+rounding;
 float distanceLog=max(abs(akbLog1p((d.lowerDistance-d.distance)/d.distance)),abs(akbLog1p((d.upperDistance-d.distance)/d.distance)));
 #endif
 vec3 ds=uncertainty+slope*du;
 float dh=max(abs(k.lowerHeight-k.height),abs(k.upperHeight-k.height)),dr=max(abs(k.lower.y-k.ray.y),abs(k.upper.y-k.ray.y));
 vec2 logDrift=distanceLog+(dh+dr*b)/vec2(8000.,1200.);
 logDrift=logDrift*1.000008+vec2(1.e-36);
 // Pair density at each same t: exp(-deltaHeight/H-deltaRise*t/H), including
 // distance ratio. Monotone positive optical depth bounds every t in [a,b].
 vec3 dt=d.distance*b*(k.air*akbMean(k.height,k.ray.y*b,8000.)*akbExpm1(logDrift.x)
  +k.haze*akbMean(k.height,k.ray.y*b,1200.)*akbExpm1(logDrift.y));
 vec3 tauLo=akbTau(d.lowerDistance,k.upperHeight,k.upper.y,k.air,k.haze,a),tauHi=akbTau(d.upperDistance,k.lowerHeight,k.lower.y,k.air,k.haze,b);
 vec3 dl=min(vec3(1.),dt*exp(-tauLo));
 r.radius=(ds*akbLoss(tauHi)+magnitude*dl)*1.000016
  +.000008*(1.+(abs(k.height)+max(abs(k.lower.y),abs(k.upper.y)))/1200.)*(magnitude+uncertainty)*akbLoss(tauHi)
  +1.e-36*max(magnitude+uncertainty,vec3(1.));
 r.valid=akbFinite(tauLo)&&akbFinite(tauHi)&&akbFinite(dt)&&akbFinite(r.radius)&&all(greaterThanEqual(tauLo,vec3(0.)))
  &&all(greaterThanEqual(tauHi,tauLo))&&all(greaterThanEqual(r.radius,vec3(0.)));
 if(!r.valid)r.radius=vec3(1.e30);return r;
}
#ifdef AKB_PREPARED_API
// Local to one immutable (kernel, domain, interval) call. No global cache can
// survive a changed source, medium or interval. Prepared callers must reuse only
// this exact tuple; standalone entry points prepare their own optical box.
struct AkbOpticalBox{vec3 tauLo;vec3 tauHi;vec3 lossLo;vec3 lossHi;bool valid;};
AkbOpticalBox akbPrepareOptical(AkbKernel k,AkbDomain d,float a,float b){
 AkbOpticalBox o;o.tauLo=o.tauHi=o.lossLo=o.lossHi=vec3(0.);o.valid=d.valid&&a>=0.&&a<=b&&b<=1.;if(!o.valid)return o;
 o.tauLo=akbTau(d.lowerDistance,k.upperHeight,k.upper.y,k.air,k.haze,a);o.tauHi=akbTau(d.upperDistance,k.lowerHeight,k.lower.y,k.air,k.haze,b);
 o.lossLo=akbLoss(o.tauLo);o.lossHi=akbLoss(o.tauHi);
 o.valid=akbFinite(o.tauLo)&&akbFinite(o.tauHi)&&all(greaterThanEqual(o.tauHi,o.tauLo))&&all(greaterThanEqual(o.tauLo,vec3(0.)));return o;
}
AkbBound akbVariationPrepared(AkbKernel k,AkbDomain d,float a,float b,AkbOpticalBox optical){
 AkbBound r;r.radius=vec3(1.e30);r.valid=d.valid&&a>=0.&&a<=b&&b<=1.;if(!r.valid)return r;
 if(a==b){r.radius=vec3(0.);return r;}
 float lo=akbParameter(d.lowerExtent,a),hi=akbParameter(d.upperExtent,b);
 vec3 magnitude=vec3(0.),variation=vec3(0.);
 for(int i=0;i<25;i++){
  if(float(i+1)/24.>=lo&&float(i-1)/24.<=hi)magnitude=max(magnitude,abs(akbNode(i))+akbRadius(i));
  if(i<24){float width=max(0.,min(hi,float(i+1)/24.)-max(lo,float(i)/24.));
   #ifdef AKB_SKIP_EMPTY_CELLS
   // A zero overlap contributes exactly zero; source data were validated once
   // by akbPrepare. Do not fetch/evaluate the other 23 source cells per bin.
   if(width==0.)continue;
   #endif
   variation+=width*24.*(abs(akbNode(i+1)-akbNode(i))+akbRadius(i+1)+akbRadius(i));}
 }
 vec3 tauLo=optical.tauLo,tauHi=optical.tauHi;
 vec3 lossLo=optical.lossLo,lossHi=optical.lossHi;
 r.radius=(magnitude*max(vec3(0.),lossHi-lossLo)+lossHi*variation)*1.000016
  +.000008*(1.+(abs(k.height)+max(abs(k.lower.y),abs(k.upper.y)))/1200.)*magnitude*lossHi
  +1.e-36*max(magnitude,vec3(1.));
 r.valid=optical.valid&&akbFinite(tauLo)&&akbFinite(tauHi)&&all(greaterThanEqual(tauHi,tauLo))&&all(greaterThanEqual(tauLo,vec3(0.)))
  &&akbFinite(r.radius)&&all(greaterThanEqual(r.radius,vec3(0.)));
 if(!r.valid)r.radius=vec3(1.e30);return r;
}
AkbBound akbDifferencePrepared(AkbKernel k,AkbDomain d,float a,float b,AkbOpticalBox optical){
 AkbBound r;r.radius=vec3(1.e30);r.valid=d.valid&&a>=0.&&a<=b&&b<=1.;if(!r.valid)return r;
 if(b==0.){r.radius=vec3(0.);return r;}
 float rounding=2.*akbParameterRounding(d.upperExtent,a,b);
 float lo=max(0.,akbParameter(d.lowerExtent,a)-rounding),hi=min(1.,akbParameter(d.upperExtent,b)+rounding);
 vec3 uncertainty=vec3(0.),slope=vec3(0.),magnitude=vec3(0.);
 for(int i=0;i<25;i++){
  if(float(i+1)/24.>=lo&&float(i-1)/24.<=hi){uncertainty=max(uncertainty,akbRadius(i));magnitude=max(magnitude,abs(akbNode(i)));}
  if(i<24&&float(i+1)/24.>=lo&&float(i)/24.<=hi)slope=max(slope,24.*abs(akbNode(i+1)-akbNode(i)));
 }
 #ifdef AKB_COUPLED_GEOMETRY
 vec2 geometry=akbCoupledGeometry(k,d);
 float du=min(akbParameterDrift(d,a,b),akbCoupledParameterDrift(d,geometry.x,a,b))+rounding;
 float distanceLog=min(geometry.y,max(abs(akbLog1p((d.lowerDistance-d.distance)/d.distance)),abs(akbLog1p((d.upperDistance-d.distance)/d.distance))));
 #else
 float du=akbParameterDrift(d,a,b)+rounding;
 float distanceLog=max(abs(akbLog1p((d.lowerDistance-d.distance)/d.distance)),abs(akbLog1p((d.upperDistance-d.distance)/d.distance)));
 #endif
 vec3 ds=uncertainty+slope*du;
 float dh=max(abs(k.lowerHeight-k.height),abs(k.upperHeight-k.height)),dr=max(abs(k.lower.y-k.ray.y),abs(k.upper.y-k.ray.y));
 vec2 logDrift=distanceLog+(dh+dr*b)/vec2(8000.,1200.);
 logDrift=logDrift*1.000008+vec2(1.e-36);
 // Pair density at each same t: exp(-deltaHeight/H-deltaRise*t/H), including
 // distance ratio. Monotone positive optical depth bounds every t in [a,b].
 vec3 dt=d.distance*b*(k.air*akbMean(k.height,k.ray.y*b,8000.)*akbExpm1(logDrift.x)
  +k.haze*akbMean(k.height,k.ray.y*b,1200.)*akbExpm1(logDrift.y));
 vec3 tauLo=optical.tauLo,tauHi=optical.tauHi;
 vec3 dl=min(vec3(1.),dt*exp(-tauLo));
 r.radius=(ds*optical.lossHi+magnitude*dl)*1.000016
  +.000008*(1.+(abs(k.height)+max(abs(k.lower.y),abs(k.upper.y)))/1200.)*(magnitude+uncertainty)*optical.lossHi
  +1.e-36*max(magnitude+uncertainty,vec3(1.));
 r.valid=optical.valid&&akbFinite(tauLo)&&akbFinite(tauHi)&&akbFinite(dt)&&akbFinite(r.radius)&&all(greaterThanEqual(tauLo,vec3(0.)))
  &&all(greaterThanEqual(tauHi,tauLo))&&all(greaterThanEqual(r.radius,vec3(0.)));
 if(!r.valid)r.radius=vec3(1.e30);return r;
}
#endif
`
