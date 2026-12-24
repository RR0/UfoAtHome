/** Diagnostic GPU port of the bounded Stieltjes quadrature. Not installed in
 * playback. The caller supplies raw atlas nodes and continuous cloud enclosures.
 * Discretization bounds concern the interpolated model in real arithmetic;
 * floating-point allowances below are engineering margins, not a GPU proof.
 * Providers: bsSourceNode(int), bsCloudRange(a,b), bsCloudDerivative(a,b),
 * bsCloudAt(t). An inverted range rejects the entire result.
 */
export const GPU_BOUNDED_SCATTERING=`
#ifndef BS_NODE_COUNT
#define BS_NODE_COUNT 25
#endif
#ifndef BS_MAX_STEPS
#define BS_MAX_STEPS 1024
#endif
float bsLength,bsRise;
#ifdef BS_DYNAMIC_INPUTS
float bsEyeHeight,bsAtlasAltitude,bsWeight;
vec3 bsAir,bsHaze,bsAbsolute;
float bsRelative;
int bsIntervalLimit;
vec2 bsDomain; // [0,1] physical; [-1,1] only for a signed difference.
#else
uniform float bsEyeHeight,bsAtlasAltitude,bsWeight;
uniform vec3 bsAir,bsHaze;
#ifdef BS_DYNAMIC_ACCURACY
vec3 bsAbsolute;float bsRelative;
#else
uniform vec3 bsAbsolute;uniform float bsRelative;
#endif
uniform int bsIntervalLimit;
uniform vec2 bsDomain; // [0,1] physical; [-1,1] only for a signed difference.
#endif
#ifndef BS_CUSTOM_DOMAIN
float bsIntegrationBegin(){return 0.;}
float bsIntegrationEnd(){return 1.;}
float bsIntegrationWeight(){return bsWeight;}
#endif
vec3 bsSourceMaximum(vec3 a,vec3 b){
#ifdef BS_SIGNED_SOURCE
return max(abs(a),abs(b));
#else
return max(a,b);
#endif
}
struct BsPoint{float t;float u;vec3 raw;vec3 source;vec3 loss;vec3 transmission;vec2 density;vec3 cumulative;};
struct BsPart{vec3 value;vec3 error;float weightMaximum;bool valid;};
struct BsResult{vec3 value;vec3 error;vec3 tolerance;bool converged;int steps;int intervals;int rejection;};
bool bsFinite(vec3 x){return !any(isnan(x))&&!any(isinf(x));}
float bsLoss(float x){
  if(x<.125)return x*(1.-x*(.5-x*(.16666666666666667-x*(.04166666666666667-x*(.008333333333333333-x*.001388888888888889)))));
  return 1.-exp(-x);
}
vec3 bsLoss(vec3 x){return vec3(bsLoss(x.x),bsLoss(x.y),bsLoss(x.z));}
float bsMean(float rise,float scale){
  float x=abs(rise/scale);
  return exp(-min(bsEyeHeight,bsEyeHeight+rise)/scale)*(x==0.?1.:bsLoss(x)/x);
}
float bsExtent(){return max(bsLength/65536.,-bsRise/bsAtlasAltitude);}
BsPoint bsPoint(float t){
  BsPoint p;p.t=t;
  float f=clamp(bsExtent()*t,0.,1.),q=sqrt(f);p.u=q/(q+sqrt(1.-f));
  float column=float(BS_NODE_COUNT-1)*p.u;int cell=min(BS_NODE_COUNT-2,int(floor(column)));
  p.raw=mix(bsSourceNode(cell),bsSourceNode(cell+1),column-float(cell));
#ifdef BS_SIGNED_SOURCE
  p.source=p.raw;
#else
  p.source=max(p.raw,vec3(0.));
#endif
  vec3 tau=bsLength*t*(bsAir*bsMean(bsRise*t,8000.)+bsHaze*bsMean(bsRise*t,1200.));
  p.loss=bsLoss(tau);p.transmission=exp(-tau);
  p.density=exp(-(bsEyeHeight+bsRise*t)/vec2(8000.,1200.));p.cumulative=p.source*p.loss;return p;
}
vec2 bsProduct(vec2 a,vec2 b){vec4 p=vec4(a.x*b.x,a.x*b.y,a.y*b.x,a.y*b.y);return vec2(min(min(p.x,p.y),min(p.z,p.w)),max(max(p.x,p.y),max(p.z,p.w)));}
float bsDtDu(float u){float d=u*u+(1.-u)*(1.-u);return 2.*u*(1.-u)/(d*d*bsExtent());}
BsPart bsPart(BsPoint a,BsPoint b){
  BsPart p;float weight=bsIntegrationWeight();vec2 r=bsCloudRange(a.t,b.t);p.valid=r.x<=r.y&&r.x>=bsDomain.x&&r.y<=bsDomain.y&&!any(isnan(r))&&!any(isinf(r));
  p.weightMaximum=max(abs(r.x-weight),abs(r.y-weight))+.000002;
  vec3 change=b.cumulative-a.cumulative;
  p.value=((r.x+r.y)*.5-weight)*change;
  p.error=(r.y-r.x)*.5*(bsSourceMaximum(a.source,b.source)*max(vec3(0.),b.loss-a.loss)+max(a.loss,b.loss)*abs(b.source-a.source));
  #ifndef BS_RANGE_ONLY
  if(p.valid&&any(greaterThan(p.error,vec3(0.)))&&b.u>a.u&&b.t<=1./bsExtent()){
    float ta=bsCloudAt(a.t),tb=bsCloudAt(b.t);vec2 slope=bsCloudDerivative(a.t,b.t);
    p.valid=ta>=bsDomain.x&&ta<=bsDomain.y&&tb>=bsDomain.x&&tb<=bsDomain.y&&slope.x<=slope.y&&!any(isnan(slope))&&!any(isinf(slope));
    float du=b.u-a.u,da=bsDtDu(a.u),db=bsDtDu(b.u);
    vec2 dt=vec2(min(da,db),a.u<=.5&&b.u>=.5?2./bsExtent():max(da,db));vec2 cloudSlope=bsProduct(slope,dt);
    int cell=min(BS_NODE_COUNT-2,int(floor((a.u+b.u)*.5*float(BS_NODE_COUNT-1))));
    vec3 sourceSlope=float(BS_NODE_COUNT-1)*(bsSourceNode(cell+1)-bsSourceNode(cell));
    vec3 rateA=bsLength*(bsAir*a.density.x+bsHaze*a.density.y),rateB=bsLength*(bsAir*b.density.x+bsHaze*b.density.y);
    for(int c=0;c<3;c++){
      #ifdef BS_SIGNED_SOURCE
      vec2 ds=vec2(sourceSlope[c]);
#else
      vec2 ds=a.raw[c]>=0.&&b.raw[c]>=0.?vec2(sourceSlope[c]):a.raw[c]<=0.&&b.raw[c]<=0.?vec2(0.):vec2(min(0.,sourceSlope[c]),max(0.,sourceSlope[c]));
      #endif
      vec2 dl=vec2(b.transmission[c]*min(rateA[c],rateB[c]),a.transmission[c]*max(rateA[c],rateB[c]));
      vec2 first=bsProduct(ds,vec2(a.loss[c],b.loss[c]));
      vec2 second=bsProduct(vec2(min(a.source[c],b.source[c]),max(a.source[c],b.source[c])),bsProduct(dl,dt));
      float width=max(0.,first.y+second.y-first.x-second.x);
      float estimate=((ta+tb)*.5-weight)*change[c];
      float bound=abs(change[c])*du*.125*(cloudSlope.y-cloudSlope.x)+du*.25*width*(r.y-r.x);
      float lo=max(p.value[c]-p.error[c],estimate-bound),hi=min(p.value[c]+p.error[c],estimate+bound);
      if(lo<=hi){p.value[c]=(lo+hi)*.5;p.error[c]=(hi-lo)*.5;}
      // Small floating enclosure inconsistencies retain the original wider bound.
    }
  }
  #endif
  p.valid=p.valid&&bsFinite(p.value)&&bsFinite(p.error);return p;
}
void bsAdd(inout vec3 sum,inout vec3 compensation,vec3 value){vec3 adjusted=value-compensation;vec3 next=sum+adjusted;compensation=(next-sum)-adjusted;sum=next;}
BsResult bsReject(BsResult r){r.value=vec3(0.);r.error=vec3(1.e30);r.converged=false;return r;}
float bsKnot(int index){float begin=bsIntegrationBegin(),end=bsIntegrationEnd();if(index>=BS_NODE_COUNT)return end;float s=float(index)/float(BS_NODE_COUNT-1);return clamp(s*s/(s*s+(1.-s)*(1.-s))/bsExtent(),begin,end);}
#ifndef BS_EXTERNAL_NUMERICS
vec3 bsNumericalError(vec3 value,vec3 variation,vec3 cumulative,vec3 sourceMagnitude,vec3 loss,int intervals,float maxWeight){return .000004*(abs(value)+variation+abs(cumulative)+sourceMagnitude*loss)+1.e-36*max(sourceMagnitude*loss,vec3(1.));}
#endif
BsResult bsIntegrate(){
  BsResult result;result.value=vec3(0.);result.error=vec3(0.);result.converged=false;result.steps=0;result.intervals=0;result.rejection=2;
  float begin=bsIntegrationBegin(),end=bsIntegrationEnd(),weight=bsIntegrationWeight();
  BsPoint initial=bsPoint(begin),terminal=bsPoint(end),endpoint=bsPoint(1.);result.tolerance=bsAbsolute+bsRelative*abs(endpoint.cumulative);
  #ifdef BS_RESERVED_ERROR
  result.tolerance-=bsReservedError();
  #endif
  if(bsIntervalLimit<1||!(bsLength>0.)||!(bsAtlasAltitude>0.)||!bsFinite(vec3(bsLength,bsRise,bsEyeHeight))||!bsFinite(vec3(bsAtlasAltitude,bsWeight,bsRelative))||any(isnan(bsDomain))||any(isinf(bsDomain))||bsDomain.x>=bsDomain.y||bsWeight<bsDomain.x||bsWeight>bsDomain.y||bsRelative<0.||!bsFinite(bsAir)||!bsFinite(bsHaze)||any(lessThan(bsAir,vec3(0.)))||any(lessThan(bsHaze,vec3(0.)))||any(lessThan(bsAbsolute,vec3(0.)))||!bsFinite(result.tolerance)||any(lessThanEqual(result.tolerance,vec3(0.)))){result.rejection=1;return bsReject(result);}
  if(!(begin>=0.&&begin<=end&&end<=1.)||isnan(weight)||isinf(weight)||weight<bsDomain.x||weight>bsDomain.y){result.rejection=1;return bsReject(result);}
  vec3 sourceMagnitude=vec3(0.);
  for(int i=0;i<BS_NODE_COUNT;i++)sourceMagnitude=max(sourceMagnitude,abs(bsSourceNode(i)));
  vec2 whole=bsCloudRange(begin,end);
  if(whole.x>whole.y||whole.x<bsDomain.x||whole.y>bsDomain.y||any(isnan(whole))||any(isinf(whole))){result.rejection=1;return bsReject(result);}
  if(begin==end){result.converged=true;result.rejection=0;return result;}
  vec3 numericalCumulative=abs(initial.cumulative)+abs(terminal.cumulative),numericalLoss=initial.loss+terminal.loss;
  float maximumWeight=max(abs(whole.x-weight),abs(whole.y-weight));
  if(whole.x==whole.y){
    if(whole.x==weight){result.converged=true;result.rejection=0;return result;}
    result.value=(whole.x-weight)*(terminal.cumulative-initial.cumulative);
    result.error=bsNumericalError(result.value,vec3(0.),numericalCumulative,sourceMagnitude,numericalLoss,1,maximumWeight);
    result.converged=bsFinite(result.value)&&bsFinite(result.error)&&all(lessThanEqual(result.error,result.tolerance));
    result.rejection=result.converged?0:3;if(result.converged)return result;return bsReject(result);
  }
  #if defined(BS_DYNAMIC_ACCURACY) && !defined(BS_EXTERNAL_NUMERICS)
  // The declared numerical allowance is nonnegative in |value| and variation.
  // No refinement can satisfy a budget below its fixed endpoint/source terms.
  vec3 minimumNumerics=bsNumericalError(vec3(0.),vec3(0.),numericalCumulative,sourceMagnitude,numericalLoss,0,0.);
  if(any(greaterThan(minimumNumerics,result.tolerance))){result.rejection=3;return bsReject(result);}
  #endif
  #ifdef BS_GLOBAL_BUDGET
  #ifndef BS_GLOBAL_CAPACITY
  #define BS_GLOBAL_CAPACITY 32
  #endif
  if(bsIntervalLimit>BS_GLOBAL_CAPACITY){result.rejection=1;return bsReject(result);}
  vec2 ranges[BS_GLOBAL_CAPACITY];vec3 values[BS_GLOBAL_CAPACITY],errors[BS_GLOBAL_CAPACITY];float priorities[BS_GLOBAL_CAPACITY],weights[BS_GLOBAL_CAPACITY];
  int count=0;float from=begin;vec3 valueComp=vec3(0.),errorComp=vec3(0.),variationInitial=vec3(0.);
  for(int i=1;i<=BS_NODE_COUNT;i++){
    float to=bsKnot(i);if(to<=from)continue;
    if(count>=bsIntervalLimit)return bsReject(result);
    BsPoint left=bsPoint(from),right=bsPoint(to);BsPart p=bsPart(left,right);if(!p.valid){result.rejection=1;return bsReject(result);}
    ranges[count]=vec2(from,to);values[count]=p.value;errors[count]=p.error;weights[count]=p.weightMaximum;vec3 relative=p.error/result.tolerance;priorities[count]=max(max(relative.x,relative.y),relative.z);
    bsAdd(result.value,valueComp,p.value);bsAdd(result.error,errorComp,p.error);
    variationInitial+=bsSourceMaximum(left.source,right.source)*max(vec3(0.),right.loss-left.loss)+max(left.loss,right.loss)*abs(right.source-left.source);
    count++;result.steps++;from=to;if(to>=end)break;
  }
  for(int step=0;step<BS_GLOBAL_CAPACITY;step++){
    result.intervals=count;float weightSum=0.;for(int i=0;i<BS_GLOBAL_CAPACITY;i++){if(i>=count)break;weightSum+=weights[i];}weightSum*=1.000004;vec3 numerical=bsNumericalError(result.value,variationInitial,numericalCumulative,sourceMagnitude,numericalLoss,count,weightSum);
    if(all(lessThanEqual(max(result.error,vec3(0.))+numerical,result.tolerance))){result.error=max(result.error,vec3(0.))+numerical;result.converged=bsFinite(result.value)&&bsFinite(result.error);result.rejection=result.converged?0:3;if(result.converged)return result;return bsReject(result);}
    if(count>=bsIntervalLimit||result.steps+2>BS_MAX_STEPS)return bsReject(result);
    int selected=0;float priority=-1.;for(int i=0;i<BS_GLOBAL_CAPACITY;i++){if(i>=count)break;if(priorities[i]>priority){priority=priorities[i];selected=i;}}
    if(priority<=0.){result.rejection=3;return bsReject(result);}
    vec2 range=ranges[selected];float middle=(range.x+range.y)*.5;if(middle<=range.x||middle>=range.y){result.rejection=4;return bsReject(result);}
    BsPoint left=bsPoint(range.x),mid=bsPoint(middle),right=bsPoint(range.y);BsPart a=bsPart(left,mid),b=bsPart(mid,right);
    if(!a.valid||!b.valid){result.rejection=1;return bsReject(result);}
    bsAdd(result.value,valueComp,-values[selected]);bsAdd(result.error,errorComp,-errors[selected]);
    bsAdd(result.value,valueComp,a.value);bsAdd(result.error,errorComp,a.error);bsAdd(result.value,valueComp,b.value);bsAdd(result.error,errorComp,b.error);
    ranges[selected]=vec2(range.x,middle);values[selected]=a.value;errors[selected]=a.error;weights[selected]=a.weightMaximum;vec3 relativeA=a.error/result.tolerance;priorities[selected]=max(max(relativeA.x,relativeA.y),relativeA.z);
    ranges[count]=vec2(middle,range.y);values[count]=b.value;errors[count]=b.error;weights[count]=b.weightMaximum;vec3 relativeB=b.error/result.tolerance;priorities[count]=max(max(relativeB.x,relativeB.y),relativeB.z);
    count++;result.steps+=2;
  }
  return bsReject(result);
  #else
  vec2 stack[24];int top=0,cell=0;for(int i=0;i<BS_NODE_COUNT;i++){if(bsKnot(cell+1)>begin)break;cell++;}
  float a=begin,b=bsKnot(cell+1),weightSum=0.;vec3 variation=vec3(0.),valueCompensation=vec3(0.),errorCompensation=vec3(0.),variationCompensation=vec3(0.);
  for(int step=0;step<BS_MAX_STEPS;step++){
    result.steps=step+1;if(result.intervals>=bsIntervalLimit)return bsReject(result);BsPoint left=bsPoint(a),right=bsPoint(b);BsPart p=bsPart(left,right);
    if(!p.valid){result.rejection=1;return bsReject(result);}
    if(all(lessThanEqual(p.error,max(result.tolerance*.75-result.error,vec3(0.))*(b-a)/(end-a)))){
      weightSum+=p.weightMaximum;bsAdd(result.value,valueCompensation,p.value);bsAdd(result.error,errorCompensation,p.error);bsAdd(variation,variationCompensation,bsSourceMaximum(left.source,right.source)*max(vec3(0.),right.loss-left.loss)+max(left.loss,right.loss)*abs(right.source-left.source));result.intervals++;
      if(top>0){vec2 next=stack[--top];a=next.x;b=next.y;}
      else{
        if(b>=end){
          result.error+=bsNumericalError(result.value,variation,numericalCumulative,sourceMagnitude,numericalLoss,result.intervals,weightSum*1.000004);
          result.converged=bsFinite(result.value)&&bsFinite(result.error)&&all(lessThanEqual(result.error,result.tolerance));result.rejection=result.converged?0:3;if(result.converged)return result;return bsReject(result);
        }
        cell++;a=b;b=bsKnot(cell+1);
      }
    }else{
      float mid=(a+b)*.5;if(top>=24||mid<=a||mid>=b){result.rejection=4;return bsReject(result);}
      stack[top++]=vec2(mid,b);b=mid;
    }
  }
  return bsReject(result);
  #endif
}
`
