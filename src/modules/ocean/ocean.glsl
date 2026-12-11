// Cesium 1.144 GlobeVS transforms mesh-relative ECEF positions even in projected modes.
// Undo exactly that transform so the mask follows terrain and repeated 2D maps.
uniform vec3 u_center3D;
uniform mat4 u_modifiedModelView;
uniform vec4 u_tileRectangle;

vec2 oceanData(vec2 uv) {
    vec2 local = vec2(fract(uv.x - patchOrigin.x)*16.0,(uv.y-patchOrigin.y)*8.0);
    vec2 base = texture(oceanWorld,uv).rg;
    if(detailWeight==0.0) return base;
    float edge = min(min(local.x,local.y),min(1.0-local.x,1.0-local.y));
    return mix(base,texture(oceanDetail,clamp(local,0.0,1.0)).rg,
               detailWeight*smoothstep(0.001,0.06,edge));
}

vec2 oceanRipple(vec2 uv,vec2 drift,float scale) {
    // Adjacent fixed geographic scales cross-fade during zoom.
    float level = floor(scale);
    vec2 p = uv*exp2(level);
    vec2 a = texture(oceanNormals,fract(p-drift)).rg;
    vec2 b = texture(oceanNormals,fract(2.0*p-drift)).rg;
    return mix(a,b,smoothstep(0.0,1.0,fract(scale)))*2.0-1.0;
}

// Continue the mesh spectrum in metres. Suppress each frequency before it
// becomes smaller than a screen pixel at grazing angles.
vec3 distantSea(vec2 xy,vec3 baseColor,vec3 light){
    vec2 q=xy+swellOrigin;
    vec3 viewRay=swellCamera-vec3(xy,0.0);
    vec3 viewDir=normalize(viewRay);
    vec2 dx=dFdx(xy),dy=dFdy(xy);
    float footprint=max(0.001,max(length(dx),length(dy)));
    float across=abs(dx.x*dy.y-dx.y*dy.x)/footprint;
    float grazing=clamp(viewDir.z,0.0,1.0);
    float mist=1.0-smoothstep(0.005,0.105,grazing);
    // Blend fixed world-space bands. Their wavelengths stay anchored while
    // the footprint grows rapidly toward the horizon.
    vec2 windDir=vec2(sin(swellLook.x),cos(swellLook.x));
    float band=log2(max(1.0,across*3.0));
    float repeatM=82.0*exp2(floor(band));
    vec2 advected=q-windDir*oceanTime*1.4;
    vec2 fine=texture(oceanNormals,fract(advected/repeatM)).rg;
    vec2 coarse=texture(oceanNormals,fract(advected/(2.0*repeatM))).rg;
    vec2 micro=mix(fine,coarse,smoothstep(0.0,1.0,fract(band)))*2.0-1.0;
    vec2 secondary=(q.yx-windDir.yx*oceanTime*2.1)/(repeatM*3.7);
    vec2 crossSea=mix(texture(oceanNormals,fract(secondary)).rg,
                      texture(oceanNormals,fract(secondary*0.5)).rg,
                      smoothstep(0.0,1.0,fract(band)))*2.0-1.0;
    micro+=0.65*crossSea.yx;
    vec2 gradient=vec2(0.0);
    float crest=0.0,energy=0.0,total=0.0;
    for(int i=0;i<6;i++){
        float j=float(i);
        if(j>=swellShape.w)break;
        OceanBand bandData=oceanBand(q,oceanTime,swellLook.x,swellShape.y,j,swellVariation);
        float visible=1.0-smoothstep(0.65,2.7,fwidth(bandData.phase));
        float a=bandData.weight*visible;
        float s=sin(bandData.phase);
        gradient+=a*(bandData.waveVector*bandData.envelope*cos(bandData.phase)+bandData.envelopeGradient*s);
        crest+=a*bandData.envelope*s;
        energy+=a;
        total+=bandData.weight;
    }
    // Retain broad, irregular swells after the short waves disappear.
    vec2 dir=windDir;
    vec2 along=vec2(dot(q,dir),dot(q,vec2(-dir.y,dir.x)));
    float longPhase=czm_twoPi*(along.x+0.32*along.y)/(3.7*swellShape.y)-oceanTime*0.58;
    float longWeight=(1.0-smoothstep(0.7,2.8,fwidth(longPhase)))*smoothstep(0.04,0.55,footprint/swellShape.y);
    float chop=sin(longPhase+0.65*sin(longPhase*0.47+along.y/swellShape.y));
    float height=swellShape.x;
    vec3 n=normalize(vec3(-gradient*height/total+micro*strength*1.25+
        dir*chop*longWeight*min(0.09,height*0.04),1.0));
    float facing=clamp(dot(n,viewDir),0.0,1.0);
    float sky=clamp(reflect(-viewDir,n).z*2.4,0.0,1.0);
    vec3 reflection=mix(vec3(0.79,0.88,0.94),vec3(0.20,0.54,0.83),sky);
    float peak=crest/max(energy,0.01);
    vec3 water=baseColor*(0.55+0.52*max(dot(n,light),0.0)+0.3*peak);
    water+=vec3(0.01,0.19,0.16)*max(peak,0.0);
    water=mix(water,reflection,pow(1.0-facing,4.0)*fresnelGain*0.72);
    water+=vec3(1.0,0.94,0.8)*pow(max(dot(n,normalize(viewDir+light)),0.0),gloss)*highlightGain;
    float foam=smoothstep(swellLook.y-0.1,swellLook.y+0.15,peak+micro.x*0.85+crossSea.y);
    foam*=swellLook.z*smoothstep(0.0,0.5,energy/total)*clamp(height,0.0,1.0);
    water=mix(water,vec3(0.87,0.97,1.0),foam);
    float haze=max(mist*0.93,smoothstep(0.0,1.0,log2(1.0+footprint/swellShape.y)/2.4));
    return mix(water,vec3(0.55,0.73,0.84),haze);
}

