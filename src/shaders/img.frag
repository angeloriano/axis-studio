uniform sampler2D u_texture;
uniform vec2 u_domWH;
uniform vec2 u_texSize;
uniform vec4 u_rands;
uniform float u_strength;
uniform float u_hover;
uniform float u_time;
uniform float u_id;
uniform float u_mode;

varying vec2 v_uv;

#define NUM_SAMPLES 5

vec4 hash43(vec3 p) {
  vec4 p4 = fract(vec4(p.xyzx) * vec4(0.1031, 0.1030, 0.0973, 0.1099));
  p4 += dot(p4, p4.wzxy + 33.33);
  return fract((p4.xxyz + p4.yzzw) * p4.zywx);
}

vec2 getCoverUv(vec2 uv, vec2 planeSize, vec2 texSize, float zoom) {
  float planeAspect = planeSize.x / max(planeSize.y, 1.0);
  float texAspect = texSize.x / max(texSize.y, 1.0);
  vec2 scale = vec2(1.0);

  if (planeAspect > texAspect) {
    scale.y = texAspect / planeAspect;
  } else {
    scale.x = planeAspect / texAspect;
  }

  vec2 centered = (uv - 0.5) * scale / zoom + 0.5;
  return centered;
}

void main() {
  float zoom = 1.0 + u_hover * 0.055;
  vec2 uv = getCoverUv(v_uv, u_domWH, u_texSize, zoom);

  // Micro film grain
  vec4 noises = hash43(vec3(gl_FragCoord.xy, u_id + fract(u_time) * 10.0));
  vec3 finalColor = vec3(0.0);

  if (u_mode > 0.5 && u_mode < 1.5) {
    // Mode 1: Lusion Velocity Streak (inspired by lusionltd/WebGL-Scroll-Sync)
    vec4 rands = hash43(vec3(
      floor(sin(v_uv.x * 2.0 + u_rands.x * 6.28318) * mix(3.0, 36.0, u_rands.y)) * 30.0,
      u_id,
      u_rands.z
    ));
    vec2 uvOffset = vec2(0.0, (rands.x - 0.5) * 0.45 * (rands.y > 0.72 ? 1.0 : 0.0))
      / float(NUM_SAMPLES) * (0.015 + u_strength * 0.28);

    vec2 sampleUv = uv + noises.xy * uvOffset;
    for (int i = 0; i < NUM_SAMPLES; i++) {
      finalColor += texture2D(u_texture, clamp(sampleUv, 0.002, 0.998)).rgb;
      sampleUv += uvOffset;
    }
    finalColor /= float(NUM_SAMPLES);
    finalColor *= (1.0 + u_strength * 0.45);
  } else {
    // Chromatic optical dispersion scaled by scroll velocity
    float shift = u_strength * 0.0085 + u_hover * 0.0018;
    float r = texture2D(u_texture, clamp(uv + vec2(shift, 0.0), 0.002, 0.998)).r;
    float g = texture2D(u_texture, clamp(uv, 0.002, 0.998)).g;
    float b = texture2D(u_texture, clamp(uv - vec2(shift, 0.0), 0.002, 0.998)).b;
    finalColor = vec3(r, g, b);

    if (u_mode > 1.5) {
      // Mode 2: Editorial Silver-Halide B&W with subtle color bloom on hover
      float luma = dot(finalColor, vec3(0.299, 0.587, 0.114));
      luma = smoothstep(0.06, 0.94, luma);
      vec3 bw = vec3(luma) * vec3(1.02, 0.99, 0.94);
      finalColor = mix(bw, finalColor, u_hover * 0.85);
    } else {
      // Mode 0: Subtle warm cinema grade + optical vignette
      float dist = distance(v_uv, vec2(0.5));
      float vignette = smoothstep(0.85, 0.25, dist);
      finalColor *= mix(0.86, 1.04, vignette);
    }
  }

  // Subtle 35mm sensor grain
  finalColor += (noises.z - 0.5) * 0.022;

  gl_FragColor = vec4(finalColor, 1.0);
}
