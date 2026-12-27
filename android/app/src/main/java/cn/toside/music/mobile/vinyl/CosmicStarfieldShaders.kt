package cn.toside.music.mobile.vinyl

/**
 * Android OpenGL ES 3.0「深空摄影写实派」着色器集（GLSL ES 3.00）。
 * 与桌面端 WebGL2 共享光学与天文模型，同时面向移动 GPU（Adreno/Mali）做带宽与精度优化。
 */
internal object CosmicStarfieldShaders {
    const val FULLSCREEN_VERT = """#version 300 es
precision highp float;
out vec2 vUv;
void main() {
    vec2 pos = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
    vUv = pos * 0.5 + 0.5;
    gl_Position = vec4(pos, 0.0, 1.0);
}
"""

    const val NEBULA_FRAG = """#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uNoiseTex;
uniform vec2 uResolution;
uniform float uTime;
uniform float uYaw;
uniform float uPitch;
uniform vec3 uAccentRgb;
uniform float uColorTension;
uniform float uNebulaBreath;
uniform float uStarRiver;

float sampleFbm(vec2 p) {
    float sum = 0.0;
    float amp = 0.54;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
        vec2 n = texture(uNoiseTex, p).rg;
        sum += (n.r * 0.68 + n.g * 0.32) * amp;
        p = rot * p * 2.04 + vec2(0.17, -0.13);
        amp *= 0.5;
    }
    return sum;
}

void main() {
    vec2 ndc = vUv * 2.0 - 1.0;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    float fitX = max(aspect, 0.74);
    float focal = 1.52;
    vec3 dir = normalize(vec3(ndc.x * fitX / focal, ndc.y / focal, 1.0));

    // 与恒星严格互逆的 360° 原点全景相机旋转 R^T
    float cp = cos(uPitch);
    float sp = sin(uPitch);
    vec3 d1 = vec3(dir.x, dir.y * cp + dir.z * sp, -dir.y * sp + dir.z * cp);
    float cy = cos(uYaw);
    float sy = sin(uYaw);
    vec3 worldRay = vec3(d1.x * cy - d1.z * sy, d1.y, d1.x * sy + d1.z * cy);

    float radial = length(ndc * vec2(0.88, 1.0));
    vec3 deepSky = mix(vec3(0.0014, 0.0028, 0.0072), vec3(0.0003, 0.0007, 0.0020), smoothstep(0.0, 1.35, radial));

    if (uStarRiver < 0.5) {
        vec3 subtleGlow = uAccentRgb * (0.014 + uNebulaBreath * 0.010) * exp(-radial * radial * 1.7);
        fragColor = vec4(deepSky + subtleGlow, 1.0);
        return;
    }

    float tiltX = 0.24;
    float tiltZ = -0.52;
    float cxT = cos(tiltX); float sxT = sin(tiltX);
    float czT = cos(tiltZ); float szT = sin(tiltZ);
    vec3 rT1 = vec3(worldRay.x, worldRay.y * cxT + worldRay.z * sxT, -worldRay.y * sxT + worldRay.z * cxT);
    vec3 galRay = normalize(vec3(rT1.x * czT + rT1.y * szT, -rT1.x * szT + rT1.y * czT, rT1.z));

    float bandLat = asin(clamp(galRay.y, -1.0, 1.0));
    vec2 flow = vec2(uTime * 0.0024, -uTime * 0.0012);
    vec2 uvA = galRay.xz * 0.72 + vec2(galRay.y * 0.35, -galRay.y * 0.28) + flow;
    vec2 uvB = vec2(galRay.x - galRay.z, galRay.y * 1.35) * 0.58 - flow * 0.7;
    float warp1 = sampleFbm(uvA * 0.65 + vec2(0.31, 0.74));
    float cloudDensity = mix(
        sampleFbm(uvA * 1.05 + vec2(warp1 - 0.5, -warp1 + 0.5) * 0.20),
        sampleFbm(uvB * 1.15 + vec2(-warp1 + 0.5, warp1 - 0.5) * 0.18),
        0.45
    );
    float fineMist = sampleFbm(uvA * 2.1 + uvB * 0.9 + vec2(0.18, -0.29));

    float bandEnvelope = exp(-bandLat * bandLat * 12.5);
    float outerHalo = exp(-bandLat * bandLat * 4.2);
    float coreDir = max(0.0, galRay.z * 0.94 - galRay.x * 0.34);
    float coreFocus = pow(coreDir, 3.2) * exp(-bandLat * bandLat * 16.0);
    float antiCore = pow(max(0.0, -galRay.z), 1.6) * exp(-bandLat * bandLat * 10.0);

    float riftNoise = sampleFbm(uvA * 1.35 + vec2(warp1 * 0.18, bandLat * 1.2));
    float riftMask = exp(-pow((bandLat + (warp1 - 0.5) * 0.13) * 8.4, 2.0));
    float opticalDepth = clamp((riftNoise - 0.34) * 4.4, 0.0, 2.2) * riftMask;
    float dustTransmission = exp(-opticalDepth * 1.95);

    float accentMix = clamp(0.15 + (uColorTension - 0.5) * 0.11, 0.10, 0.26);
    vec3 outerBlue = mix(vec3(0.007, 0.019, 0.056), uAccentRgb * 0.085, accentMix);
    vec3 armCyan = mix(vec3(0.018, 0.050, 0.112), uAccentRgb * 0.135, accentMix * 1.1);
    vec3 coreWarm = mix(vec3(0.115, 0.084, 0.058), uAccentRgb * 0.11 + vec3(0.065, 0.048, 0.032), accentMix * 0.5);
    vec3 h2Tint = mix(vec3(0.072, 0.024, 0.068), uAccentRgb * 0.10, 0.40);

    float mistShape = smoothstep(0.34, 0.90, cloudDensity * 0.72 + fineMist * 0.28);
    float breath = 1.0 + uNebulaBreath * 0.18;
    vec3 nebulaEmit = vec3(0.0);
    nebulaEmit += outerBlue * outerHalo * smoothstep(0.36, 0.92, cloudDensity) * 0.28;
    nebulaEmit += armCyan * bandEnvelope * mistShape * (0.44 + antiCore * 0.16);
    nebulaEmit += h2Tint * bandEnvelope * smoothstep(0.56, 0.92, fineMist * cloudDensity * 1.85) * 0.22;
    nebulaEmit += coreWarm * coreFocus * (0.42 + 0.58 * cloudDensity) * 0.58;
    nebulaEmit *= breath;

    vec3 dustEdgeGlow = vec3(0.036, 0.022, 0.014) * smoothstep(0.35, 1.1, opticalDepth) * (1.0 - dustTransmission) * bandEnvelope * 0.16;
    vec3 finalCol = deepSky + nebulaEmit * dustTransmission + dustEdgeGlow;
    fragColor = vec4(max(finalCol, vec3(0.0)), 1.0);
}
"""

