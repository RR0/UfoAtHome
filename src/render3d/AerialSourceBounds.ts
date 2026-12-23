import {pathWidth,pathHeight,directPathHeight} from './AerialVolume.js'

/** Optional native signed-source enclosures, not installed in playback.
 * The model is explicit bilinear interpolation of the native Float32 texels;
 * it does not assume a precision for hardware linear filtering. Ray boxes are
 * continuous. Wide/polar domains fail closed rather than sampling a few rays.
 * Float32/trigonometric pads are engineering allowances, not a universal proof.
 */
export const AERIAL_SOURCE_BOUNDS_GLSL=`
uniform highp sampler2D asbAtlas;
const int asbWidth=${pathWidth},asbHeight=${directPathHeight},asbDx=${pathWidth/5},asbDy=${pathHeight/5};
const float asbPeriod=${pathWidth/5-1}.;
struct AsbDomain{vec2 centre;vec2 lower;vec2 upper;bool valid;};
struct AsbSource{vec3 value;vec3 radius;bool valid;};
bool asbFinite(vec3 x){return !any(isnan(x))&&!any(isinf(x));}
float asbLength(vec3 ray){
 float magnitude=max(max(abs(ray.x),abs(ray.y)),abs(ray.z));
 return magnitude==0.?0.:magnitude*length(ray/magnitude);
}
float asbRow(float mu){float a=asin(clamp(mu,-1.,1.));return (1.+sign(a)*sqrt(abs(a)*.63661977236758))*${(pathHeight/5-1)/2}.;}
vec2 asbGrid(vec3 ray){return vec2(fract(atan(ray.x,-ray.z)*.15915494309189535)*asbPeriod,asbRow(ray.y/asbLength(ray)));}
AsbDomain asbRayBox(vec3 ray,vec3 lower,vec3 upper){
 AsbDomain r;r.valid=asbFinite(ray)&&asbFinite(lower)&&asbFinite(upper)&&all(lessThanEqual(lower,ray))&&all(lessThanEqual(ray,upper));
 r.centre=r.lower=r.upper=vec2(0.);
 float distance=asbLength(ray);
 // Scaled norms avoid overflowing/underflowing component squares. Also keep
 // metric scalings in a normal Float32 domain; other paths use the fresh provider.
 float component=max(max(abs(ray.x),abs(ray.y)),abs(ray.z));
 if(!r.valid||!(distance>0.)||isnan(distance)||isinf(distance)||component<8.673617379884035e-19||component>1152921504606846976.){r.valid=false;return r;}
 // An azimuth around a box containing the vertical axis has no short branch.
 if(lower.x<=0.&&upper.x>=0.&&lower.z<=0.&&upper.z>=0.){r.valid=false;return r;}
 r.centre=asbGrid(ray);
 if(all(equal(lower,upper))){r.lower=r.upper=r.centre;return r;}
 vec3 smallest=vec3(lower.x<=0.&&upper.x>=0.?0.:min(abs(lower.x),abs(upper.x)),
  lower.y<=0.&&upper.y>=0.?0.:min(abs(lower.y),abs(upper.y)),
  lower.z<=0.&&upper.z>=0.?0.:min(abs(lower.z),abs(upper.z)));
 vec3 largest=max(abs(lower),abs(upper));
 if(max(max(largest.x,largest.y),largest.z)>1152921504606846976.){r.valid=false;return r;}
 float dmin=asbLength(smallest),dmax=asbLength(largest);
 if(!(dmin>=8.673617379884035e-19)||isinf(dmax)){r.valid=false;return r;}
 vec4 products=vec4(lower.y/dmin,lower.y/dmax,upper.y/dmin,upper.y/dmax);
 vec2 mu=vec2(min(min(products.x,products.y),min(products.z,products.w)),max(max(products.x,products.y),max(products.z,products.w)));
 float muPad=.000003814697265625*max(abs(mu.x),abs(mu.y))+1.e-30;mu=clamp(mu+vec2(-muPad,muPad),-1.,1.);
 // The angular extrema of a rectangle not containing the axis occur at corners.
 float angle=atan(ray.x,-ray.z);vec2 delta=vec2(1.e30,-1.e30);
 for(int i=0;i<4;i++){
  float x=(i&1)==0?lower.x:upper.x,z=(i&2)==0?lower.z:upper.z;
  float a=atan(x,-z)-angle;a=mod(a+3.141592653589793,6.283185307179586)-3.141592653589793;
  delta=vec2(min(delta.x,a),max(delta.y,a));
 }
 delta*=asbPeriod*.15915494309189535;
 r.lower=vec2(r.centre.x+delta.x,min(asbRow(mu.x),r.centre.y))-.0003;
 r.upper=vec2(r.centre.x+delta.y,max(asbRow(mu.y),r.centre.y))+.0003;
 r.lower.y=max(0.,r.lower.y);r.upper.y=min(float(asbDy-1),r.upper.y);
 r.valid=!any(isnan(r.lower))&&!any(isinf(r.lower))&&!any(isnan(r.upper))&&!any(isinf(r.upper))
  &&all(lessThanEqual(r.lower,r.upper));return r;
}
vec4 asbTexel(int node,int layer,ivec2 p){
 ivec2 origin=ivec2((node%5)*asbDx,(node/5)*asbDy+layer*${pathHeight});
 return texelFetch(asbAtlas,origin+clamp(p,ivec2(0),ivec2(asbDx-1,asbDy-1)),0);
}
bool asbTexelValid(vec4 x){return asbFinite(x.rgb)&&x.a==1.;}
// The cell is already clamped to 0..(size-2); its four neighbours remain
// inside one angular tile. Prepare cell/fractions once for all 25 source knots.
vec3 asbSampleCell(int node,int layer,ivec2 cell,vec2 f){
 ivec2 p=ivec2((node%5)*asbDx,(node/5)*asbDy+layer*${pathHeight})+cell;
 return mix(mix(texelFetch(asbAtlas,p,0).rgb,texelFetch(asbAtlas,p+ivec2(1,0),0).rgb,f.x),
  mix(texelFetch(asbAtlas,p+ivec2(0,1),0).rgb,texelFetch(asbAtlas,p+1,0).rgb,f.x),f.y);
}
vec3 asbSample(int node,int layer,vec2 grid){
 grid=clamp(grid,vec2(0.),vec2(asbDx-1,asbDy-1));
 ivec2 cell=min(ivec2(floor(grid)),ivec2(asbDx-2,asbDy-2));
 return asbSampleCell(node,layer,cell,grid-vec2(cell));
}
AsbSource asbNodeBox(int node,int layer,AsbDomain domain){
 AsbSource r;r.value=vec3(0.);r.radius=vec3(1.e30);r.valid=domain.valid&&node>=0&&node<25&&layer>=0&&layer<2
  &&all(equal(textureSize(asbAtlas,0),ivec2(asbWidth,asbHeight)))
  &&domain.centre.x>=0.&&domain.centre.x<=asbPeriod
  &&domain.lower.x<=domain.centre.x&&domain.centre.x<=domain.upper.x
  &&domain.lower.y<=domain.centre.y&&domain.centre.y<=domain.upper.y
  &&all(greaterThanEqual(domain.lower.yx,vec2(0.,-2.)))
  &&domain.upper.y<=float(asbDy-1)&&domain.upper.x<=asbPeriod+2.
  &&all(lessThanEqual(domain.upper-domain.lower,vec2(1.99)));
 if(!r.valid)return r;
 ivec2 cell=min(ivec2(floor(domain.centre)),ivec2(asbDx-2,asbDy-2));vec2 fraction=domain.centre-vec2(cell);
 vec4 ca=asbTexel(node,layer,cell),cb=asbTexel(node,layer,cell+ivec2(1,0)),cc=asbTexel(node,layer,cell+ivec2(0,1)),cd=asbTexel(node,layer,cell+1);
 r.valid=asbTexelValid(ca)&&asbTexelValid(cb)&&asbTexelValid(cc)&&asbTexelValid(cd);
 r.value=mix(mix(ca.rgb,cb.rgb,fraction.x),mix(cc.rgb,cd.rgb,fraction.x),fraction.y);
 vec3 gx=vec3(0.),gy=vec3(0.),magnitude=vec3(0.),seam=vec3(0.);
 ivec2 from=ivec2(floor(domain.lower))-1,to=ivec2(floor(domain.upper));
 bool wraps=domain.lower.x<0.||domain.upper.x>=asbPeriod;
 for(int j=0;j<5;j++)for(int i=0;i<5;i++){
  ivec2 p=from+ivec2(i,j);
  if(any(greaterThan(p,to))||float(p.x+1)<domain.lower.x||float(p.y+1)<domain.lower.y||p.y<0||p.y>=asbDy-1)continue;
  p.x=((p.x%int(asbPeriod))+int(asbPeriod))%int(asbPeriod);
  vec4 a=asbTexel(node,layer,p),b=asbTexel(node,layer,p+ivec2(1,0)),c=asbTexel(node,layer,p+ivec2(0,1)),d=asbTexel(node,layer,p+1);
  r.valid=r.valid&&asbTexelValid(a)&&asbTexelValid(b)&&asbTexelValid(c)&&asbTexelValid(d);
  vec3 m=max(max(abs(a.rgb),abs(b.rgb)),max(abs(c.rgb),abs(d.rgb)));
  magnitude=max(magnitude,m);
  gx=max(gx,max(abs(b.rgb-a.rgb),abs(d.rgb-c.rgb))+.00000095367431640625*m);
  gy=max(gy,max(abs(c.rgb-a.rgb),abs(d.rgb-b.rgb))+.00000095367431640625*m);
  if(wraps){
   vec4 left=asbTexel(node,layer,ivec2(0,p.y)),right=asbTexel(node,layer,ivec2(asbDx-1,p.y));
   vec4 leftUp=asbTexel(node,layer,ivec2(0,p.y+1)),rightUp=asbTexel(node,layer,ivec2(asbDx-1,p.y+1));
   r.valid=r.valid&&asbTexelValid(left)&&asbTexelValid(right)&&asbTexelValid(leftUp)&&asbTexelValid(rightUp);
   seam=max(seam,max(abs(left.rgb-right.rgb),abs(leftUp.rgb-rightUp.rgb))+.00000095367431640625*max(max(abs(left.rgb),abs(right.rgb)),max(abs(leftUp.rgb),abs(rightUp.rgb))));
  }
 }
 vec2 drift=max(domain.centre-domain.lower,domain.upper-domain.centre);
 r.radius=(gx*drift.x+gy*drift.y+seam)*1.000008+.000004*magnitude+vec3(1.e-30);
 r.valid=r.valid&&asbFinite(r.value)&&asbFinite(r.radius)&&all(greaterThanEqual(r.radius,vec3(0.)));
 if(!r.valid){r.value=vec3(0.);r.radius=vec3(1.e30);}
 return r;
}
`
