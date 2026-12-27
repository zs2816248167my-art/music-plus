/**
 * MUSIC++ 桌面端原生 WebGL2「深空摄影写实派」着色器集（GLSL ES 3.00）。
 * 涵盖：Half-Res 暗尘银河星云、3D 体积星云云团、海量高斯 PSF 恒星、光学衍射主星、
 * 前景散景尘埃、物理流星、48 帧历史音域地形、Selective Bloom 与 ACES + 歌词阅读保护合成。
 */

export const FULLSCREEN_VERT = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 pos = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`

export const COPY_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
out vec4 fragColor;
void main() {
  fragColor = texture(uTex, vUv);
}
`

export const NEBULA_FRAG = `#version 300 es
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
  float amp = 0.52;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    vec2 n = texture(uNoiseTex, p).rg;
    sum += (n.r * 0.7 + n.g * 0.3) * amp;
    p = rot * p * 2.04 + vec2(0.17, -0.13);
    amp *= 0.5;
  }
  return sum;
}

void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  float aspect = uResolution.x / max(1.0, uResolution.y);
  // 与恒星/云团顶点着色器严格互逆的原点 360° 全景透视射线
  float focal = 1.52;
  vec3 dir = normalize(vec3(ndc.x * aspect / focal, ndc.y / focal, 1.0));

  // 精确逆相机旋转 R^T：先逆 Pitch(-uPitch)，再逆 Yaw(-uYaw)，与 3D 恒星 100% 锁死同步
  float cp = cos(uPitch);
  float sp = sin(uPitch);
  vec3 d1 = vec3(dir.x, dir.y * cp + dir.z * sp, -dir.y * sp + dir.z * cp);
  float cy = cos(uYaw);
  float sy = sin(uYaw);
  vec3 worldRay = vec3(d1.x * cy - d1.z * sy, d1.y, d1.x * sy + d1.z * cy);

  // 极深邃天鹅绒蓝黑宇宙底色
  float radial = length(ndc * vec2(0.85, 1.0));
  vec3 deepSky = mix(vec3(0.0022, 0.0042, 0.0095), vec3(0.0005, 0.0010, 0.0028), smoothstep(0.0, 1.35, radial));

  if (uStarRiver < 0.5) {
    vec3 subtleGlow = uAccentRgb * (0.018 + uNebulaBreath * 0.012) * exp(-radial * radial * 1.6);
    fragColor = vec4(deepSky + subtleGlow, 1.0);
    return;
  }

  // 与星系生成完全一致的倾斜银道面逆变换（先逆 X 倾角，再逆 Z 倾角）
  float tiltX = 0.24;
  float tiltZ = -0.46;
  float cxT = cos(tiltX); float sxT = sin(tiltX);
  float czT = cos(tiltZ); float szT = sin(tiltZ);
  vec3 rT1 = vec3(worldRay.x, worldRay.y * cxT + worldRay.z * sxT, -worldRay.y * sxT + worldRay.z * cxT);
  vec3 galRay = normalize(vec3(rT1.x * czT + rT1.y * szT, -rT1.x * szT + rT1.y * czT, rT1.z));

  // 球面精确银纬（沿 360° 大圆处处等宽无畸变）+ 无接缝三平面球面云雾坐标
  float bandLat = asin(clamp(galRay.y, -1.0, 1.0));
  vec2 flow = vec2(uTime * 0.0024, -uTime * 0.0012);
  vec2 uvA = galRay.xz * 0.72 + vec2(galRay.y * 0.35, -galRay.y * 0.28) + flow;
  vec2 uvB = vec2(galRay.x - galRay.z, galRay.y * 1.35) * 0.58 - flow * 0.7;
  float warp1 = sampleFbm(uvA * 0.65 + vec2(0.31, 0.74));
  float cloudDensity = mix(
    sampleFbm(uvA * 1.05 + vec2(warp1 - 0.5, -warp1 + 0.5) * 0.22),
    sampleFbm(uvB * 1.15 + vec2(-warp1 + 0.5, warp1 - 0.5) * 0.18),
    0.45
  );
  float fineMist = sampleFbm(uvA * 2.1 + uvB * 0.9 + vec2(0.18, -0.29));

  // 360° 完整环绕银河带包络：正面(+Z)偏暖金银核，两侧(±X)与背面(-Z)延展清冽星云光带
  float bandEnvelope = exp(-bandLat * bandLat * 10.5);
  float outerHalo = exp(-bandLat * bandLat * 3.4);
  float coreDir = max(0.0, galRay.z * 0.94 - galRay.x * 0.34);
  float coreFocus = pow(coreDir, 3.2) * exp(-bandLat * bandLat * 14.0);
  float antiCore = pow(max(0.0, -galRay.z), 1.6) * exp(-bandLat * bandLat * 9.0);

  // 暗尘裂隙（360° 沿银道无缝延续）
  float riftNoise = sampleFbm(uvA * 1.35 + vec2(warp1 * 0.18, bandLat * 1.2));
  float riftMask = exp(-pow((bandLat + (warp1 - 0.5) * 0.14) * 7.8, 2.0));
  float opticalDepth = clamp((riftNoise - 0.35) * 4.2, 0.0, 2.1) * riftMask;
  float dustTransmission = exp(-opticalDepth * 1.85);

  float accentMix = clamp(0.15 + (uColorTension - 0.5) * 0.11, 0.10, 0.26);
  vec3 outerBlue = mix(vec3(0.012, 0.028, 0.068), uAccentRgb * 0.11, accentMix);
  vec3 armCyan = mix(vec3(0.032, 0.072, 0.138), uAccentRgb * 0.18, accentMix * 1.1);
  vec3 coreWarm = mix(vec3(0.165, 0.128, 0.095), uAccentRgb * 0.16 + vec3(0.09, 0.07, 0.05), accentMix * 0.5);
  vec3 h2Tint = mix(vec3(0.095, 0.038, 0.092), uAccentRgb * 0.14, 0.42);

  float mistShape = smoothstep(0.30, 0.88, cloudDensity * 0.72 + fineMist * 0.28);
  float breath = 1.0 + uNebulaBreath * 0.18;
  vec3 nebulaEmit = vec3(0.0);
  nebulaEmit += outerBlue * outerHalo * smoothstep(0.32, 0.90, cloudDensity) * 0.38;
  nebulaEmit += armCyan * bandEnvelope * mistShape * (0.58 + antiCore * 0.22);
  nebulaEmit += h2Tint * bandEnvelope * smoothstep(0.54, 0.92, fineMist * cloudDensity * 1.85) * 0.28;
  nebulaEmit += coreWarm * coreFocus * (0.45 + 0.55 * cloudDensity) * 0.82;
  nebulaEmit *= breath;

  vec3 dustEdgeGlow = vec3(0.048, 0.032, 0.022) * smoothstep(0.35, 1.1, opticalDepth) * (1.0 - dustTransmission) * bandEnvelope * 0.22;
  vec3 finalCol = deepSky + nebulaEmit * dustTransmission + dustEdgeGlow;

  fragColor = vec4(max(finalCol, vec3(0.0)), 1.0);
}
`