    const val CLOUD_VERT = """#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec3 aCenter;
layout(location = 2) in vec3 aColor;
layout(location = 3) in float aRadius;
layout(location = 4) in float aDensity;
layout(location = 5) in float aSeed;
layout(location = 6) in float aIsDark;

uniform vec2 uResolution;
uniform float uTime;
uniform float uYaw;
uniform float uPitch;
uniform float uScale;
uniform float uDepth;
uniform float uTwist;
uniform float uScatter;
uniform vec3 uAccentRgb;
uniform float uColorTension;
uniform float uNebulaBreath;

out vec2 vLocal;
out vec3 vColor;
out float vDensity;
out float vSeed;
out float vIsDark;

void main() {
    float spin = uTime * 0.011;
    float cs = cos(spin);
    float sn = sin(spin);
    vec3 p = vec3(aCenter.x * cs - aCenter.z * sn, aCenter.y, aCenter.x * sn + aCenter.z * cs);
    float twistAng = uTwist * 0.28 * length(p.xz);
    float ct = cos(twistAng);
    float st = sin(twistAng);
    p = vec3(p.x * ct - p.y * st, p.x * st + p.y * ct, p.z);
    p *= (1.0 + uScatter * 0.45 + uNebulaBreath * 0.025);

    float cy = cos(uYaw);
    float sy = sin(uYaw);
    float cp = cos(uPitch);
    float sp = sin(uPitch);
    vec3 r1 = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy);
    vec3 cam = vec3(r1.x, r1.y * cp - r1.z * sp, r1.y * sp + r1.z * cp);

    float focal = 1.52 - uDepth * 0.22;
    float zDist = cam.z;
    if (zDist < 0.35) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    float aspect = uResolution.x / max(1.0, uResolution.y);
    float persp = (focal / zDist) * uScale;
    float fitX = max(aspect, 0.74);
    float shortFit = min(1.0, aspect);
    vec2 centerNdc = vec2(cam.x * persp / fitX, cam.y * persp);
    float radNdc = aRadius * persp * 0.52 * shortFit;
    vec2 offset = vec2(aQuadPos.x * radNdc / aspect, aQuadPos.y * radNdc);

    gl_Position = vec4(centerNdc + offset, 0.0, 1.0);
    vLocal = aQuadPos;
    float accentMix = clamp(0.16 + (uColorTension - 0.5) * 0.14, 0.10, 0.30);
    vColor = aIsDark > 0.5 ? aColor : mix(aColor, uAccentRgb * 0.58, accentMix) * (1.0 + uNebulaBreath * 0.16);
    vDensity = aDensity * smoothstep(0.35, 1.1, zDist) * (1.0 - smoothstep(2.2, 7.8, length(p)));
    vSeed = aSeed;
    vIsDark = aIsDark;
}
"""