// Project onto three fixed world planes. The CPU supplies the camera phase
// separately for each period, so even centimetre ripples survive a close zoom.
vec2 seaSlope(vec3 p,vec3 weights,mat3 basis,float footprint) {
    float visible=1.0-smoothstep(0.001,0.012,footprint);
    if(visible<=0.0) return vec2(0.0);
    vec2 a=texture(oceanNormals,fract(p.yz)).rg*2.0-1.0;
    vec2 b=texture(oceanNormals,fract(p.zx)).rg*2.0-1.0;
    vec2 c=texture(oceanNormals,fract(p.xy)).rg*2.0-1.0;
    vec3 tilt=weights.x*vec3(0.0,a)+weights.y*vec3(b.y,0.0,b.x)+weights.z*vec3(c,0.0);
    return (transpose(basis)*tilt).xy*visible;
}

vec2 closeSea(vec3 offset,mat3 basis,vec2 drift,float pixel) {
    vec3 weights=pow(abs(basis[2]),vec3(4.0));
    weights/=max(length(weights),0.001);
    vec3 travel=basis*vec3(drift,0.0);
    vec2 large=seaSlope(nearLarge+(offset-2.2*travel)/nearPeriod.x,weights,basis,pixel/nearPeriod.x);
    vec2 swell=seaSlope(nearMedium+(offset-0.95*travel)/nearPeriod.y,weights,basis,pixel/nearPeriod.y);
    vec3 bend=basis*vec3(swell.yx*nearStyle.y,0.0);
    vec2 small=seaSlope(nearSmall+(offset-0.39*travel)/nearPeriod.z+0.018*bend,weights,basis,pixel/nearPeriod.z);
    vec2 tilt=0.45*large+1.1*swell+1.25*small;
    if(oceanQuality>0.5 && nearStyle.z>0.0 && motionDetail>0.0) {
        vec2 fine=seaSlope(nearFine+(offset-0.14*travel)/nearPeriod.w+0.05*bend,weights,basis,pixel/nearPeriod.w);
        tilt+=motionDetail*nearStyle.z*fine;
        if(oceanQuality>1.5)
            tilt+=motionDetail*0.45*nearStyle.z*seaSlope(4.0*(nearFine+(offset-0.06*travel)/nearPeriod.w),weights,basis,4.0*pixel/nearPeriod.w);
    }
    return tilt*nearStyle.x;
}