export const CLOUD_VERT = `#version 300 es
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

  // 原点全景相机透视投影（360° 任意朝向恒定视锥）
  float focal = 1.52 - uDepth * 0.22;
  float zDist = cam.z;
  if (zDist < 0.35) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float aspect = uResolution.x / max(1.0, uResolution.y);
  float persp = (focal / zDist) * uScale;
  vec2 centerNdc = vec2(cam.x * persp / aspect, cam.y * persp);
  float radNdc = aRadius * persp * 0.72;
  vec2 offset = vec2(aQuadPos.x * radNdc / aspect, aQuadPos.y * radNdc);

  gl_Position = vec4(centerNdc + offset, 0.0, 1.0);
  vLocal = aQuadPos;
  float accentMix = clamp(0.16 + (uColorTension - 0.5) * 0.14, 0.10, 0.30);
  vColor = aIsDark > 0.5 ? aColor : mix(aColor, uAccentRgb * 0.65, accentMix) * (1.0 + uNebulaBreath * 0.18);
  vDensity = aDensity * smoothstep(0.35, 1.1, zDist) * (1.0 - smoothstep(2.2, 7.8, length(p)));
  vSeed = aSeed;
  vIsDark = aIsDark;
}
`

export const CLOUD_FRAG = `#version 300 es
precision highp float;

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
  vec2 n2 = texture(uNoiseTex, ruv * 2.15 + vec2(0.23, -0.41)).rg;
  float organic = smoothstep(0.18, 0.86, n1.r * 0.65 + n2.g * 0.35);
  float falloff = pow(1.0 - d2, 2.15);
  float alpha = falloff * organic * vDensity;
  if (alpha < 0.002) discard;

  if (vIsDark > 0.5) {
    // 暗尘团使用标准 alpha 混合压暗后方星云，制造真实银河三维暗缝
    fragColor = vec4(vec3(0.002, 0.003, 0.008), clamp(alpha * 0.58, 0.0, 0.58));
  } else {
    // 发射云采用极柔和微光，线性叠加后细腻通透、绝不浑浊灰白
    fragColor = vec4(vColor * alpha * 0.24, alpha * 0.18);
  }
}
`