    const val CLOUD_FRAG = """#version 300 es
precision mediump float;

in vec2 vLocal;
in vec3 vColor;
in float vDensity;
in float vSeed;
in float vIsDark;

uniform sampler2D uNoiseTex;
uniform float uTime;

out vec4 fragColor;

void main() {
    float d2 = dot(vLocal, vLocal);
    if (d2 > 1.0) discard;
    float rot = vSeed * 6.283185 + uTime * 0.008;
    float cr = cos(rot);
    float sr = sin(rot);
    vec2 ruv = mat2(cr, -sr, sr, cr) * (vLocal * 0.42) + vec2(vSeed * 3.17, vSeed * 1.93);
    vec2 n1 = texture(uNoiseTex, ruv).rg;
    float organic = smoothstep(0.22, 0.88, n1.r * 0.65 + n1.g * 0.35);
    float alpha = pow(1.0 - d2, 2.35) * organic * vDensity;
    if (alpha < 0.002) discard;

    if (vIsDark > 0.5) {
        fragColor = vec4(vec3(0.001, 0.002, 0.006), clamp(alpha * 0.52, 0.0, 0.52));
    } else {
        fragColor = vec4(vColor * alpha * 0.13, alpha * 0.11);
    }
}
"""

    const val STARS_VERT = """#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aColor;
layout(location = 2) in float aMag;
layout(location = 3) in float aPhase;
layout(location = 4) in float aOrbit;
layout(location = 5) in float aGroup;

uniform vec2 uResolution;
uniform float uDensity;
uniform float uMaxPointSize;
uniform float uTime;
uniform float uYaw;
uniform float uPitch;
uniform float uScale;
uniform float uDepth;
uniform float uParticleSize;
uniform float uTwist;
uniform float uScatter;
uniform float uIntensity;
uniform float uColorTension;
uniform vec3 uAccentRgb;
uniform float uClusterGlow;
uniform float uSparkleExcite;
uniform float uKickPulse;
uniform float uStarPulse;
uniform vec4 uWaves[3];

out vec3 vColor;
out float vBrightness;

void main() {
    float spinRate = aGroup < 0.5 ? 0.0035 : (0.011 * (0.7 + aOrbit * 0.45));
    float ang = uTime * spinRate;
    float ca = cos(ang);
    float sa = sin(ang);
    vec3 p = vec3(aPos.x * ca - aPos.z * sa, aPos.y, aPos.x * sa + aPos.z * ca);

    float microWave = uTime * (0.28 + aOrbit * 0.25) + aPhase;
    float amp = aGroup < 0.5 ? 0.006 : 0.016;
    p += vec3(sin(microWave), cos(microWave * 0.83), sin(microWave * 0.67)) * amp;

    if (abs(uTwist) > 0.001 && aGroup > 0.5) {
        float tAng = uTwist * 0.36 * (0.4 + length(p.xz) * 0.42);
        float ct = cos(tAng);
        float st = sin(tAng);
        p = vec3(p.x * ct - p.y * st, p.x * st + p.y * ct, p.z);
    }
    if (uScatter > 0.001) {
        p *= 1.0 + uScatter * (aGroup < 0.5 ? 0.25 : 0.62);
    }

    float cy = cos(uYaw);
    float sy = sin(uYaw);
    float cp = cos(uPitch);
    float sp = sin(uPitch);
    vec3 r1 = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy);
    vec3 cam = vec3(r1.x, r1.y * cp - r1.z * sp, r1.y * sp + r1.z * cp);

    float focal = 1.52 - uDepth * 0.22;
    float zDist = cam.z;
    if (zDist < 0.22) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = 0.0;
        return;
    }

    float aspect = uResolution.x / max(1.0, uResolution.y);
    float persp = (focal / zDist) * uScale;
    float fitX = max(aspect, 0.74);
    vec2 ndc = vec2(cam.x * persp / fitX, cam.y * persp);

    float waveGlow = 0.0;
    if (uStarPulse > 0.5) {
        for (int i = 0; i < 3; i++) {
            vec4 w = uWaves[i];
            if (w.w > 0.004) {
                vec2 delta = ndc - w.xy;
                float dist = length(delta);
                float ring = exp(-pow((dist - w.z) / 0.17, 2.0));
                ndc += (delta / max(0.05, dist)) * (ring * w.w * 0.011 * uIntensity);
                waveGlow += ring * w.w * 0.42;
            }
        }
    }

    if (abs(ndc.x) > 1.08 || abs(ndc.y) > 1.08) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = 0.0;
        return;
    }

    float twinkleSpeed = 0.75 + fract(aPhase * 1.618) * 1.45;
    float twinkleAmt = aMag > 0.8 ? 0.095 : 0.045;
    float twinkle = 1.0 + sin(uTime * twinkleSpeed + aPhase) * twinkleAmt;

    float audioBoost = 1.0;
    if (uStarPulse > 0.5) {
        float clusterBoost = (aGroup > 1.5 ? 0.22 : (aGroup > 0.5 ? 0.09 : 0.03)) * uClusterGlow;
        float sparkleGate = smoothstep(0.65, 1.0, sin(aPhase * 5.7 + uTime * 2.1) * 0.5 + 0.5);
        audioBoost = 1.0 + (clusterBoost + sparkleGate * uSparkleExcite * 0.24 + waveGlow + uKickPulse * 0.07) * uIntensity;
    }

    float depthAtten = clamp(2.4 / max(0.7, zDist), 0.52, 1.55);
    float baseDp = (0.68 + pow(aMag, 1.66) * 2.52) * uParticleSize * (0.68 + depthAtten * 0.32);
    float pointPx = clamp(baseDp * uDensity, 1.05, min(uMaxPointSize, 14.0 * uDensity));

    float accentMix = clamp((uColorTension - 0.8) * 0.14, 0.0, 0.20);
    vec3 vivid = mix(vec3(dot(aColor, vec3(0.299, 0.587, 0.114))), aColor, 1.32);
    vColor = clamp(mix(vivid, mix(vivid, uAccentRgb * 1.25, 0.48), accentMix), 0.0, 1.25);
    float sphereVis = smoothstep(0.22, 0.72, zDist) * (1.0 - smoothstep(1.8, 8.6, length(p)));
    vBrightness = aMag * twinkle * audioBoost * (0.45 + 0.72 * sphereVis);

    gl_Position = vec4(ndc, 0.0, 1.0);
    gl_PointSize = pointPx;
}
"""