vec2 overviewRipple(vec2 uv,vec2 flow) {
    float phase = fract(oceanTime/18.0);
    vec2 drift = flow*(useWind>0.5 ? phase*0.99 : oceanTime*0.055);
    vec2 coord = uv*vec2(2.0,1.0);
    vec2 ripple = oceanRipple(coord,drift,waveScale);
    if(oceanQuality>0.5 && motionDetail>0.0) ripple += motionDetail*0.55*oceanRipple(coord.yx,drift.yx*0.67+vec2(0.31),waveScale+density).yx;
    if(oceanQuality>1.5 && motionDetail>0.0) ripple += motionDetail*0.26*oceanRipple(coord,drift*1.4,waveScale+2.7);
    if(useWind>0.5){
        vec2 alt = flow*fract(phase+0.5)*0.99;
        vec2 other = oceanRipple(coord,alt,waveScale);
        if(oceanQuality>0.5 && motionDetail>0.0) other += motionDetail*0.55*oceanRipple(coord.yx,alt.yx*0.67+vec2(0.31),waveScale+density).yx;
        if(oceanQuality>1.5 && motionDetail>0.0) other += motionDetail*0.26*oceanRipple(coord,alt*1.4,waveScale+2.7);
        ripple = mix(other,ripple,1.0-abs(2.0*phase-1.0));
    }
    return ripple;
}