export const STARS_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aColor;
layout(location = 2) in float aMag;
layout(location = 3) in float aPhase;
layout(location = 4) in float aOrbit;
layout(location = 5) in float aGroup;

uniform vec2 uResolution;
uniform float uDpr;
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
out float vSizePx;

void main() {
  // 整体缓慢银河旋转 + 有界微小本动（绝对保持银河结构永不散架！）
  float spinRate = aGroup < 0.5 ? 0.0035 : (0.011 * (0.7 + aOrbit * 0.45));
  float ang = uTime * spinRate;
  float ca = cos(ang);
  float sa = sin(ang);
  vec3 p = vec3(aPos.x * ca - aPos.z * sa, aPos.y, aPos.x * sa + aPos.z * ca);

  // 有界局部轨道呼吸微扰
  float microWave = uTime * (0.28 + aOrbit * 0.25) + aPhase;
  float amp = aGroup < 0.5 ? 0.006 : 0.016;
  p += vec3(sin(microWave), cos(microWave * 0.83), sin(microWave * 0.67)) * amp;

  // 旋臂扭转与空间离散响应配置滑块
  if (abs(uTwist) > 0.001 && aGroup > 0.5) {
    float tAng = uTwist * 0.36 * (0.4 + length(p.xz) * 0.42);
    float ct = cos(tAng);
    float st = sin(tAng);
    p = vec3(p.x * ct - p.y * st, p.x * st + p.y * ct, p.z);
  }
  if (uScatter > 0.001) {
    float sScale = 1.0 + uScatter * (aGroup < 0.5 ? 0.25 : 0.62);
    p *= sScale;
  }

  // 统一原点 360° 全景相机矩阵（远中近全层严格同步旋转，立体视差来自真实 3D 空间径向深度）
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
  vec2 ndc = vec2(cam.x * persp / aspect, cam.y * persp);

  // 3 路径向引力波涟漪：沿空间传播的柔和推力与瞬态微光
  float waveGlow = 0.0;
  if (uStarPulse > 0.5) {
    for (int i = 0; i < 3; i++) {
      vec4 w = uWaves[i];
      if (w.w > 0.004) {
        vec2 delta = ndc - w.xy;
        float dist = length(delta);
        float ring = exp(-pow((dist - w.z) / 0.17, 2.0));
        float push = ring * w.w * 0.011 * uIntensity;
        ndc += (delta / max(0.05, dist)) * push;
        waveGlow += ring * w.w * 0.42;
      }
    }
  }

  if (abs(ndc.x) > 1.08 || abs(ndc.y) > 1.08) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }

  // 每颗星独立相位的克制摄影式闪烁
  float twinkleSpeed = 0.75 + fract(aPhase * 1.618) * 1.45;
  float twinkleAmt = aMag > 0.8 ? 0.095 : 0.045;
  float twinkle = 1.0 + sin(uTime * twinkleSpeed + aPhase) * twinkleAmt;

  // 音乐物理响应：中频点亮星团、高频激发微星跃动、引力波传播微光
  float audioBoost = 1.0;
  if (uStarPulse > 0.5) {
    float clusterBoost = (aGroup > 1.5 ? 0.22 : (aGroup > 0.5 ? 0.09 : 0.03)) * uClusterGlow;
    float sparkleGate = smoothstep(0.65, 1.0, sin(aPhase * 5.7 + uTime * 2.1) * 0.5 + 0.5);
    float trebleSpark = sparkleGate * uSparkleExcite * 0.24;
    audioBoost = 1.0 + (clusterBoost + trebleSpark + waveGlow + uKickPulse * 0.07) * uIntensity;
  }

  // 远景恒星锐利针尖成像 + 近星更亮更大呈现真实 3D 纵深层次
  float depthAtten = clamp(2.4 / max(0.7, zDist), 0.52, 1.55);
  float baseCssPx = (0.76 + pow(aMag, 1.6) * 2.95) * uParticleSize * (0.68 + depthAtten * 0.32);
  float pointPx = clamp(baseCssPx * uDpr, 1.05, min(uMaxPointSize, 16.0 * uDpr));

  float accentMix = clamp((uColorTension - 0.8) * 0.14, 0.0, 0.20);
  // 轻微增强黑体色温饱和度，让蓝白/淡金/琥珀星辰在深黑夜空中如宝石般通透
  vec3 vividStar = mix(vec3(dot(aColor, vec3(0.299, 0.587, 0.114))), aColor, 1.32);
  vColor = clamp(mix(vividStar, mix(vividStar, uAccentRgb * 1.25, 0.48), accentMix), 0.0, 1.25);
  float sphereVis = smoothstep(0.22, 0.72, zDist) * (1.0 - smoothstep(1.8, 8.6, length(p)));
  vBrightness = aMag * twinkle * audioBoost * (0.45 + 0.72 * sphereVis);
  vSizePx = pointPx;

  gl_Position = vec4(ndc, 0.0, 1.0);
  gl_PointSize = pointPx;
}
`

export const STARS_FRAG = `#version 300 es
precision highp float;

