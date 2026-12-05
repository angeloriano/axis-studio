uniform vec2 u_resolution;
uniform vec2 u_scrollOffset;
uniform vec2 u_domXY;
uniform vec2 u_domWH;
uniform float u_strength;
uniform float u_scrollDir;

varying vec2 v_uv;

void main() {
  vec2 pixelXY = u_domXY - u_scrollOffset + u_domWH * 0.5;
  pixelXY.y = u_resolution.y - pixelXY.y;

  // Subtle physical inertia curve proportional to scroll velocity
  vec2 localPos = position.xy;
  float arc = sin(uv.x * 3.14159265);
  pixelXY.y += arc * u_strength * u_scrollDir * 14.0;

  pixelXY += localPos * u_domWH;
  vec2 xy = pixelXY / u_resolution * 2.0 - 1.0;

  v_uv = uv;
  gl_Position = vec4(xy, 0.0, 1.0);
}