czm_material czm_getMaterial(czm_materialInput inputData) {
    czm_material m = czm_getDefaultMaterial(inputData);
    if(textureSize(oceanWorld,0).x<2){m.alpha=0.0;return m;}
    vec3 local = transpose(mat3(u_modifiedModelView)) *
        (-inputData.positionToEyeEC-u_modifiedModelView[3].xyz);
    vec3 up = normalize((local+u_center3D)*vec3(1.0,1.0,1.0067395));
    float lon = atan(up.y,up.x);
    float lat = asin(clamp(up.z,-1.0,1.0));
    vec2 uv = vec2(lon/czm_twoPi,lat/czm_pi)+0.5;
    vec2 data = oceanData(uv);
    // The signed distance is positive on water. Interpolate the two bytes
    // before decoding, keeping sub-texel coverage across the zero contour.
    vec2 delta=uv-coastBounds.xy;
    delta.x=fract(delta.x);
    vec2 patchUV=delta*coastBounds.zw;
    float border=min(min(patchUV.x,patchUV.y),min(1.0-patchUV.x,1.0-patchUV.y));
    float weight=coastTexel>0.0?smoothstep(0.003,0.075,border):0.0;
    vec2 packedDistance=texture(coastMap,clamp(patchUV,0.001,0.999)).rg;
    float metres=(dot(packedDistance,vec2(65280.0,255.0))-32768.0)*coastTexel/16.0;
    // Derive screen footprint from continuous ECEF rather than the quantized
    // distance gradient, which changes abruptly along diagonal shorelines.
    float pixel=max(0.6*coastTexel,max(length(dFdx(local)),length(dFdy(local))));
    float edge=max(0.01,pixel*shoreSmooth);
    float water=smoothstep(-0.35*edge,edge,metres);
    float beach=weight*(1.0-smoothstep(0.0,max(shoreWidth,6.0*edge),metres));
    float coverage=mix(smoothstep(0.08,0.92,data.r),water,weight);
    m.alpha=coverage*oceanOpacity*mix(1.0,1.0-shoreFade,beach);
    if(m.alpha<0.001){m.alpha=0.0;return m;}
    float depth = data.g*data.g*11000.0;
    vec2 w = texture(oceanWind,vec2(uv.x+0.5/1440.0,(uv.y*720.0+0.5)/721.0)).rg*255.0-128.0;
    vec2 flow = mix(vec2(sin(bearing),cos(bearing)),w*windGain/20.0,useWind);
    vec2 ripple=vec2(0.0);
    if(nearMix<1.0) ripple=overviewRipple(uv,flow);
    vec3 east = vec3(-sin(lon),cos(lon),0.0);
    mat3 basis = mat3(east,cross(up,east),up);
    vec3 eye = normalize(transpose(basis)*(czm_viewerPositionWC-(local+u_center3D)));
    if(czm_sceneMode != czm_sceneMode3D) eye = normalize(vec3(czm_view[1].z,czm_view[2].z,czm_view[0].z));
    float blur=0.0;
    if(nearMix>0.0){
        mat3 inverseRotation=transpose(mat3(u_modifiedModelView));
        vec3 offset=inverseRotation*(-inputData.positionToEyeEC);
        vec3 closeEye=normalize(transpose(basis)*(-offset));
        if(czm_sceneMode!=czm_sceneMode3D){
            // Projected tile coordinates are relative to the tile centre.
            vec3 center=inverseRotation*u_modifiedModelView[3].xyz;
            vec2 xy=center.yz+mix(u_tileRectangle.xy,u_tileRectangle.zw,inputData.st);
            xy.x*=nearLatitude;
            offset=basis*vec3(xy,0.0);
            closeEye=czm_sceneMode==czm_sceneMode2D ? vec3(0.0,0.0,1.0) : normalize(vec3(-xy,-center.x));
        }
        eye=normalize(mix(eye,closeEye,nearMix));
        float footprint=max(length(dFdx(offset)),length(dFdy(offset)))*nearFilter;
        blur=smoothstep(0.15,3.0,footprint);
        // Limit distortion where adjacent wind cells move at different speeds.
        float cycle=fract(oceanTime/18.0);
        vec2 detail=closeSea(offset,basis,flow*(useWind>0.5?cycle*18.0:oceanTime),footprint);
        if(useWind>0.5){
            vec2 other=closeSea(offset,basis,flow*fract(cycle+0.5)*18.0,footprint);
            detail=mix(other,detail,smoothstep(0.0,1.0,1.0-abs(2.0*cycle-1.0)));
        }
        ripple=mix(ripple,detail,nearMix);
    }
    vec3 n = normalize(vec3(ripple*strength*(1.0-0.65*beach)*mix(1.0,clamp(length(flow),0.45,2.0),useWind),1.0));
    vec3 light = normalize(transpose(basis)*czm_sunDirectionWC);
    light.z = max(0.22,light.z);
    light = normalize(light);
    float shine = pow(max(dot(n,normalize(eye+light)),0.0),gloss);
    float rim = pow(1.0-clamp(dot(eye,n),0.0,1.0),4.0);
    vec3 tint = mix(shallowTint.rgb,deepTint.rgb,sqrt(clamp(depth/depthRange,0.0,1.0)));
    tint=mix(tint,mix(shallowTint.rgb,vec3(0.78,0.93,0.81),0.36),beach);
    tint += vec3(0.05,0.16,0.19)*(dot(n,light)-light.z);
    // Broad skylight keeps small facets readable even outside the sun glint.
    float facet=dot(n.xy,vec2(0.6,0.8));
    tint+=nearMix*(1.0-0.6*beach)*clamp(facet,-0.45,0.45)*vec3(0.19,0.39,0.42);
    tint = mix(tint,vec3(0.54,0.78,0.94),rim*fresnelGain);
    if(nearMix>0.0){
        float skyHeight=abs(reflect(-eye,n).z);
        vec3 sky=mix(vec3(0.69,0.84,0.93),vec3(0.14,0.39,0.64),sqrt(skyHeight));
        float grazing=1.0-smoothstep(0.0,0.32,eye.z);
        float reflection=0.08+0.48*rim+0.32*grazing*blur;
        tint=mix(tint,sky,nearMix*nearStyle.w*reflection*(1.0-0.6*beach));
        shine*=1.0-0.65*nearMix*blur;
    }
    tint += vec3(1.0,0.92,0.76)*shine*highlightGain*(1.0-beach);
    if(foamGain>0.0 && weight>0.0){
        float band=max(foamWidth,1.5*pixel);
        float wash=metres/band+0.22*ripple.y+0.09*sin(oceanTime*1.6+ripple.x*3.0);
        float foam=weight*smoothstep(0.0,0.24,wash)*(1.0-smoothstep(0.24,1.0,wash));
        foam*=foamGain*smoothstep(-0.18,0.48,ripple.x)*min(1.0,foamWidth/max(pixel,0.01));
        tint=mix(tint,vec3(0.9,0.99,1.0),foam);
        m.alpha=max(m.alpha,coverage*oceanOpacity*foam);
    }
    if(waveBackdrop>0.5 && swellLook.w>0.0 && czm_sceneMode!=czm_sceneMode2D){
        vec3 originUp=normalize(swellCenter);
        vec3 originEast=normalize(vec3(-originUp.y,originUp.x,0.0));
        vec3 offset=(u_center3D-swellCenter)+local;
        vec2 xy=vec2(dot(offset,originEast),dot(offset,cross(originUp,originEast)));
        vec3 baseColor=mix(shallowTint.rgb,deepTint.rgb,sqrt(clamp(depth/depthRange,0.0,1.0)));
        tint=mix(tint,distantSea(xy,baseColor,light),swellLook.w*(1.0-beach));
    }else if(waveBackdrop>0.5 && czm_sceneMode==czm_sceneMode3D){
        float grazing=1.0-smoothstep(0.0,0.32,eye.z);
        float lowView=1.0-smoothstep(250.0,1800.0,czm_eyeHeight);
        tint=mix(tint,mix(shallowTint.rgb,vec3(0.55,0.73,0.84),pow(grazing,3.0)),grazing*lowView*0.9);
    }
    m.diffuse = clamp(tint,0.0,1.0);
    return m;
}