in vec3 vColor;
in float vBrightness;
in float vSizePx;

uniform float uParticleGlow;

out vec4 fragColor;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;

  // 物理高斯点扩散函数（PSF）：针尖白热核心 + 通透色温外晕
  float core = exp(-r2 * 14.5);
  float halo = exp(-r2 * 3.8) * (uParticleGlow > 0.5 ? 0.34 : 0.14);
  float energy = (core * 1.35 + halo) * vBrightness;

  // 高能核心自然向纯白过渡，外晕保留清晰冷暖星色
  vec3 coreCol = mix(vColor, vec3(1.0, 0.99, 0.97), clamp(core * vBrightness * 0.52, 0.0, 0.82));
  float alpha = clamp(energy * smoothstep(1.0, 0.30, r2), 0.0, 1.0);
  fragColor = vec4(coreCol * energy * 1.28, alpha);
}
`

export const HERO_STARS_VERT = `#version 300 es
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
  vec2 centerNdc = vec2(cam.x * persp / aspect, cam.y * persp);

  float twinkle = 1.0 + sin(uTime * 1.35 + aPhase) * 0.11 + sin(uTime * 3.1 + aPhase * 2.3) * 0.04;
  float kickBoost = uStarPulse > 0.5 ? (1.0 + uKickPulse * 0.32 * uIntensity) : 1.0;

  // 主星光学精灵尺寸按视口最小边与真实深度缩放
  float quadHalf = (0.046 + aSize * 0.052) * clamp(uParticleSize, 0.5, 1.65) * kickBoost * clamp(2.6 / max(1.0, zDist), 0.72, 1.32);
  vec2 offset = vec2(aQuadPos.x * quadHalf / aspect, aQuadPos.y * quadHalf);

  gl_Position = vec4(centerNdc + offset, 0.0, 1.0);
  vLocal = aQuadPos;
  vColor = aColor;
  vIntensity = (0.95 + aSize * 0.72) * twinkle * kickBoost * smoothstep(0.35, 1.0, zDist) * (1.0 - smoothstep(1.8, 7.2, length(p)));
}
`

export const HERO_STARS_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
in vec3 vColor;
in float vIntensity;

uniform float uParticleGlow;

out vec4 fragColor;

void main() {
  float d = length(vLocal);
  if (d > 1.0) discard;

  // 望远镜统一 28° 锐利光学衍射星芒（极细针尖十字 + 精致次芒 + 宝石色晕）
  float a = 0.488692;
  float ca = cos(a);
  float sa = sin(a);
  vec2 sp = mat2(ca, -sa, sa, ca) * vLocal;

  float core = exp(-d * d * 360.0) * 3.2;
  float innerGlow = exp(-d * 11.5) * (uParticleGlow > 0.5 ? 0.46 : 0.22);
  float outerHalo = exp(-d * 4.2) * (uParticleGlow > 0.5 ? 0.12 : 0.04);

  float spikeH = exp(-abs(sp.y) * 125.0) * exp(-abs(sp.x) * 3.2);
  float spikeV = exp(-abs(sp.x) * 125.0) * exp(-abs(sp.y) * 3.2);
  vec2 sp2 = mat2(0.7071, -0.7071, 0.7071, 0.7071) * sp;
  float diagSpike = (exp(-abs(sp2.y) * 155.0) * exp(-abs(sp2.x) * 7.2) + exp(-abs(sp2.x) * 155.0) * exp(-abs(sp2.y) * 7.2)) * 0.22;

  float spikes = (spikeH + spikeV + diagSpike) * (uParticleGlow > 0.5 ? 0.78 : 0.38);
  float total = (core + innerGlow + outerHalo + spikes) * vIntensity * smoothstep(1.0, 0.62, d);

  vec3 vivid = mix(vec3(dot(vColor, vec3(0.299, 0.587, 0.114))), vColor, 1.45);
  vec3 col = mix(vivid, vec3(1.0, 0.995, 0.985), clamp(core * 0.55 + spikes * 0.32, 0.0, 0.92));
  fragColor = vec4(col * total, clamp(total, 0.0, 1.0));
}
`