    const val STARS_FRAG = """#version 300 es
precision mediump float;

in vec3 vColor;
in float vBrightness;

uniform float uParticleGlow;

out vec4 fragColor;

void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(p, p);
    if (r2 > 1.0) discard;

    float core = exp(-r2 * 16.0);
    float halo = exp(-r2 * 3.8) * (uParticleGlow > 0.5 ? 0.36 : 0.14);
    float energy = (core * 1.48 + halo) * vBrightness;
    vec3 coreCol = mix(vColor, vec3(1.0, 0.99, 0.97), clamp(core * vBrightness * 0.55, 0.0, 0.84));
    float alpha = clamp(energy * smoothstep(1.0, 0.30, r2), 0.0, 1.0);
    fragColor = vec4(coreCol * energy * 1.38, alpha);
}
"""

    const val HERO_STARS_VERT = """#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec3 aCenter;
layout(location = 2) in vec3 aColor;
layout(location = 3) in float aSize;
layout(location = 4) in float aPhase;

uniform vec2 uResolution;
uniform float uTime;
uniform float uYaw;
uniform float uPitch;
uniform float uScale;
uniform float uDepth;
uniform float uParticleSize;
uniform float uKickPulse;
uniform float uIntensity;
uniform float uStarPulse;

out vec2 vLocal;
out vec3 vColor;
out float vIntensity;

void main() {
    float spin = uTime * 0.008;
    float cs = cos(spin);
    float sn = sin(spin);
    vec3 p = vec3(aCenter.x * cs - aCenter.z * sn, aCenter.y, aCenter.x * sn + aCenter.z * cs);

    float cy = cos(uYaw);
    float sy = sin(uYaw);
    float cp = cos(uPitch);
    float sp = sin(uPitch);
    vec3 r1 = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy);
    vec3 cam = vec3(r1.x, r1.y * cp - r1.z * sp, r1.y * sp + r1.z * cp);

    float focal = 1.52 - uDepth * 0.22;
    float zDist = cam.z;
    if (zDist < 0.35) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    float aspect = uResolution.x / max(1.0, uResolution.y);
    float persp = (focal / zDist) * uScale;
    float fitX = max(aspect, 0.74);
    vec2 centerNdc = vec2(cam.x * persp / fitX, cam.y * persp);

    float twinkle = 1.0 + sin(uTime * 1.35 + aPhase) * 0.11 + sin(uTime * 3.1 + aPhase * 2.3) * 0.04;
    float kickBoost = uStarPulse > 0.5 ? (1.0 + uKickPulse * 0.32 * uIntensity) : 1.0;

    float quadHalf = (0.056 + aSize * 0.062) * clamp(uParticleSize, 0.5, 1.65) * kickBoost * clamp(2.6 / max(1.0, zDist), 0.72, 1.32);
    float radY = quadHalf * min(1.0, aspect * 1.35);
    vec2 offset = vec2(aQuadPos.x * radY / aspect, aQuadPos.y * radY);
    gl_Position = vec4(centerNdc + offset, 0.0, 1.0);
    vLocal = aQuadPos;
    vColor = aColor;
    vIntensity = (1.10 + aSize * 0.82) * twinkle * kickBoost * smoothstep(0.35, 1.0, zDist) * (1.0 - smoothstep(1.8, 7.2, length(p)));
}
"""

