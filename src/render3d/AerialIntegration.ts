import { AtmosphereProfile } from "../engine/atmosphere/AtmosphereProfile.js"

// Keep the starting density at least exp(-50), far from Float32 underflow/overflow.
// A high-altitude descent must use the analytic endpoint formula instead of recovering from zero.
export const MAX_RECURRENCE_EYE_HEIGHT_M = 50 * Math.min(AtmosphereProfile.RAYLEIGH_SCALE_HEIGHT_M, AtmosphereProfile.AEROSOL_SCALE_HEIGHT_M)

/** Stable optical-depth recurrence for equally spaced points on one straight ray.
 * Densities advance geometrically; integrate each step before advancing them.
 * It is the same exponential-density model as aerialMeanDensity, not a constant-density shortcut.
 */
export const COHERENT_OPTICAL_DEPTH = `
  vec2 opticalDensity,opticalRatio;
  vec3 opticalTau;
  float opticalStep;
  float meanExponential(float x){
    if(abs(x)<.01)return 1.-x*.5+x*x*(1./6.-x/24.+x*x/120.);
    return (1.-exp(-x))/x;
  }
  void prepareOpticalDepth(vec3 ray,int steps){
    vec2 heights=vec2(${AtmosphereProfile.RAYLEIGH_SCALE_HEIGHT_M}.0,${AtmosphereProfile.AEROSOL_SCALE_HEIGHT_M}.0);
    vec2 rise=ray.y/(float(steps)*heights);
    opticalRatio=exp(-rise);
    opticalDensity=exp(-uEye.y/heights)*vec2(meanExponential(rise.x),meanExponential(rise.y));
    opticalStep=length(ray)/float(steps);
    opticalTau=vec3(0.);
  }
  void advanceOpticalDepth(){
    opticalTau+=opticalStep*(uAir*opticalDensity.x+uHaze*opticalDensity.y);
    opticalDensity*=opticalRatio;
  }
  vec3 opticalLossAt(vec3 tau){
    if(max(max(tau.x,tau.y),tau.z)<.1){
      return tau*(1.-tau*.5+tau*tau*(1./6.-tau/24.+tau*tau*(1./120.-tau/720.)));
    }
    return 1.-exp(-tau);
  }
  vec3 opticalLoss(){return opticalLossAt(opticalTau);}
  vec3 directOpticalLoss(vec3 ray){
    vec2 heights=vec2(${AtmosphereProfile.RAYLEIGH_SCALE_HEIGHT_M}.0,${AtmosphereProfile.AEROSOL_SCALE_HEIGHT_M}.0);
    vec2 x=ray.y/heights;
    vec2 density=exp(-min(uEye.y,uEye.y+ray.y)/heights)*vec2(meanExponential(abs(x.x)),meanExponential(abs(x.y)));
    return opticalLossAt(length(ray)*(uAir*density.x+uHaze*density.y));
  }

`