export const BOKEH_VERT = `#version 300 es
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
  // 前景微尘缓慢漂浮（周期性有界运动）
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
  vec2 centerNdc = vec2(cam.x * persp / aspect, cam.y * persp);
  float radNdc = (0.008 + aRadius * 0.015) * clamp(persp, 0.45, 2.2) * clamp(uParticleSize, 0.5, 1.5);
  vec2 offset = vec2(aQuadPos.x * radNdc / aspect, aQuadPos.y * radNdc);

  float sparkle = uStarPulse > 0.5 ? (1.0 + uSparkleExcite * uIntensity * 0.75 * (0.5 + 0.5 * sin(uTime * 2.8 + aPhase))) : 1.0;

  gl_Position = vec4(centerNdc + offset, 0.0, 1.0);
  vLocal = aQuadPos;
  vColor = mix(aColor, uAccentRgb * 1.2, 0.28);
  vAlpha = (0.045 + 0.06 * (1.0 - smoothstep(0.65, 2.8, zDist))) * sparkle * smoothstep(0.28, 0.72, zDist);
}
`

export const BOKEH_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
in vec3 vColor;
in float vAlpha;

out vec4 fragColor;

void main() {
  float d = length(vLocal);
  if (d > 1.0) discard;
  // 晶莹通透的前景星尘微光（无灰圆饼感）
  float softCore = exp(-d * d * 7.5);
  float glow = exp(-d * d * 2.4) * 0.45;
  float energy = (softCore + glow) * vAlpha * smoothstep(1.0, 0.35, d);
  fragColor = vec4(vColor * energy * 1.5, energy);
}
`

export const METEOR_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in vec4 aHeadDir; // xy = head NDC, zw = unit velocity dir
layout(location = 2) in vec4 aParams;  // x = length, y = widthPx, z = alpha, w = tempMix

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

  // aQuadPos.x in [-1, 1]: 1 为彗头，-1 为尾端；aQuadPos.y in [-1, 1] 为宽度
  float along = (aQuadPos.x - 1.0) * 0.5 * aParams.x; // [-length, 0]
  float halfWidthNdcY = (aParams.y * 2.2) / max(1.0, uResolution.y);
  vec2 offsetPx = dirPx * along + perpPx * (aQuadPos.y * halfWidthNdcY);
  vec2 pos = head + vec2(offsetPx.x / aspect, offsetPx.y);

  gl_Position = vec4(pos, 0.0, 1.0);
  vUv = vec2(aQuadPos.x * 0.5 + 0.5, aQuadPos.y);
  vAlpha = aParams.z;
  vTempMix = aParams.w;
}
`