    const val HERO_STARS_FRAG = """#version 300 es
precision mediump float;

in vec2 vLocal;
in vec3 vColor;
in float vIntensity;

uniform float uParticleGlow;

out vec4 fragColor;

void main() {
    float d = length(vLocal);
    if (d > 1.0) discard;

    float a = 0.488692;
    float ca = cos(a);
    float sa = sin(a);
    vec2 sp = mat2(ca, -sa, sa, ca) * vLocal;

    float core = exp(-d * d * 260.0) * 3.4;
    float innerGlow = exp(-d * 10.0) * (uParticleGlow > 0.5 ? 0.48 : 0.22);
    float outerHalo = exp(-d * 4.0) * (uParticleGlow > 0.5 ? 0.13 : 0.04);

    float spikeH = exp(-abs(sp.y) * 82.0) * exp(-abs(sp.x) * 2.9);
    float spikeV = exp(-abs(sp.x) * 82.0) * exp(-abs(sp.y) * 2.9);
    vec2 sp2 = mat2(0.7071, -0.7071, 0.7071, 0.7071) * sp;
    float diagSpike = (exp(-abs(sp2.y) * 110.0) * exp(-abs(sp2.x) * 6.2) + exp(-abs(sp2.x) * 110.0) * exp(-abs(sp2.y) * 6.2)) * 0.24;

    float spikes = (spikeH + spikeV + diagSpike) * (uParticleGlow > 0.5 ? 0.88 : 0.42);
    float total = (core + innerGlow + outerHalo + spikes) * vIntensity * smoothstep(1.0, 0.62, d);
    vec3 vivid = mix(vec3(dot(vColor, vec3(0.299, 0.587, 0.114))), vColor, 1.46);
    vec3 col = mix(vivid, vec3(1.0, 0.995, 0.985), clamp(core * 0.55 + spikes * 0.32, 0.0, 0.92));
    fragColor = vec4(col * total, clamp(total, 0.0, 1.0));
}
"""