export const METEOR_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
in float vAlpha;
in float vTempMix;

out vec4 fragColor;

void main() {
  // vUv.x: 1.0=彗头, 0.0=尾端; vUv.y: [-1, 1]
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
`

export const TERRAIN_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aGrid; // x in [0, 31], y in [0, 47] (0=最近, 47=最远)

uniform sampler2D uHistoryTex;
uniform float uWriteRow;
uniform float uRows;
uniform float uTerrainHeight;
uniform float uTerrainDepth;
uniform float uTerrainOffset;

out float vProgress;
out float vAmp;

void main() {
  float bandU = (aGrid.x + 0.5) / 32.0;
  float rowOffset = mod(uWriteRow - aGrid.y + uRows, uRows);
  float rowV = (rowOffset + 0.5) / uRows;
  float amp = texture(uHistoryTex, vec2(bandU, rowV)).r;

  float depthT = aGrid.y / max(1.0, uRows - 1.0); // 0=近, 1=远
  float nearFactor = 1.0 - depthT;
  float widthScale = 0.34 + nearFactor * 1.25;
  float x = (aGrid.x / 31.0 - 0.5) * 2.0 * widthScale;

  float horizonY = 1.0 - uTerrainOffset * 2.0;
  float spanY = (0.16 + uTerrainDepth * 0.52);
  float baseY = horizonY - spanY * (nearFactor * nearFactor);
  float peakY = amp * 0.34 * uTerrainHeight * (0.28 + nearFactor * 0.72);

  gl_Position = vec4(x, baseY + peakY, 0.0, 1.0);
  vProgress = nearFactor;
  vAmp = amp;
}
`

export const TERRAIN_FRAG = `#version 300 es
precision highp float;

in float vProgress;
in float vAmp;

uniform vec3 uAccentRgb;

out vec4 fragColor;

void main() {
  // 远端自然淡入星云雾气
  float fog = smoothstep(0.0, 0.25, vProgress) * smoothstep(1.0, 0.72, vProgress * 0.92);
  float alpha = (0.09 + vProgress * 0.34 + vAmp * 0.26) * fog;
  vec3 col = mix(uAccentRgb * 0.85, vec3(0.92, 0.98, 1.0), vAmp * 0.45);
  fragColor = vec4(col * alpha * 1.25, alpha);
}
`

export const SPECTRUM_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuadPos;
layout(location = 1) in float aBandIndex;

uniform float uBands[32];

out vec2 vLocal;
out float vAmp;

void main() {
  int idx = int(aBandIndex);
  float amp = clamp(uBands[idx], 0.0, 1.4);
  float totalW = 1.36;
  float stepW = totalW / 32.0;
  float cx = -totalW * 0.5 + stepW * (aBandIndex + 0.5);
  float barHalfW = stepW * 0.22;
  float barH = max(0.004, amp * 0.14);
  float bottomY = -0.58;

  float x = cx + aQuadPos.x * barHalfW;
  float y = bottomY + (aQuadPos.y * 0.5 + 0.5) * barH;
  gl_Position = vec4(x, y, 0.0, 1.0);
  vLocal = vec2(aQuadPos.x, aQuadPos.y * 0.5 + 0.5);
  vAmp = amp;
}
`

export const SPECTRUM_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
in float vAmp;

uniform vec3 uAccentRgb;

out vec4 fragColor;

void main() {
  float edge = smoothstep(1.0, 0.55, abs(vLocal.x));
  float vertical = smoothstep(0.0, 0.15, vLocal.y) * (0.45 + 0.55 * vLocal.y);
  float alpha = (0.18 + vAmp * 0.48) * edge * vertical;
  vec3 col = mix(uAccentRgb * 0.9, vec3(0.95, 0.99, 1.0), vLocal.y * 0.55);
  fragColor = vec4(col * alpha * 1.25, alpha);
}
`

export const BLOOM_EXTRACT_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uSceneTex;
uniform vec2 uInvRes;

out vec4 fragColor;

void main() {
  // 4-tap 双线性降采样 + 软膝阈值提取高亮星核与星芒
  vec3 c0 = texture(uSceneTex, vUv + uInvRes * vec2(-0.5, -0.5)).rgb;
  vec3 c1 = texture(uSceneTex, vUv + uInvRes * vec2( 0.5, -0.5)).rgb;
  vec3 c2 = texture(uSceneTex, vUv + uInvRes * vec2(-0.5,  0.5)).rgb;
  vec3 c3 = texture(uSceneTex, vUv + uInvRes * vec2( 0.5,  0.5)).rgb;
  vec3 col = (c0 + c1 + c2 + c3) * 0.25;

  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float threshold = 0.34;
  float knee = 0.24;
  float soft = clamp(lum - threshold + knee, 0.0, 2.0 * knee);
  soft = (soft * soft) / max(0.0001, 4.0 * knee);
  float contrib = max(soft, lum - threshold) / max(lum, 0.0001);
  fragColor = vec4(col * clamp(contrib, 0.0, 2.0), 1.0);
}
`

export const BLOOM_BLUR_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uTexelStep; // (invW, 0) 或 (0, invH)

out vec4 fragColor;

void main() {
  vec3 sum = texture(uTex, vUv).rgb * 0.227027;
  sum += texture(uTex, vUv + uTexelStep * 1.384615).rgb * 0.316216;
  sum += texture(uTex, vUv - uTexelStep * 1.384615).rgb * 0.316216;
  sum += texture(uTex, vUv + uTexelStep * 3.230769).rgb * 0.070270;
  sum += texture(uTex, vUv - uTexelStep * 3.230769).rgb * 0.070270;
  fragColor = vec4(sum, 1.0);
}
`

export const COMPOSITE_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uSceneTex;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform float uBloomEnabled;
uniform float uBloomStrength;
uniform float uBloomLevels;
uniform float uBackgroundDim;
uniform vec4 uReadRect; // centerX, centerY, radiusX, radiusY (UV 空间)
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
  vec3 bloom = vec3(0.0);
  if (uBloomEnabled > 0.5 && uBloomStrength > 0.001) {
    if (uBloomLevels >= 1.0) bloom += texture(uBloom1, vUv).rgb * 0.52;
    if (uBloomLevels >= 2.0) bloom += texture(uBloom2, vUv).rgb * 0.36;
    if (uBloomLevels >= 3.0) bloom += texture(uBloom3, vUv).rgb * 0.24;
  }

  // 动态羽化歌词阅读保护区：置于 Bloom 合成阶段，温柔降亮度与溢光，保文字对比度而不现黑洞
  vec2 rd = (vUv - uReadRect.xy) / max(vec2(0.01), uReadRect.zw);
  float readMask = smoothstep(1.22, 0.25, length(rd)) * uReadProtect;

  vec3 protectedScene = scene * (1.0 - readMask * 0.42);
  vec3 protectedBloom = bloom * uBloomStrength * (1.0 - readMask * 0.78);
  vec3 hdr = protectedScene + protectedBloom;

  // 单一精确背景压暗（修复旧版双倍压暗）
  float exposure = mix(1.08, 0.26, clamp(uBackgroundDim, 0.0, 1.0));
  vec3 mapped = tonemapACES(hdr * exposure);

  // sRGB 近似显示转换 + 暗部微量抖动彻底消除 8bit 色带断层
  vec3 srgb = pow(max(mapped, vec3(0.0)), vec3(1.0 / 2.2));
  srgb += hashDither(gl_FragCoord.xy) / 255.0;

  fragColor = vec4(clamp(srgb, 0.0, 1.0), 1.0);
}
`