    const val BOKEH_VERT = """#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec3 aCenter;
layout(location = 2) in vec3 aColor;
layout(location = 3) in float aRadius;
layout(location = 4) in float aPhase;

uniform vec2 uResolution;
uniform float uTime;
uniform float uYaw;
uniform float uPitch;
uniform float uScale;
uniform float uDepth;
uniform float uParticleSize;
uniform float uSparkleExcite;
uniform float uIntensity;
uniform float uStarPulse;
uniform vec3 uAccentRgb;

out vec2 vLocal;
out vec3 vColor;
out float vAlpha;

void main() {
    vec3 p = aCenter + vec3(
        sin(uTime * 0.17 + aPhase) * 0.14,
        cos(uTime * 0.14 + aPhase * 1.3) * 0.11,
        sin(uTime * 0.11 + aPhase * 0.7) * 0.16
    );
    float cy = cos(uYaw);
    float sy = sin(uYaw);
    float cp = cos(uPitch);
    float sp = sin(uPitch);
    vec3 r1 = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy);
    vec3 cam = vec3(r1.x, r1.y * cp - r1.z * sp, r1.y * sp + r1.z * cp);

    float focal = 1.52 - uDepth * 0.22;
    float zDist = cam.z;
    if (zDist < 0.28) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
    }

    float aspect = uResolution.x / max(1.0, uResolution.y);
    float persp = (focal / zDist) * uScale;
    float fitX = max(aspect, 0.74);
    float shortFit = min(1.0, aspect);
    vec2 centerNdc = vec2(cam.x * persp / fitX, cam.y * persp);
    float radNdc = (0.008 + aRadius * 0.014) * clamp(persp, 0.45, 2.2) * clamp(uParticleSize, 0.5, 1.5) * shortFit;
    vec2 offset = vec2(aQuadPos.x * radNdc / aspect, aQuadPos.y * radNdc);
    float sparkle = uStarPulse > 0.5 ? (1.0 + uSparkleExcite * uIntensity * 0.75 * (0.5 + 0.5 * sin(uTime * 2.8 + aPhase))) : 1.0;

    gl_Position = vec4(centerNdc + offset, 0.0, 1.0);
    vLocal = aQuadPos;
    vColor = mix(aColor, uAccentRgb * 1.2, 0.28);
    vAlpha = (0.045 + 0.06 * (1.0 - smoothstep(0.65, 2.8, zDist))) * sparkle * smoothstep(0.28, 0.72, zDist);
}
"""

    const val BOKEH_FRAG = """#version 300 es
precision mediump float;

in vec2 vLocal;
in vec3 vColor;
in float vAlpha;

out vec4 fragColor;

void main() {
    float d = length(vLocal);
    if (d > 1.0) discard;
    float softCore = exp(-d * d * 7.5);
    float glow = exp(-d * d * 2.4) * 0.45;
    float energy = (softCore + glow) * vAlpha * smoothstep(1.0, 0.35, d);
    fragColor = vec4(vColor * energy * 1.5, energy);
}
"""

    const val METEOR_VERT = """#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aHeadDir;
layout(location = 2) in vec4 aParams;

uniform vec2 uResolution;

out vec2 vUv;
out float vAlpha;
out float vTempMix;

void main() {
    vec2 head = aHeadDir.xy;
    vec2 dir = aHeadDir.zw;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    vec2 dirPx = normalize(vec2(dir.x * aspect, dir.y));
    vec2 perpPx = vec2(-dirPx.y, dirPx.x);

    float along = (aQuadPos.x - 1.0) * 0.5 * aParams.x;
    float halfWidthNdcY = (aParams.y * 2.4) / max(1.0, uResolution.y);
    vec2 offsetPx = dirPx * along + perpPx * (aQuadPos.y * halfWidthNdcY);
    vec2 pos = head + vec2(offsetPx.x / aspect, offsetPx.y);

    gl_Position = vec4(pos, 0.0, 1.0);
    vUv = vec2(aQuadPos.x * 0.5 + 0.5, aQuadPos.y);
    vAlpha = aParams.z;
    vTempMix = aParams.w;
}
"""

    const val METEOR_FRAG = """#version 300 es
precision mediump float;

in vec2 vUv;
in float vAlpha;
in float vTempMix;

out vec4 fragColor;

void main() {
    float tailTaper = pow(clamp(vUv.x, 0.0, 1.0), 1.85);
    float widthProfile = exp(-pow(vUv.y / max(0.08, tailTaper * 0.65), 2.0));
    float headGlow = exp(-(pow((vUv.x - 0.96) * 14.0, 2.0) + pow(vUv.y * 2.6, 2.0))) * 2.4;
    float trail = tailTaper * widthProfile * 1.15;
    float energy = (headGlow + trail) * vAlpha;
    if (energy < 0.003) discard;

    vec3 tailCol = mix(vec3(0.68, 0.92, 1.0), vec3(1.0, 0.84, 0.64), vTempMix);
    vec3 col = mix(tailCol, vec3(1.0, 0.99, 0.97), clamp(headGlow * 0.7 + pow(vUv.x, 5.0), 0.0, 1.0));
    fragColor = vec4(col * energy * 1.35, clamp(energy, 0.0, 1.0));
}
"""

    const val BLOOM_EXTRACT_FRAG = """#version 300 es
precision mediump float;

in vec2 vUv;
uniform sampler2D uSceneTex;
uniform vec2 uInvRes;

out vec4 fragColor;

void main() {
    vec3 c0 = texture(uSceneTex, vUv + uInvRes * vec2(-0.5, -0.5)).rgb;
    vec3 c1 = texture(uSceneTex, vUv + uInvRes * vec2( 0.5, -0.5)).rgb;
    vec3 c2 = texture(uSceneTex, vUv + uInvRes * vec2(-0.5,  0.5)).rgb;
    vec3 c3 = texture(uSceneTex, vUv + uInvRes * vec2( 0.5,  0.5)).rgb;
    vec3 col = (c0 + c1 + c2 + c3) * 0.25;
    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float contrib = smoothstep(0.30, 0.85, lum);
    fragColor = vec4(col * contrib, 1.0);
}
"""

    const val BLOOM_BLUR_FRAG = """#version 300 es
precision mediump float;

in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uTexelStep;

out vec4 fragColor;

void main() {
    vec3 sum = texture(uTex, vUv).rgb * 0.227027;
    sum += texture(uTex, vUv + uTexelStep * 1.384615).rgb * 0.316216;
    sum += texture(uTex, vUv - uTexelStep * 1.384615).rgb * 0.316216;
    sum += texture(uTex, vUv + uTexelStep * 3.230769).rgb * 0.070270;
    sum += texture(uTex, vUv - uTexelStep * 3.230769).rgb * 0.070270;
    fragColor = vec4(sum, 1.0);
}
"""

    const val COMPOSITE_FRAG = """#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uSceneTex;
uniform sampler2D uBloomTex;
uniform float uBloomEnabled;
uniform float uBloomStrength;
uniform float uBackgroundDim;
uniform vec4 uReadRect;
uniform float uReadProtect;

out vec4 fragColor;

vec3 tonemapACES(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

float hashDither(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z) - 0.5;
}

void main() {
    vec3 scene = texture(uSceneTex, vUv).rgb;
    vec3 bloom = (uBloomEnabled > 0.5 && uBloomStrength > 0.001)
        ? texture(uBloomTex, vUv).rgb * uBloomStrength * 0.68
        : vec3(0.0);

    vec2 rd = (vUv - uReadRect.xy) / max(vec2(0.01), uReadRect.zw);
    float readMask = smoothstep(1.22, 0.25, length(rd)) * uReadProtect;

    vec3 hdr = scene * (1.0 - readMask * 0.40) + bloom * (1.0 - readMask * 0.78);
    float exposure = mix(1.08, 0.28, clamp(uBackgroundDim, 0.0, 1.0));
    vec3 mapped = tonemapACES(hdr * exposure);
    vec3 srgb = pow(max(mapped, vec3(0.0)), vec3(1.0 / 2.2));
    srgb += hashDither(gl_FragCoord.xy) / 255.0;
    fragColor = vec4(clamp(srgb, 0.0, 1.0), 1.0);
}
"""
}
