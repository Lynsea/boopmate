#version 300 es
precision highp float;
precision highp int;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_fever;
uniform vec2 u_look_xy;
uniform float u_mouse_left;
uniform float u_mouse_right;
uniform vec2 u_key_target_xz;
uniform float u_key_press;
uniform uint u_last_key_idx;
uniform uint u_keys_lo;
uniform uint u_keys_hi;
uniform uint u_character;
uniform uint u_headwear_id;
uniform uint u_desk_prop_id;
uniform uint u_fur_theme;
uniform uint u_kb_theme;
uniform uint u_desk_theme;
uniform float u_pat_energy;
uniform uint u_muyu_skin;
uniform float u_muyu_hit;
uniform float u_turn_angle;
uniform uint u_trick_id;
uniform float u_trick_phase;

out vec4 fragColor;

const uint KEY_GLYPH[61] = uint[61](
  0x79a7u, 0x2c97u, 0x73e7u, 0x73cfu, 0x5bc9u, 0x79cfu, 0x79efu, 0x7292u, 0x7befu, 0x7bcfu,
  0x7b6fu, 0x01c0u, 0x0e38u, 0x05d0u, 0x17d9u, 0x7b79u, 0x5bfdu, 0x79a7u, 0x6badu, 0x7492u,
  0x5a92u, 0x5b6fu, 0x7497u, 0x7b6fu, 0x7be4u, 0x6926u, 0x324bu, 0x4889u, 0x2e87u, 0x2bedu,
  0x79cfu, 0x6b6eu, 0x79a4u, 0x796fu, 0x5bedu, 0x126fu, 0x5badu, 0x4927u, 0x2094u, 0x2400u,
  0x13d0u, 0x2f6fu, 0x72a7u, 0x5aadu, 0x7927u, 0x5b6au, 0x6baeu, 0x7b6du, 0x5fedu, 0x0014u,
  0x0002u, 0x12a4u, 0x2f6fu, 0x2a00u, 0x64c0u, 0x5ebdu, 0x01c0u, 0x5ebdu, 0x17d9u, 0x25d0u,
  0x4df4u
);

float saturate(float x) {
  return clamp(x, 0.0, 1.0);
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdSphere(vec3 p, float r) {
  return length(p) - r;
}

float sdEllipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float sdTorusXZ(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdTorusXY(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xy) - t.x, p.z);
  return length(q) - t.y;
}

float sdCylinderY(vec3 p, float r, float h) {
  vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}

float sdRoundCone(vec3 p, float r1, float r2, float h) {
  vec2 q = vec2(length(p.xz), p.y);
  float b = (r1 - r2) / h;
  float a = sqrt(max(1.0 - b * b, 1e-5));
  float k = dot(q, vec2(-b, a));
  if (k < 0.0) return length(q) - r1;
  if (k > a * h) return length(q - vec2(0.0, h)) - r2;
  return dot(q, vec2(a, b)) - r1;
}

vec2 intersectAABB(vec3 ro, vec3 inv_rd, vec3 bmin, vec3 bmax) {
  vec3 t0 = (bmin - ro) * inv_rd;
  vec3 t1 = (bmax - ro) * inv_rd;
  vec3 tsmall = min(t0, t1);
  vec3 tbig = max(t0, t1);
  float t_near = max(max(tsmall.x, tsmall.y), tsmall.z);
  float t_far = min(min(tbig.x, tbig.y), tbig.z);
  return vec2(t_near, t_far);
}

struct Hit {
  float d;
  vec3 albedo;
  float roughness;
  float emissive;
};

Hit opUnion(Hit a, Hit b) {
  if (a.d < b.d) return a;
  return b;
}

Hit opSmoothUnion(Hit a, Hit b, float k) {
  float h = clamp(0.5 + 0.5 * (b.d - a.d) / k, 0.0, 1.0);
  Hit outHit;
  outHit.d = mix(b.d, a.d, h) - k * h * (1.0 - h);
  outHit.albedo = mix(b.albedo, a.albedo, h);
  outHit.roughness = mix(b.roughness, a.roughness, h);
  outHit.emissive = mix(b.emissive, a.emissive, h);
  return outHit;
}

bool isKeyDown(uint idx) {
  if (idx < 32u) {
    return ((u_keys_lo >> idx) & 1u) != 0u;
  }
  return ((u_keys_hi >> (idx - 32u)) & 1u) != 0u;
}

float sampleKeyGlyph(uint key_idx, vec2 local_xz, float half_w) {
  if (key_idx == 56u) {
    float bar = smoothstep(0.105, 0.095, abs(local_xz.x))
              * smoothstep(0.0085, 0.004, abs(local_xz.y));
    return bar * 0.72;
  }
  float leg_hx = min(half_w * 0.58, 0.022);
  float leg_hz = 0.025;
  float gx = (local_xz.x / leg_hx) * 0.5 + 0.5;
  float gz = (local_xz.y / leg_hz) * 0.5 + 0.5;
  if (gx < 0.0 || gx >= 1.0 || gz < 0.0 || gz >= 1.0) {
    if ((key_idx == 32u || key_idx == 35u)
        && abs(local_xz.x) < 0.015
        && abs(local_xz.y - 0.030) < 0.0038) {
      return 0.85;
    }
    return 0.0;
  }
  float fx = gx * 3.0;
  float fz = gz * 5.0;
  int col = clamp(int(floor(fx)), 0, 2);
  int row = clamp(int(floor(fz)), 0, 4);
  uint bit = uint(14 - (row * 3 + col));
  if (((KEY_GLYPH[key_idx] >> bit) & 1u) == 0u) {
    return 0.0;
  }
  vec2 fcell = fract(vec2(fx, fz)) - 0.5;
  return smoothstep(0.50, 0.34, max(abs(fcell.x), abs(fcell.y)));
}

vec3 applyFurTheme(vec3 base_col, uint fur_theme) {
  if (fur_theme == 0u) return base_col;
  vec3 target = base_col;
  if (fur_theme == 1u) target = vec3(1.00, 0.82, 0.88);
  else if (fur_theme == 2u) target = vec3(0.87, 0.80, 1.00);
  else if (fur_theme == 3u) target = vec3(0.79, 0.91, 0.78);
  else if (fur_theme == 4u) target = vec3(1.00, 0.82, 0.70);
  else if (fur_theme == 5u) target = vec3(1.00, 0.90, 0.65);
  else if (fur_theme == 6u) target = vec3(0.78, 0.90, 1.00);
  else if (fur_theme == 7u) target = vec3(0.20, 0.22, 0.32);
  return mix(base_col, target, (fur_theme == 7u) ? 0.86 : 0.76);
}

Hit mapKeyboard(vec3 kb_p, vec3 led_accent, bool shade) {
  float kb_sphere = length(kb_p) - 0.88;
  if (kb_sphere > 0.14) {
    return Hit(kb_sphere, vec3(0.0), 0.3, 0.0);
  }

  float d_kb = sdRoundBox(kb_p, vec3(0.765, 0.046, 0.308), 0.026);
  vec3 kb_case_col = vec3(0.86, 0.87, 0.92);
  if (shade) {
    if (u_kb_theme == 1u) kb_case_col = vec3(0.98, 0.74, 0.83);
    else if (u_kb_theme == 2u) kb_case_col = vec3(0.68, 0.62, 0.94);
    else if (u_kb_theme == 3u) kb_case_col = vec3(0.42, 0.64, 0.48);
    else if (u_kb_theme == 4u || u_character == 7u) kb_case_col = vec3(0.12, 0.15, 0.24);
    else if (u_character == 1u || u_character == 6u || u_character == 15u) kb_case_col = vec3(0.96, 0.82, 0.87);
    else if (u_character == 2u || u_character == 11u) kb_case_col = vec3(0.72, 0.85, 0.99);
    else if (u_character == 13u) kb_case_col = vec3(0.78, 0.72, 0.96);
    else if (u_character == 4u || u_character == 8u || u_character == 9u || u_character == 10u) kb_case_col = vec3(0.46, 0.32, 0.22);
    else if (u_character == 5u || u_character == 14u) kb_case_col = vec3(0.54, 0.70, 0.58);
  }
  Hit res = Hit(d_kb, kb_case_col, 0.28, 0.0);

  float d_strip = sdRoundBox(kb_p - vec3(0.0, -0.020, 0.304), vec3(0.68, 0.011, 0.015), 0.007);
  res = opUnion(res, Hit(d_strip, led_accent, 0.16, 0.72 + 0.45 * u_fever + 0.30 * u_key_press));

  float d_plate = sdRoundBox(kb_p - vec3(0.0, 0.036, 0.0), vec3(0.720, 0.006, 0.268), 0.006);
  res = opUnion(res, Hit(d_plate, vec3(0.08, 0.09, 0.13), 0.58, 0.0));

  float d_bounds = sdRoundBox(kb_p - vec3(0.0, 0.072, 0.0), vec3(0.735, 0.042, 0.280), 0.015);
  if (d_bounds > 0.08) {
    return res;
  }

  const float UNIT_X = 0.094;
  const float UNIT_Z = 0.102;
  const float X0 = -7.5 * UNIT_X;
  const float Z0 = -2.5 * UNIT_Z;

  int row = clamp(int(floor((kb_p.z - Z0) / UNIT_Z)), 0, 4);
  float u_pos = clamp((kb_p.x - X0) / UNIT_X, 0.0001, 14.9999);

  uint key_idx = 0u;
  float u_start = 0.0;
  float u_width = 1.0;

  if (row == 0) {
    if (u_pos >= 13.0) { key_idx = 13u; u_start = 13.0; u_width = 2.0; }
    else { int c = clamp(int(floor(u_pos)), 0, 12); key_idx = uint(c); u_start = float(c); u_width = 1.0; }
  } else if (row == 1) {
    if (u_pos < 1.5) { key_idx = 14u; u_start = 0.0; u_width = 1.5; }
    else if (u_pos >= 13.5) { key_idx = 27u; u_start = 13.5; u_width = 1.5; }
    else { int c = clamp(int(floor(u_pos - 1.5)), 0, 11); key_idx = uint(15 + c); u_start = 1.5 + float(c); u_width = 1.0; }
  } else if (row == 2) {
    if (u_pos < 1.75) { key_idx = 28u; u_start = 0.0; u_width = 1.75; }
    else if (u_pos >= 12.75) { key_idx = 40u; u_start = 12.75; u_width = 2.25; }
    else { int c = clamp(int(floor(u_pos - 1.75)), 0, 10); key_idx = uint(29 + c); u_start = 1.75 + float(c); u_width = 1.0; }
  } else if (row == 3) {
    if (u_pos < 2.25) { key_idx = 41u; u_start = 0.0; u_width = 2.25; }
    else if (u_pos >= 12.25) { key_idx = 52u; u_start = 12.25; u_width = 2.75; }
    else { int c = clamp(int(floor(u_pos - 2.25)), 0, 9); key_idx = uint(42 + c); u_start = 2.25 + float(c); u_width = 1.0; }
  } else {
    if (u_pos < 3.75) { int c = clamp(int(floor(u_pos / 1.25)), 0, 2); key_idx = uint(53 + c); u_start = float(c) * 1.25; u_width = 1.25; }
    else if (u_pos < 10.0) { key_idx = 56u; u_start = 3.75; u_width = 6.25; }
    else { int c = clamp(int(floor((u_pos - 10.0) / 1.25)), 0, 3); key_idx = uint(57 + c); u_start = 10.0 + float(c) * 1.25; u_width = 1.25; }
  }

  float cell_cx = X0 + (u_start + u_width * 0.5) * UNIT_X;
  float cell_cz = Z0 + (float(row) + 0.5) * UNIT_Z;
  float cell_half_w = u_width * 0.5 * UNIT_X;
  float cell_half_d = 0.5 * UNIT_Z;

  bool held = isKeyDown(key_idx);
  float keyActive = held ? 1.0 : ((key_idx == u_last_key_idx) ? u_key_press : 0.0);

  float cap_half_w = max(cell_half_w - 0.011, 0.018);
  float cap_half_d = cell_half_d - 0.012;
  float cap_y = 0.072 - keyActive * 0.024;
  vec3 local_p = kb_p - vec3(cell_cx, cap_y, cell_cz);

  float taper = clamp((local_p.y + 0.016) * 0.16, 0.0, 0.008);
  float d_cap = sdRoundBox(
    local_p,
    vec3(max(cap_half_w - taper, 0.012), 0.016, max(cap_half_d - taper, 0.014)),
    0.008
  );
  float edge_x = max(cell_half_w - abs(kb_p.x - cell_cx), 0.0);
  float edge_z = max(cell_half_d - abs(kb_p.z - cell_cz), 0.0);
  float d_safe = min(d_cap, min(edge_x, edge_z) + 0.012);

  if (!shade) {
    return opUnion(res, Hit(d_safe, vec3(0.0), 0.28, 0.0));
  }

  bool is_mod = (key_idx == 13u || key_idx == 14u || key_idx == 27u || key_idx == 28u
    || key_idx == 41u || key_idx == 52u || (key_idx >= 53u && key_idx != 56u));
  bool cyber_kb = (u_kb_theme == 4u) || (u_kb_theme == 0u && u_character == 7u);

  vec3 alpha_col = vec3(0.97, 0.97, 0.99);
  vec3 mod_col = vec3(0.84, 0.86, 0.92);
  vec3 esc_col = vec3(0.98, 0.42, 0.54);
  vec3 enter_col = vec3(0.36, 0.72, 0.98);
  vec3 key_glow = vec3(0.02, 0.44, 0.96);

  if (u_kb_theme == 1u) {
    alpha_col = vec3(1.00, 0.96, 0.98);
    mod_col = vec3(1.00, 0.76, 0.85);
    esc_col = vec3(0.98, 0.34, 0.56);
    enter_col = vec3(0.96, 0.48, 0.70);
    key_glow = vec3(0.96, 0.20, 0.56);
  } else if (u_kb_theme == 2u) {
    alpha_col = vec3(0.97, 0.96, 1.00);
    mod_col = vec3(0.80, 0.74, 0.98);
    esc_col = vec3(0.64, 0.44, 0.98);
    enter_col = vec3(0.54, 0.46, 0.98);
    key_glow = vec3(0.48, 0.26, 0.98);
  } else if (u_kb_theme == 3u) {
    alpha_col = vec3(0.96, 0.97, 0.93);
    mod_col = vec3(0.72, 0.86, 0.72);
    esc_col = vec3(0.94, 0.52, 0.38);
    enter_col = vec3(0.36, 0.72, 0.48);
    key_glow = vec3(0.14, 0.66, 0.40);
  } else if (cyber_kb) {
    alpha_col = vec3(0.20, 0.24, 0.36);
    mod_col = vec3(0.13, 0.17, 0.28);
    esc_col = vec3(0.98, 0.34, 0.48);
    enter_col = vec3(0.20, 0.78, 0.98);
    key_glow = vec3(0.06, 0.58, 0.98);
  } else if (u_character == 1u || u_character == 6u || u_character == 15u) {
    alpha_col = vec3(1.00, 0.97, 0.98);
    mod_col = vec3(0.98, 0.84, 0.90);
    enter_col = vec3(0.98, 0.52, 0.70);
    key_glow = vec3(0.94, 0.24, 0.58);
  } else if (u_character == 4u || u_character == 8u || u_character == 9u || u_character == 10u) {
    alpha_col = vec3(0.97, 0.94, 0.87);
    mod_col = vec3(0.85, 0.75, 0.63);
    enter_col = vec3(0.96, 0.62, 0.22);
  } else if (u_character == 5u || u_character == 14u) {
    alpha_col = vec3(0.97, 0.98, 0.95);
    mod_col = vec3(0.76, 0.88, 0.76);
    enter_col = vec3(0.38, 0.74, 0.50);
  } else if (u_character == 13u) {
    alpha_col = vec3(0.98, 0.96, 1.00);
    mod_col = vec3(0.86, 0.80, 0.99);
    enter_col = vec3(0.96, 0.56, 0.82);
  }

  vec3 cap_col = is_mod ? mod_col : alpha_col;
  bool dark_cap = cyber_kb;
  if (key_idx == 0u) { cap_col = esc_col; dark_cap = true; }
  else if (key_idx == 40u) { cap_col = enter_col; dark_cap = true; }

  key_glow = mix(key_glow, vec3(0.98, 0.44, 0.04), u_fever);
  cap_col = mix(cap_col, key_glow, keyActive * 0.95);

  float legend = 0.0;
  if (local_p.y > 0.008) {
    legend = sampleKeyGlyph(key_idx, local_p.xz, cap_half_w);
    vec3 leg_col = dark_cap ? vec3(0.97, 0.98, 1.0) : vec3(0.22, 0.24, 0.32);
    leg_col = mix(leg_col, vec3(1.0, 1.0, 1.0), keyActive);
    cap_col = mix(cap_col, leg_col, legend * 0.95);
  }

  float cap_rough = mix(0.28, 0.60, keyActive);
  float emissive = keyActive * (0.22 + legend * 0.90) + (cyber_kb ? legend * 0.26 : 0.0);
  return opUnion(res, Hit(d_safe, cap_col, cap_rough, emissive));
}

Hit mapHeadwear(vec3 hp, float t, bool shade) {
  Hit none = Hit(1e5, vec3(0.0), 0.5, 0.0);
  if (u_headwear_id == 0u || length(hp) > 1.25) return none;

  bool is_bot = (u_character == 7u);
  bool is_puppy = (u_character == 2u);
  bool is_bunny = (u_character == 1u);
  bool is_panda = (u_character == 5u || u_character == 9u || u_character == 14u);
  bool is_axolotl = (u_character == 15u);
  bool is_capybara = (u_character == 8u);

  float crown_y = is_bot ? 0.46 : (is_axolotl ? 0.35 : (is_capybara ? 0.40 : (is_puppy ? 0.42 : 0.43)));
  float head_w = is_bot ? 0.57 : (is_axolotl ? 0.58 : (is_puppy ? 0.55 : 0.53));
  float eye_z = is_bot ? 0.542 : (is_capybara ? 0.495 : 0.458);
  float ear_gap_scale = (is_bot || is_puppy || is_axolotl) ? 1.04 : (is_bunny ? 0.78 : (is_panda ? 0.90 : 0.84));
  Hit hw = none;

  if (u_headwear_id == 1u) {
    vec3 bow_anchor = is_bot ? vec3(0.35, 0.45, 0.16)
      : (is_puppy ? vec3(0.32, 0.36, 0.16)
      : (is_bunny ? vec3(0.26, 0.42, 0.20) : vec3(0.24, 0.37, 0.21)));
    vec3 bp = hp - bow_anchor;
    bp.xy = rot2(-0.34) * bp.xy;
    bp.xz = rot2(-0.20) * bp.xz;
    vec3 loop_p = vec3(abs(bp.x) - 0.105, bp.y, bp.z);
    loop_p.xy = rot2(0.18) * loop_p.xy;
    float d_loops = max(
      sdEllipsoid(loop_p, vec3(0.105, 0.068, 0.044)),
      -sdEllipsoid(vec3(abs(bp.x) - 0.115, bp.y, bp.z - 0.025), vec3(0.055, 0.022, 0.022))
    );
    float d_knot = sdEllipsoid(bp, vec3(0.045, 0.042, 0.044));
    float d_tail = sdCapsule(vec3(abs(bp.x), bp.y, bp.z), vec3(0.02, -0.02, -0.01), vec3(0.085, -0.11, 0.01), 0.022);
    hw = opUnion(hw, Hit(d_loops, vec3(1.0, 0.38, 0.60), 0.28, 0.0));
    hw = opUnion(hw, Hit(min(d_tail, d_knot), vec3(0.82, 0.18, 0.42), 0.28, 0.0));
  } else if (u_headwear_id == 2u) {
    vec3 bp = hp - vec3(0.0, crown_y - 0.06, -0.03);
    bp.yz = rot2(-0.14) * bp.yz;
    float rx = 0.33 * ear_gap_scale + 0.05;
    float d_dome = max(sdEllipsoid(bp - vec3(0.0, 0.02, 0.0), vec3(rx, 0.24, rx * 0.94)), -bp.y - 0.02);
    vec3 dome_col = vec3(0.90, 0.30, 0.34);
    if (shade) {
      float rib = sin(atan(bp.z, bp.x) * 14.0) * 0.5 + 0.5;
      dome_col = mix(vec3(0.84, 0.25, 0.29), vec3(0.96, 0.36, 0.38), rib);
    }
    hw = opUnion(hw, Hit(d_dome, dome_col, 0.72, 0.0));
    hw = opUnion(hw, Hit(sdTorusXZ(bp - vec3(0.0, 0.005, 0.0), vec2(rx * 0.96, 0.052)), vec3(0.72, 0.18, 0.23), 0.75, 0.0));
    hw = opUnion(hw, Hit(sdSphere(bp - vec3(0.0, 0.275, -0.02), 0.075), vec3(0.98, 0.95, 0.88), 0.82, 0.0));
  } else if (u_headwear_id == 3u) {
    float band_r = head_w + 0.045;
    vec3 hp_b = hp - vec3(0.0, 0.04, 0.02);
    float d_arch = max(sdTorusXY(hp_b, vec2(band_r, 0.046)), -hp_b.y - 0.02);
    vec3 dark_mat = vec3(0.16, 0.19, 0.26);
    vec3 accent = mix(vec3(0.32, 0.86, 1.0), vec3(1.0, 0.78, 0.28), u_fever);
    hw = opUnion(hw, Hit(d_arch, dark_mat, 0.24, 0.0));
    float cup_x = head_w + 0.035;
    vec3 cp = vec3(abs(hp.x) - cup_x, hp.y - 0.04, hp.z - 0.02);
    hw = opUnion(hw, Hit(sdEllipsoid(cp - vec3(0.020, 0.0, 0.0), vec3(0.075, 0.155, 0.145)), dark_mat, 0.20, 0.0));
    hw = opUnion(hw, Hit(sdEllipsoid(cp - vec3(0.078, 0.0, 0.0), vec3(0.024, 0.095, 0.095)), accent, 0.12, 0.95));
  } else if (u_headwear_id == 5u) {
    vec3 sp = hp - vec3(0.0, 0.04, eye_z);
    float eye_sep = is_bot ? 0.165 : 0.190;
    vec3 lp = vec3(abs(sp.x) - eye_sep, sp.y, sp.z);
    float d_frame = sdRoundBox(lp, vec3(0.118, 0.068, 0.020), 0.020);
    float d_bridge = sdRoundBox(sp - vec3(0.0, 0.024, 0.002), vec3(0.085, 0.014, 0.015), 0.008);
    hw = opUnion(hw, Hit(min(d_frame, d_bridge), vec3(0.08, 0.09, 0.13), 0.16, 0.0));
    float d_lens = sdRoundBox(lp - vec3(0.0, 0.0, 0.010), vec3(0.098, 0.050, 0.014), 0.014);
    float streak = shade ? smoothstep(0.026, 0.006, abs((lp.x - lp.y * 1.1) - 0.02)) : 0.0;
    hw = opUnion(hw, Hit(d_lens, mix(vec3(0.08, 0.13, 0.22), vec3(0.24, 0.95, 1.0), streak * 0.95), 0.06, streak * 1.05 + 0.15));
  } else if (u_headwear_id == 7u) {
    vec3 gp = hp - vec3(0.0, crown_y - 0.01, 0.02);
    gp.yz = rot2(-0.10) * gp.yz;
    float cr = 0.205 * ear_gap_scale + 0.025;
    float ang = atan(gp.z, gp.x);
    float prong_h = 0.095 + 0.068 * max(cos(ang * 5.0 - 1.57), 0.0);
    float d_ring = max(abs(length(gp.xz) - cr) - 0.024, max(-gp.y - 0.02, gp.y - prong_h));
    float d_base = sdTorusXZ(gp, vec2(cr, 0.028));
    hw = opUnion(hw, Hit(min(d_ring, d_base), vec3(1.0, 0.78, 0.18), 0.14, 0.22));
    hw = opUnion(hw, Hit(sdEllipsoid(gp - vec3(0.0, 0.05, 0.0), vec3(cr * 0.84, 0.075, cr * 0.84)), vec3(0.76, 0.12, 0.22), 0.68, 0.0));
    hw = opUnion(hw, Hit(sdSphere(gp - vec3(0.0, 0.025, cr + 0.024), 0.032), vec3(1.0, 0.16, 0.30), 0.08, 0.65));
  } else if (u_headwear_id == 10u) {
    vec3 tp = hp - vec3(0.0, crown_y - 0.02, 0.07);
    tp.yz = rot2(-0.18) * tp.yz;
    float tr = 0.20 * ear_gap_scale + 0.03;
    float d_band = max(sdTorusXZ(tp, vec2(tr, 0.022)), -tp.z - 0.04);
    float d_arch = sdCapsule(vec3(abs(tp.x), tp.y, tp.z), vec3(tr * 0.88, 0.01, tr * 0.45), vec3(0.0, 0.145, tr * 0.96), 0.018);
    float d_side = sdCapsule(vec3(abs(tp.x), tp.y, tp.z), vec3(tr * 0.62, 0.01, tr * 0.78), vec3(tr * 0.48, 0.095, tr * 0.88), 0.015);
    hw = opUnion(hw, Hit(min(min(d_band, d_arch), d_side), vec3(0.94, 0.95, 1.00), 0.10, 0.25));
    float shimmer = 0.75 + 0.25 * sin(t * 4.5);
    hw = opUnion(hw, Hit(sdEllipsoid(tp - vec3(0.0, 0.125, tr * 0.97), vec3(0.042, 0.052, 0.034)), vec3(1.00, 0.36, 0.68), 0.06, 0.75 * shimmer));
    float d_pm = sdSphere(tp - vec3(0.0, 0.195, tr * 0.95), 0.026);
    float d_ps = sdSphere(vec3(abs(tp.x) - tr * 0.48, tp.y - 0.115, tp.z - tr * 0.88), 0.024);
    hw = opUnion(hw, Hit(min(d_pm, d_ps), vec3(1.00, 0.97, 0.99), 0.08, 0.32));
  } else if (u_headwear_id == 11u) {
    vec3 bp = hp - vec3(0.05, crown_y + 0.03, -0.02);
    bp.xy = rot2(-0.24) * bp.xy;
    bp.yz = rot2(-0.12) * bp.yz;
    float rx = 0.34 * ear_gap_scale + 0.07;
    hw = opUnion(hw, Hit(sdEllipsoid(bp - vec3(0.0, 0.05, 0.0), vec3(rx, 0.145, rx * 0.92)), vec3(1.00, 0.52, 0.68), 0.68, 0.0));
    hw = opUnion(hw, Hit(sdTorusXZ(bp - vec3(0.0, -0.045, 0.0), vec2(rx * 0.78, 0.036)), vec3(0.90, 0.34, 0.52), 0.70, 0.0));
    hw = opUnion(hw, Hit(sdCapsule(bp, vec3(0.0, 0.17, 0.0), vec3(0.04, 0.255, 0.01), 0.016), vec3(0.36, 0.22, 0.24), 0.52, 0.0));
  } else if (u_headwear_id == 12u) {
    // 12. Lucky Tangerine — iconic Capybara juicy orange perched atop head with fresh leaf!
    vec3 tp = hp - vec3(0.0, crown_y + 0.11, 0.05);
    float d_fruit = sdEllipsoid(tp, vec3(0.155, 0.128, 0.155));
    vec3 fruit_col = vec3(1.00, 0.50, 0.08);
    if (shade) {
      float dimple = sin(atan(tp.z, tp.x) * 10.0) * 0.5 + 0.5;
      fruit_col = mix(vec3(0.96, 0.44, 0.06), vec3(1.00, 0.62, 0.14), dimple * 0.5);
    }
    float d_stem = sdCapsule(tp, vec3(0.0, 0.11, 0.0), vec3(0.015, 0.175, 0.0), 0.014);
    vec3 lp = tp - vec3(0.085, 0.165, 0.01);
    lp.xy = rot2(0.32) * lp.xy;
    float d_leaf = sdEllipsoid(lp, vec3(0.082, 0.022, 0.044));
    hw = opUnion(hw, Hit(d_fruit, fruit_col, 0.34, 0.0));
    hw = opUnion(hw, Hit(d_stem, vec3(0.32, 0.22, 0.12), 0.52, 0.0));
    hw = opUnion(hw, Hit(d_leaf, vec3(0.22, 0.72, 0.30), 0.36, 0.0));
  }
  return hw;
}

Hit mapDeskProp(vec3 p, float t, bool shade) {
  Hit none = Hit(1e5, vec3(0.0), 0.5, 0.0);
  if (u_desk_prop_id == 0u) return none;
  vec3 dp = p - vec3(-1.08, -0.535, 0.14);
  if (length(dp) > 0.44) return none;
  Hit prop = none;

  if (u_desk_prop_id == 1u) {
    float d_cup = sdRoundCone(dp - vec3(0.0, 0.01, 0.0), 0.082, 0.102, 0.21);
    float d_lid = sdCylinderY(dp - vec3(0.0, 0.225, 0.0), 0.110, 0.016);
    float d_straw = sdCapsule(dp, vec3(0.01, 0.20, 0.0), vec3(0.055, 0.34, 0.02), 0.012);
    vec3 cup_col = (dp.y < 0.155) ? vec3(0.36, 0.20, 0.11) : vec3(0.92, 0.88, 0.82);
    prop = opUnion(prop, Hit(d_cup, cup_col, 0.22, 0.0));
    prop = opUnion(prop, Hit(d_lid, vec3(0.93, 0.95, 0.98), 0.18, 0.0));
    prop = opUnion(prop, Hit(d_straw, vec3(0.18, 0.78, 0.48), 0.24, 0.0));
  } else if (u_desk_prop_id == 8u) {
    float d_cup = sdRoundCone(dp - vec3(0.0, 0.01, 0.0), 0.086, 0.108, 0.22);
    float d_dome = max(sdSphere(dp - vec3(0.0, 0.225, 0.0), 0.107), -dp.y + 0.225);
    float d_rim = sdTorusXZ(dp - vec3(0.0, 0.228, 0.0), vec2(0.108, 0.013));
    float d_straw = sdCapsule(dp, vec3(0.01, 0.22, 0.0), vec3(0.058, 0.375, 0.02), 0.021);
    vec3 cup_col = vec3(0.76, 0.50, 0.30);
    if (shade) {
      cup_col = (dp.y > 0.172) ? vec3(0.97, 0.93, 0.88) : vec3(0.76, 0.50, 0.30);
      if (dp.y < 0.098) {
        float ang = atan(dp.z, dp.x);
        float p_ang = fract(ang * 2.25) - 0.5;
        float p_y = fract(dp.y * 22.0) - 0.5;
        float pearl = smoothstep(0.40, 0.18, length(vec2(p_ang, p_y)));
        cup_col = mix(cup_col, vec3(0.05, 0.025, 0.02), pearl * 0.96);
      }
    }
    prop = opUnion(prop, Hit(d_cup, cup_col, 0.18, 0.0));
    prop = opUnion(prop, Hit(min(d_dome, d_rim), vec3(0.95, 0.94, 0.98), 0.10, 0.0));
    prop = opUnion(prop, Hit(d_straw, vec3(0.98, 0.36, 0.58), 0.22, 0.0));
  } else if (u_desk_prop_id == 5u) {
    vec3 mp = dp - vec3(0.0, 0.155, 0.0);
    mp.xz = rot2(-0.35) * mp.xz;
    float d_bezel = sdRoundBox(mp, vec3(0.155, 0.105, 0.022), 0.014);
    float d_stand = sdRoundBox(dp - vec3(0.0, 0.035, -0.01), vec3(0.038, 0.045, 0.026), 0.008);
    float d_base = sdRoundBox(dp - vec3(0.0, 0.008, 0.0), vec3(0.095, 0.012, 0.065), 0.008);
    prop = opUnion(prop, Hit(min(d_bezel, min(d_stand, d_base)), vec3(0.14, 0.16, 0.22), 0.24, 0.0));
    float d_scr = sdRoundBox(mp - vec3(0.0, 0.0, 0.028), vec3(0.132, 0.082, 0.010), 0.006);
    vec3 scr_col = vec3(0.05, 0.09, 0.15);
    float em = 0.0;
    if (shade) {
      float l1 = smoothstep(0.012, 0.004, abs(mp.y - 0.040)) * step(mp.x, 0.05) * step(-0.10, mp.x);
      float l2 = smoothstep(0.012, 0.004, abs(mp.y - 0.000)) * step(mp.x, 0.09) * step(-0.10, mp.x);
      float l3 = smoothstep(0.012, 0.004, abs(mp.y + 0.040)) * step(mp.x, 0.02) * step(-0.10, mp.x) * (0.65 + 0.35 * sin(t * 5.0));
      scr_col += vec3(0.28, 0.86, 1.0) * l1 + vec3(0.32, 0.96, 0.58) * l2 + vec3(1.0, 0.80, 0.28) * l3;
      em = (l1 + l2 + l3) * 0.95;
    }
    prop = opUnion(prop, Hit(d_scr, scr_col, 0.08, em));
  }
  return prop;
}

Hit mapMuyu(vec3 p, float t, bool shade) {
  Hit none = Hit(1e5, vec3(0.0), 0.5, 0.0);
  if (u_muyu_skin == 0u) return none;
  vec3 mp = p - vec3(1.18, -0.502, 0.44);
  if (length(mp) > 0.62) return none;

  vec3 body_col = vec3(0.46, 0.20, 0.10);
  vec3 cushion_col = vec3(0.76, 0.14, 0.16);
  vec3 accent_col = vec3(1.00, 0.80, 0.24);
  float body_rough = 0.28;
  float body_emit = u_muyu_hit * 0.30;
  if (shade) {
    if (u_muyu_skin == 2u) {
      body_col = vec3(0.99, 0.44, 0.68);
      cushion_col = vec3(0.98, 0.90, 0.95);
      accent_col = vec3(1.00, 0.34, 0.64);
      body_rough = 0.08;
      body_emit = 0.14 + u_muyu_hit * 0.55;
    } else if (u_muyu_skin == 3u) {
      body_col = vec3(0.14, 0.74, 0.48);
      cushion_col = vec3(0.10, 0.32, 0.22);
      accent_col = vec3(0.36, 0.96, 0.70);
      body_rough = 0.10;
      body_emit = 0.14 + u_muyu_hit * 0.55;
    } else if (u_muyu_skin == 4u) {
      body_col = vec3(1.00, 0.72, 0.14);
      cushion_col = vec3(0.10, 0.11, 0.17);
      accent_col = vec3(1.00, 0.86, 0.26);
      body_rough = 0.08;
      body_emit = 0.22 + u_muyu_hit * 0.78;
    }
  }

  float d_cush = min(
    sdCylinderY(mp - vec3(0.0, 0.026, 0.0), 0.185, 0.026),
    sdTorusXZ(mp - vec3(0.0, 0.030, 0.0), vec2(0.176, 0.024))
  );
  float d_trim = sdTorusXZ(mp - vec3(0.0, 0.052, 0.0), vec2(0.164, 0.009));
  Hit muyu = Hit(d_cush, cushion_col, 0.62, 0.0);
  muyu = opUnion(muyu, Hit(d_trim, accent_col, 0.16, 0.20 + u_muyu_hit * 0.48));

  float hit_sq = sin(u_muyu_hit * 3.14159) * 0.14;
  vec3 fp = mp - vec3(0.0, 0.172 - hit_sq * 0.08, 0.0);
  fp.xz = rot2(-0.22) * fp.xz;
  fp.y *= (1.0 + hit_sq);
  fp.xz /= (1.0 + hit_sq * 0.42);

  float d_bulb = sdEllipsoid(fp, vec3(0.178, 0.136, 0.154));
  float d_tail = sdEllipsoid(fp - vec3(0.0, 0.010, -0.142), vec3(0.072, 0.070, 0.068));
  float d_fish = smin(d_bulb, d_tail, 0.038);

  float d_slit = sdRoundBox(fp - vec3(0.0, -0.014, 0.122), vec3(0.128, 0.020, 0.100), 0.010);
  float d_hole_l = sdSphere(fp - vec3(-0.114, -0.014, 0.114), 0.034);
  float d_hole_r = sdSphere(fp - vec3( 0.114, -0.014, 0.114), 0.034);
  float d_cutout = min(d_slit, min(d_hole_l, d_hole_r));
  float d_carved = max(d_fish, -d_cutout);

  vec3 fish_col = body_col;
  if (shade) {
    if (u_muyu_skin == 1u) {
      float grain = sin(fp.y * 58.0 + sin(fp.x * 20.0) * 1.4) * 0.5 + 0.5;
      fish_col = mix(body_col * 0.84, body_col * 1.14, grain);
    }
    float in_cavity = smoothstep(0.026, -0.002, d_cutout);
    fish_col = mix(fish_col, body_col * 0.16, in_cavity * 0.90);
    float band = smoothstep(0.020, 0.004, abs(fp.y - 0.052)) * smoothstep(0.02, 0.09, fp.z);
    fish_col = mix(fish_col, accent_col, band * 0.68);
  }
  muyu = opUnion(muyu, Hit(d_carved, fish_col, body_rough, body_emit));

  float strike = pow(max(u_muyu_hit, 0.0001), 0.52) * step(0.001, u_muyu_hit);
  float idle_bob = sin(t * 2.4) * 0.05;
  float swing = mix(0.48 + idle_bob, -0.04, strike);
  vec3 hp_m = mp - vec3(0.28, 0.30, 0.02);
  hp_m.xy = rot2(swing) * hp_m.xy;
  float d_handle = sdCapsule(hp_m, vec3(0.04, 0.01, 0.0), vec3(-0.23, -0.02, 0.0), 0.015);
  float d_head = sdSphere(hp_m - vec3(-0.25, -0.022, 0.0), 0.048);
  vec3 handle_col = (u_muyu_skin == 4u) ? vec3(0.95, 0.78, 0.28) : vec3(0.58, 0.30, 0.16);
  vec3 tip_col = (u_muyu_skin == 2u) ? vec3(1.00, 0.90, 0.95) : vec3(0.98, 0.93, 0.82);
  muyu = opUnion(muyu, Hit(d_handle, handle_col, 0.36, 0.0));
  muyu = opUnion(muyu, Hit(d_head, tip_col, 0.45, strike * 0.28));

  if (u_muyu_hit > 0.02) {
    float prog = 1.0 - u_muyu_hit;
    float ring_r = mix(0.19, 0.32, prog);
    float d_ring = sdTorusXZ(mp - vec3(0.0, 0.014, 0.0), vec2(ring_r, 0.010 * u_muyu_hit + 0.003));
    muyu = opUnion(muyu, Hit(d_ring, accent_col, 0.10, 1.45 * u_muyu_hit));
  }
  return muyu;
}

Hit mapScene(vec3 p, bool shade) {
  float t = u_time;
  float mouse_click = max(u_mouse_left, u_mouse_right);
  float impact = max(mouse_click * 0.65, u_key_press);
  float pat_hop = sin(t * 14.0) * 0.024 * u_pat_energy;
  float breath = sin(t * 2.3) * 0.018 + pat_hop;
  float squash = impact * 0.042;

  float tp = clamp(u_trick_phase, 0.0, 1.0);
  float t_env = sin(tp * 3.14159265);
  float trick_hop = (u_trick_id == 1u) ? (t_env * 0.32) : ((u_trick_id == 2u) ? (t_env * 0.38) : 0.0);

  float blink_cycle = mod(t, 3.9);
  float blink = smoothstep(3.68, 3.77, blink_cycle) * (1.0 - smoothstep(3.77, 3.86, blink_cycle));

  vec3 base_led = (u_kb_theme == 1u || u_character == 1u || u_character == 6u || u_character == 15u)
    ? vec3(1.0, 0.48, 0.74)
    : (u_kb_theme == 2u || u_character == 13u ? vec3(0.68, 0.52, 1.0)
    : (u_kb_theme == 3u || u_character == 5u || u_character == 14u ? vec3(0.36, 0.90, 0.62)
    : vec3(0.28, 0.88, 1.0)));
  vec3 led_accent = mix(base_led, vec3(1.0, 0.80, 0.24), max(u_fever, mouse_click * 0.75));

  // 1. 3D Desk Surface
  vec3 desk_p = p - vec3(0.04, -0.58, 0.44);
  float d_desk = sdRoundBox(desk_p, vec3(1.44, 0.042, 0.54), 0.036);
  vec3 desk_col = vec3(0.86, 0.84, 0.80);
  if (shade) {
    if (u_desk_theme == 1u) desk_col = vec3(0.87, 0.85, 0.81);
    else if (u_desk_theme == 2u) desk_col = vec3(0.93, 0.73, 0.81);
    else if (u_desk_theme == 3u) desk_col = vec3(0.66, 0.46, 0.29);
    else if (u_desk_theme == 4u) desk_col = vec3(0.12, 0.14, 0.22);
    else if (u_character == 1u || u_character == 6u || u_character == 15u) desk_col = vec3(0.93, 0.74, 0.82);
    else if (u_character == 2u || u_character == 11u) desk_col = vec3(0.72, 0.84, 0.96);
    else if (u_character == 3u || u_character == 12u) desk_col = vec3(0.88, 0.80, 0.71);
    else if (u_character == 4u || u_character == 8u || u_character == 9u || u_character == 10u) desk_col = vec3(0.66, 0.46, 0.29);
    else if (u_character == 5u || u_character == 14u) desk_col = vec3(0.72, 0.84, 0.72);
    else if (u_character == 13u) desk_col = vec3(0.84, 0.78, 0.96);
    else if (u_character == 7u) desk_col = vec3(0.11, 0.13, 0.21);
  }
  Hit scene = Hit(d_desk, desk_col, 0.52, 0.0);

  scene = opUnion(scene, mapDeskProp(p, t, shade));
  scene = opUnion(scene, mapMuyu(p, t, shade));

  // 2. Wireless Mouse + Mousepad
  vec2 mouse_slide = vec2(u_look_xy.x * 0.13, -u_look_xy.y * 0.085);
  vec3 mouse_center = vec3(-0.78 + mouse_slide.x, -0.455, 0.51 + mouse_slide.y);

  float mp_sphere = length(p - vec3(-0.78, -0.47, 0.50)) - 0.52;
  if (mp_sphere < 0.14) {
    vec3 pad_p = p - vec3(-0.78, -0.525, 0.50);
    pad_p.xz = rot2(0.08) * pad_p.xz;
    float d_pad = sdRoundBox(pad_p, vec3(0.34, 0.014, 0.29), 0.012);
    vec3 pad_col = vec3(0.28, 0.31, 0.39);
    if (shade) {
      if (u_desk_theme == 2u || (u_desk_theme == 0u && (u_character == 1u || u_character == 6u || u_character == 15u)))
        pad_col = vec3(0.90, 0.52, 0.68);
      else if (u_desk_theme == 3u || (u_desk_theme == 0u && (u_character == 4u || u_character == 8u || u_character == 9u || u_character == 10u)))
        pad_col = vec3(0.32, 0.24, 0.18);
      else if (u_desk_theme == 4u || (u_desk_theme == 0u && u_character == 7u))
        pad_col = vec3(0.17, 0.21, 0.34);
      else if (u_desk_theme == 0u && (u_character == 2u || u_character == 11u))
        pad_col = vec3(0.44, 0.68, 0.94);
      else if (u_desk_theme == 0u && (u_character == 5u || u_character == 14u))
        pad_col = vec3(0.36, 0.60, 0.42);
      else if (u_desk_theme == 0u && u_character == 13u)
        pad_col = vec3(0.58, 0.46, 0.84);
      else if (u_desk_theme == 0u && u_character == 3u)
        pad_col = vec3(0.62, 0.48, 0.38);
    }
    scene = opUnion(scene, Hit(d_pad, pad_col, 0.60, 0.0));

    vec3 mp_loc = p - mouse_center;
    mp_loc.xz = rot2(0.10 - u_look_xy.x * 0.12) * mp_loc.xz;
    float front_mask = smoothstep(-0.015, 0.015, mp_loc.z);
    float btn_press = front_mask * ((mp_loc.x < 0.0) ? u_mouse_left : u_mouse_right);
    vec3 m_deformed = mp_loc + vec3(0.0, btn_press * 0.018, 0.0);
    float d_mshell = max(
      sdEllipsoid(m_deformed - vec3(0.0, -0.01, 0.0), vec3(0.135, 0.085, 0.195)),
      -mp_loc.y - 0.055
    );
    vec3 mouse_body_col = vec3(0.97, 0.97, 0.99);
    if (shade) {
      float v_seam = smoothstep(0.010, 0.002, abs(mp_loc.x)) * smoothstep(-0.01, 0.02, mp_loc.z);
      float h_seam = smoothstep(0.008, 0.002, abs(mp_loc.z + 0.008)) * smoothstep(0.01, 0.05, mp_loc.y);
      mouse_body_col = (u_character == 7u || u_kb_theme == 4u)
        ? vec3(0.20, 0.24, 0.34)
        : (u_kb_theme == 1u ? vec3(1.00, 0.93, 0.96) : vec3(0.97, 0.97, 0.99));
      vec3 btn_glow_col = (mp_loc.x < 0.0) ? led_accent : vec3(1.0, 0.50, 0.44);
      mouse_body_col = mix(mouse_body_col, btn_glow_col, btn_press * 0.72);
      mouse_body_col = mix(mouse_body_col, vec3(0.26, 0.28, 0.36), max(v_seam, h_seam) * 0.65);
    }
    scene = opUnion(scene, Hit(d_mshell, mouse_body_col, 0.18, btn_press * 0.45));

    vec3 wheel_p = mp_loc - vec3(0.0, 0.062 - mouse_click * 0.008, 0.075);
    float d_wheel = sdRoundBox(wheel_p, vec3(0.016, 0.022, 0.044), 0.012);
    vec3 wheel_col = mix(led_accent * 0.75, vec3(1.0, 0.80, 0.24), max(mouse_click, u_fever * 0.7));
    scene = opUnion(scene, Hit(d_wheel, wheel_col, 0.22, 0.25 + mouse_click * 0.95));

    float d_mled = sdEllipsoid(mp_loc - vec3(0.0, -0.036, 0.0), vec3(0.136, 0.012, 0.190));
    scene = opUnion(scene, Hit(d_mled, led_accent, 0.15, 0.55 + mouse_click * 0.65));
  } else {
    scene = opUnion(scene, Hit(mp_sphere, vec3(0.0), 0.5, 0.0));
  }

  // 3. 61-Key Mechanical Keyboard
  vec3 kb_origin = vec3(0.32, -0.455, 0.49);
  vec3 kb_p = p - kb_origin;
  kb_p.xz = rot2(-0.10) * kb_p.xz;
  kb_p.yz = rot2(0.28) * kb_p.yz;
  scene = opUnion(scene, mapKeyboard(kb_p, led_accent, shade));

  // 4. All 16 Sculpted 3D Pet Companions
  vec3 bp = p - vec3(-0.08, -0.05 + breath + trick_hop - squash * 0.50, -0.15);
  float yaw = u_look_xy.x * 0.40;
  float pitch = u_look_xy.y * 0.22;
  if (u_trick_id == 2u && tp > 0.001) {
    // 360-degree mid-air joyful barrel roll!
    bp.xy = rot2(tp * 6.2831853) * bp.xy;
  }
  bp.xz = rot2(yaw * 0.40) * bp.xz;

  vec3 hp = bp - vec3(0.0, 0.27, 0.04);
  hp.xz = rot2(yaw * 0.58) * hp.xz;
  hp.yz = rot2(pitch) * hp.yz;
  if (u_pat_energy > 0.001) {
    hp.xy = rot2(sin(t * 11.0) * 0.12 * u_pat_energy) * hp.xy;
  }
  hp.y /= (1.0 - squash * 0.50);
  hp.xz *= (1.0 - squash * 0.18);

  bool is_bunny = (u_character == 1u);
  bool is_puppy = (u_character == 2u);
  bool is_calico = (u_character == 3u);
  bool is_shiba = (u_character == 4u);
  bool is_panda = (u_character == 5u);
  bool is_fox = (u_character == 6u);
  bool is_bot = (u_character == 7u);
  bool is_capybara = (u_character == 8u);
  bool is_bear = (u_character == 9u);
  bool is_red_panda = (u_character == 10u);
  bool is_penguin = (u_character == 11u);
  bool is_lamb = (u_character == 12u);
  bool is_unicorn = (u_character == 13u);
  bool is_koala = (u_character == 14u);
  bool is_axolotl = (u_character == 15u);

  vec3 primary_col = vec3(0.97, 0.94, 0.90);
  vec3 secondary_col = vec3(0.98, 0.87, 0.84);
  vec3 ear_inner_col = vec3(0.98, 0.46, 0.62);
  vec3 blush_col = vec3(0.98, 0.38, 0.54);

  if (shade) {
    if (is_bunny) {
      primary_col = vec3(0.99, 0.91, 0.94);
      secondary_col = vec3(0.99, 0.86, 0.91);
      ear_inner_col = vec3(0.98, 0.40, 0.60);
      blush_col = vec3(0.99, 0.36, 0.56);
    } else if (is_puppy) {
      primary_col = vec3(0.96, 0.97, 0.99);
      secondary_col = vec3(0.90, 0.94, 0.99);
      ear_inner_col = vec3(0.96, 0.58, 0.72);
      blush_col = vec3(0.98, 0.42, 0.60);
    } else if (is_calico) {
      primary_col = vec3(0.98, 0.94, 0.89);
      secondary_col = vec3(0.92, 0.84, 0.76);
      ear_inner_col = vec3(0.98, 0.48, 0.60);
      blush_col = vec3(0.98, 0.40, 0.52);
    } else if (is_shiba) {
      primary_col = vec3(0.88, 0.48, 0.18);
      secondary_col = vec3(0.98, 0.93, 0.84);
      ear_inner_col = vec3(0.96, 0.62, 0.50);
      blush_col = vec3(0.96, 0.38, 0.36);
    } else if (is_panda) {
      primary_col = vec3(0.96, 0.96, 0.97);
      secondary_col = vec3(0.06, 0.07, 0.10);
      ear_inner_col = vec3(0.96, 0.48, 0.62);
      blush_col = vec3(0.98, 0.38, 0.56);
    } else if (is_fox) {
      primary_col = vec3(0.96, 0.48, 0.42);
      secondary_col = vec3(0.99, 0.95, 0.96);
      ear_inner_col = vec3(0.99, 0.72, 0.80);
      blush_col = vec3(0.98, 0.34, 0.50);
    } else if (is_bot) {
      primary_col = vec3(0.84, 0.90, 0.99);
      secondary_col = vec3(0.16, 0.21, 0.34);
      ear_inner_col = vec3(0.22, 0.92, 1.00);
      blush_col = vec3(0.76, 0.56, 1.00);
    } else if (is_capybara) {
      primary_col = vec3(0.60, 0.41, 0.25);
      secondary_col = vec3(0.38, 0.24, 0.15);
      ear_inner_col = vec3(0.34, 0.21, 0.14);
      blush_col = vec3(0.92, 0.46, 0.40);
    } else if (is_bear) {
      primary_col = vec3(0.84, 0.56, 0.24);
      secondary_col = vec3(0.98, 0.91, 0.76);
      ear_inner_col = vec3(0.97, 0.86, 0.68);
      blush_col = vec3(0.97, 0.44, 0.48);
    } else if (is_red_panda) {
      primary_col = vec3(0.86, 0.28, 0.12);
      secondary_col = vec3(0.14, 0.09, 0.09);
      ear_inner_col = vec3(0.99, 0.96, 0.93);
      blush_col = vec3(0.98, 0.44, 0.46);
    } else if (is_penguin) {
      primary_col = vec3(0.20, 0.34, 0.56);
      secondary_col = vec3(0.98, 0.99, 1.00);
      ear_inner_col = vec3(1.00, 0.68, 0.14);
      blush_col = vec3(1.00, 0.52, 0.64);
    } else if (is_lamb) {
      primary_col = vec3(0.99, 0.98, 0.96);
      secondary_col = vec3(0.96, 0.78, 0.66);
      ear_inner_col = vec3(0.99, 0.56, 0.68);
      blush_col = vec3(0.99, 0.42, 0.56);
    } else if (is_unicorn) {
      primary_col = vec3(0.87, 0.79, 1.00);
      secondary_col = vec3(1.00, 0.62, 0.86);
      ear_inner_col = vec3(1.00, 0.52, 0.78);
      blush_col = vec3(1.00, 0.42, 0.74);
    } else if (is_koala) {
      primary_col = vec3(0.58, 0.63, 0.73);
      secondary_col = vec3(0.97, 0.98, 1.00);
      ear_inner_col = vec3(0.98, 0.99, 1.00);
      blush_col = vec3(0.98, 0.46, 0.62);
    } else if (is_axolotl) {
      primary_col = vec3(1.00, 0.76, 0.85);
      secondary_col = vec3(0.99, 0.28, 0.54);
      ear_inner_col = vec3(0.99, 0.34, 0.58);
      blush_col = vec3(1.00, 0.28, 0.56);
    }
    primary_col = applyFurTheme(primary_col, u_fur_theme);
  }

  float d_torso = sdEllipsoid(bp - vec3(0.0, -0.22, -0.02), vec3(0.54, 0.44, 0.42));
  vec3 torso_col = primary_col;
  if (shade) {
    if (is_panda) {
      float band = smoothstep(-0.08, 0.02, bp.y + 0.14);
      torso_col = mix(primary_col, vec3(0.06, 0.07, 0.10), band * 0.95);
    } else if (is_penguin || is_koala) {
      float belly = smoothstep(0.36, 0.16, length((bp - vec3(0.0, -0.24, 0.24)) * vec3(0.95, 0.82, 1.0)));
      torso_col = mix(primary_col, vec3(0.98, 0.99, 1.00), belly * 0.95);
    } else if (is_red_panda) {
      float chest = smoothstep(0.34, 0.14, length(bp - vec3(0.0, -0.24, 0.26)));
      torso_col = mix(primary_col, vec3(0.14, 0.09, 0.09), chest * 0.92);
    }
  }
  Hit pet = Hit(d_torso, torso_col, (is_bot ? 0.22 : 0.36), 0.0);

  if (is_bot) {
    float d_head = sdRoundBox(hp, vec3(0.42, 0.32, 0.28), 0.15);
    pet = opSmoothUnion(pet, Hit(d_head, primary_col, 0.20, 0.0), 0.08);
    vec3 ear_p = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.57, 0.02, 0.0);
    pet = opUnion(pet, Hit(sdEllipsoid(ear_p, vec3(0.10, 0.17, 0.17)), secondary_col, 0.24, 0.0));
    vec3 bot_accent = (u_pat_energy > 0.1)
      ? vec3(1.0, 0.52, 0.80)
      : mix(vec3(0.32, 0.86, 1.0), vec3(1.0, 0.82, 0.24), u_fever);
    pet = opUnion(pet, Hit(sdEllipsoid(ear_p - vec3(0.065, 0.0, 0.0), vec3(0.045, 0.105, 0.105)), bot_accent, 0.14, 0.95));
    if (u_headwear_id == 0u || u_headwear_id == 1u || u_headwear_id == 5u) {
      float ant_sway = sin(t * 3.2) * 0.06 + u_look_xy.x * 0.08;
      pet = opUnion(pet, Hit(sdCapsule(hp, vec3(0.0, 0.44, 0.0), vec3(ant_sway, 0.65, 0.0), 0.024), secondary_col, 0.25, 0.0));
      pet = opUnion(pet, Hit(sdSphere(hp - vec3(ant_sway, 0.69, 0.0), 0.070), bot_accent, 0.10, 1.1));
    }
    pet = opUnion(pet, Hit(sdRoundBox(hp - vec3(0.0, 0.01, 0.36), vec3(0.35, 0.21, 0.08), 0.085), vec3(0.04, 0.06, 0.11), 0.05, 0.0));
    float eye_h = mix(0.072, 0.014, max(blink, u_pat_energy * 0.65));
    vec3 led_p = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.16, 0.04, 0.525);
    pet = opUnion(pet, Hit(sdEllipsoid(led_p, vec3(0.058, eye_h, 0.024)), bot_accent, 0.08, 1.45));
    float d_smile = sdCapsule(vec3(abs(hp.x), hp.y, hp.z), vec3(0.0, -0.095, 0.528), vec3(0.068, -0.068, 0.522), 0.016);
    pet = opUnion(pet, Hit(d_smile, bot_accent, 0.08, 1.25));
  } else {
    vec3 head_rad = is_axolotl
      ? vec3(0.59, 0.36, 0.43)
      : (is_puppy ? vec3(0.58, 0.41, 0.43)
      : (is_bunny ? vec3(0.49, 0.46, 0.44)
      : (is_penguin ? vec3(0.48, 0.43, 0.43)
      : (is_capybara ? vec3(0.50, 0.41, 0.52)
      : (is_fox ? vec3(0.51, 0.42, 0.44)
      : (is_unicorn ? vec3(0.48, 0.44, 0.46)
      : ((is_panda || is_bear || is_koala) ? vec3(0.56, 0.45, 0.46) : vec3(0.53, 0.44, 0.45))))))));
    float d_head = sdEllipsoid(hp, head_rad);

    if (is_capybara) {
      float d_snout = sdRoundBox(hp - vec3(0.0, -0.095, 0.32), vec3(0.165, 0.092, 0.125), 0.085);
      d_head = smin(d_head, d_snout, 0.09);
    } else if (is_fox) {
      float d_muz = sdEllipsoid(hp - vec3(0.0, -0.065, 0.37), vec3(0.145, 0.095, 0.175));
      d_head = smin(d_head, d_muz, 0.08);
    } else if (is_shiba || is_red_panda) {
      vec3 sc = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.34, -0.10, 0.18);
      d_head = smin(d_head, sdEllipsoid(sc, vec3(0.25, 0.175, 0.195)), 0.12);
    } else if (is_unicorn) {
      float d_pmuz = sdEllipsoid(hp - vec3(0.0, -0.080, 0.36), vec3(0.175, 0.115, 0.155));
      d_head = smin(d_head, d_pmuz, 0.09);
    } else if (is_penguin) {
      d_head = smin(d_head, sdEllipsoid(hp - vec3(0.0, -0.22, 0.02), vec3(0.48, 0.30, 0.42)), 0.14);
    } else if (!is_axolotl) {
      vec3 cheek_p = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.25, -0.08, 0.21);
      d_head = smin(d_head, sdEllipsoid(cheek_p, vec3(0.24, 0.175, 0.195)), 0.15);
    }

    vec3 head_col = primary_col;
    if (shade) {
      if (u_character == 0u) {
        float f_y = smoothstep(0.14, 0.24, hp.y) * smoothstep(0.40, 0.28, hp.y) * smoothstep(0.15, 0.36, hp.z);
        float st_c = smoothstep(0.032, 0.010, abs(hp.x));
        float st_s = smoothstep(0.030, 0.010, abs(abs(hp.x) - 0.105));
        head_col = mix(head_col, vec3(0.84, 0.62, 0.38), f_y * saturate(st_c + st_s) * 0.72);
      } else if (is_calico) {
        float caramel = smoothstep(0.40, 0.18, length(hp - vec3(-0.24, 0.22, 0.20)));
        float cocoa = smoothstep(0.36, 0.16, length(hp - vec3(0.30, 0.18, 0.16)));
        head_col = mix(head_col, vec3(0.90, 0.42, 0.12), caramel * 0.96);
        head_col = mix(head_col, vec3(0.18, 0.10, 0.09), cocoa * 0.95);
      } else if (is_shiba) {
        float mask_muzzle = smoothstep(0.02, -0.12, hp.y - 0.16 * hp.z + 0.05)
          + smoothstep(0.20, 0.38, hp.z) * smoothstep(0.08, -0.05, hp.y);
        float mask_brow = smoothstep(0.085, 0.036, length(vec3(abs(hp.x) - 0.165, hp.y - 0.165, hp.z - 0.39)));
        head_col = mix(head_col, vec3(0.99, 0.95, 0.89), saturate(mask_muzzle + mask_brow));
      } else if (is_panda) {
        vec3 pp = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.195, 0.03, 0.38);
        pp.xy = rot2(0.28) * pp.xy;
        float patch_m = smoothstep(0.155, 0.110, length(pp * vec3(0.90, 1.12, 0.85)));
        head_col = mix(head_col, vec3(0.05, 0.06, 0.09), patch_m * 0.97);
      } else if (is_fox) {
        float mask_cheeks = smoothstep(0.04, -0.10, hp.y - 0.12 * hp.z + 0.03);
        head_col = mix(head_col, vec3(0.99, 0.97, 0.97), saturate(mask_cheeks));
      } else if (is_capybara) {
        float snout_shade = smoothstep(0.26, 0.50, hp.z) * smoothstep(0.14, -0.06, hp.y);
        head_col = mix(head_col, vec3(0.38, 0.24, 0.15), snout_shade * 0.74);
      } else if (is_red_panda) {
        float rp_muzzle = smoothstep(0.02, -0.12, hp.y - 0.14 * hp.z + 0.04);
        float rp_brow = smoothstep(0.095, 0.040, length(vec3(abs(hp.x) - 0.17, hp.y - 0.16, hp.z - 0.39)));
        float rp_tear = smoothstep(0.080, 0.032, length((vec3(abs(hp.x) - 0.19, hp.y + 0.07, hp.z - 0.40)) * vec3(1.45, 0.65, 1.0)));
        head_col = mix(head_col, vec3(0.99, 0.96, 0.92), saturate(rp_muzzle + rp_brow));
        head_col = mix(head_col, vec3(0.18, 0.09, 0.08), rp_tear * 0.94);
      } else if (is_penguin) {
        float l_lobe = smoothstep(0.26, 0.20, length(hp - vec3(-0.14, 0.04, 0.34)));
        float r_lobe = smoothstep(0.26, 0.20, length(hp - vec3( 0.14, 0.04, 0.34)));
        float chin = smoothstep(0.30, 0.22, length((hp - vec3(0.0, -0.10, 0.34)) * vec3(0.85, 1.10, 0.90)));
        head_col = mix(head_col, vec3(0.98, 0.99, 1.00), saturate(l_lobe + r_lobe + chin));
      } else if (is_lamb) {
        float face_m = smoothstep(0.41, 0.27, length((hp - vec3(0.0, -0.05, 0.34)) * vec3(0.96, 1.06, 0.90)));
        head_col = mix(head_col, vec3(0.96, 0.78, 0.66), face_m * 0.96);
      }
      float blush_x = is_axolotl ? 0.325 : (is_puppy ? 0.310 : 0.285);
      float blush_d = length(vec3(abs(hp.x) - blush_x, hp.y + 0.055, hp.z - (is_capybara ? 0.40 : 0.37)));
      head_col = mix(head_col, blush_col, smoothstep(0.155, 0.028, blush_d) * saturate(0.72 + 0.24 * u_pat_energy));
    }
    pet = opSmoothUnion(pet, Hit(d_head, head_col, (is_lamb ? 0.42 : 0.35), 0.0), is_penguin ? 0.16 : 0.11);

    // Species-specific sculpted ears / gills / wool halo / unicorn horn / eucalyptus
    if (is_axolotl) {
      float gill_sway = sin(t * 3.0) * 0.05 + impact * 0.08;
      vec3 ax = vec3(abs(hp.x), hp.y, hp.z);
      float d_g1 = sdCapsule(ax, vec3(0.48, 0.20, 0.02), vec3(0.84, 0.35 + gill_sway, 0.04), 0.046);
      float d_g2 = sdCapsule(ax, vec3(0.51, 0.05, 0.02), vec3(0.89, 0.07 + gill_sway * 0.6, 0.04), 0.048);
      float d_g3 = sdCapsule(ax, vec3(0.48, -0.09, 0.02), vec3(0.82, -0.20 - gill_sway * 0.5, 0.04), 0.044);
      float d_fr1 = sdSphere(ax - vec3(0.68, 0.34 + gill_sway * 0.7, 0.03), 0.056);
      float d_fr2 = sdSphere(ax - vec3(0.73, 0.14 + gill_sway * 0.5, 0.03), 0.058);
      float d_fr3 = sdSphere(ax - vec3(0.69, -0.10 - gill_sway * 0.4, 0.03), 0.054);
      float d_gills = smin(min(d_g1, min(d_g2, d_g3)), min(d_fr1, min(d_fr2, d_fr3)), 0.028);
      pet = opSmoothUnion(pet, Hit(d_gills, secondary_col, 0.28, 0.14), 0.04);
    } else if (is_penguin) {
      float d_tuft = sdEllipsoid(hp - vec3(0.0, 0.43, 0.02), vec3(0.075, 0.065, 0.070));
      pet = opSmoothUnion(pet, Hit(d_tuft, primary_col, 0.32, 0.0), 0.04);
    } else if (is_bunny) {
      float ear_sway = sin(t * 2.6) * 0.05 + impact * 0.12 + u_pat_energy * 0.10;
      vec3 el = vec3(-hp.x, hp.y, hp.z) - vec3(0.21, 0.37, -0.02);
      el.xy = rot2(-0.18 - ear_sway) * el.xy;
      el.yz = rot2(-0.08) * el.yz;
      float d_el = smin(sdCapsule(el, vec3(0.0), vec3(0.04, 0.41, -0.04), 0.102),
        sdEllipsoid(el - vec3(0.04, 0.41, -0.04), vec3(0.102, 0.14, 0.082)), 0.06);
      float d_inl = sdCapsule(el - vec3(0.0, 0.01, 0.058), vec3(0.0, 0.03, 0.0), vec3(0.035, 0.33, -0.02), 0.060);
      vec3 er = vec3(hp.x, hp.y, hp.z) - vec3(0.21, 0.37, -0.02);
      er.xy = rot2(-0.22 - ear_sway * 0.8) * er.xy;
      float d_er = smin(sdCapsule(er, vec3(0.0), vec3(0.03, 0.22, 0.00), 0.102),
        sdCapsule(er, vec3(0.03, 0.22, 0.00), vec3(0.21, 0.13 - ear_sway * 0.14, 0.10), 0.098), 0.045);
      pet = opSmoothUnion(pet, Hit(min(d_el, d_er), primary_col, 0.34, 0.0), 0.07);
      pet = opUnion(pet, Hit(d_inl, ear_inner_col, 0.42, 0.0));
    } else if (is_puppy) {
      float ear_flap = sin(t * 2.5) * 0.08 + impact * 0.22 + u_pat_energy * 0.16;
      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.45, 0.08, -0.02);
      ep.xy = rot2(-0.35 + ear_flap) * ep.xy;
      float d_ear = smin(sdCapsule(ep, vec3(0.0), vec3(0.42, -0.23, 0.06), 0.125),
        sdEllipsoid(ep - vec3(0.44, -0.25, 0.07), vec3(0.17, 0.13, 0.11)), 0.11);
      pet = opSmoothUnion(pet, Hit(d_ear, primary_col, 0.34, 0.0), 0.08);
    } else if (is_panda || is_bear || is_koala) {
      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(is_koala ? 0.46 : 0.38, is_koala ? 0.26 : 0.36, -0.02);
      vec3 bear_ear_col = is_panda ? vec3(0.05, 0.06, 0.09) : primary_col;
      float ear_r = is_koala ? 0.245 : (is_bear ? 0.175 : 0.165);
      pet = opSmoothUnion(pet, Hit(sdEllipsoid(ep, vec3(ear_r, ear_r, 0.120)), bear_ear_col, 0.44, 0.0), 0.06);
      if (is_bear || is_koala) {
        float in_r = is_koala ? 0.175 : 0.105;
        float d_in = sdEllipsoid(ep - vec3(0.0, -0.01, 0.074), vec3(in_r, in_r, 0.058));
        if (is_koala) {
          d_in = smin(d_in, sdSphere(ep - vec3(0.12, -0.08, 0.05), 0.105), 0.04);
          d_in = smin(d_in, sdSphere(ep - vec3(0.08, 0.10, 0.04), 0.095), 0.04);
        }
        pet = opUnion(pet, Hit(d_in, ear_inner_col, 0.52, 0.0));
      }
      if (is_koala) {
        vec3 eu = hp - vec3(-0.46, 0.46, 0.08);
        eu.xy = rot2(0.45) * eu.xy;
        float d_eu = min(sdEllipsoid(eu, vec3(0.065, 0.110, 0.024)),
          sdEllipsoid(eu - vec3(0.075, -0.04, 0.02), vec3(0.052, 0.085, 0.022)));
        pet = opUnion(pet, Hit(d_eu, vec3(0.28, 0.72, 0.46), 0.36, 0.04));
      }
    } else if (is_fox || is_red_panda) {
      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.32, 0.30, 0.01);
      ep.xy = rot2(-0.40) * ep.xy;
      float d_ear = sdRoundCone(ep, is_fox ? 0.175 : 0.165, 0.028, is_red_panda ? 0.28 : 0.37);
      vec3 fox_ear_col = shade
        ? (is_red_panda
            ? mix(primary_col, vec3(0.99, 0.97, 0.95), smoothstep(0.08, 0.18, ep.y))
            : mix(primary_col, vec3(0.99, 0.97, 0.97), smoothstep(0.20, 0.33, ep.y)))
        : primary_col;
      pet = opSmoothUnion(pet, Hit(d_ear, fox_ear_col, 0.35, 0.0), 0.07);
      pet = opUnion(pet, Hit(sdRoundCone(ep - vec3(0.0, 0.02, 0.080), 0.095, 0.016, is_fox ? 0.25 : 0.21),
        is_red_panda ? vec3(0.22, 0.13, 0.11) : ear_inner_col, 0.44, 0.0));
    } else if (is_capybara) {
      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.34, 0.33, -0.14);
      ep.xy = rot2(-0.35) * ep.xy;
      pet = opSmoothUnion(pet, Hit(sdEllipsoid(ep, vec3(0.095, 0.105, 0.072)), primary_col, 0.42, 0.0), 0.05);
      pet = opUnion(pet, Hit(sdEllipsoid(ep - vec3(0.0, -0.01, 0.044), vec3(0.056, 0.062, 0.035)), ear_inner_col, 0.48, 0.0));
    } else if (is_lamb) {
      float d_wool = sdSphere(hp - vec3(0.0, 0.42, 0.10), 0.190);
      d_wool = smin(d_wool, sdSphere(vec3(abs(hp.x), hp.y, hp.z) - vec3(0.22, 0.36, 0.06), 0.170), 0.05);
      d_wool = smin(d_wool, sdSphere(vec3(abs(hp.x), hp.y, hp.z) - vec3(0.36, 0.22, 0.00), 0.155), 0.05);
      d_wool = smin(d_wool, sdSphere(vec3(abs(hp.x), hp.y, hp.z) - vec3(0.40, 0.04, -0.02), 0.145), 0.05);
      pet = opSmoothUnion(pet, Hit(d_wool, primary_col, 0.58, 0.0), 0.05);
      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.46, 0.06, 0.02);
      ep.xy = rot2(-0.48) * ep.xy;
      pet = opSmoothUnion(pet, Hit(sdEllipsoid(ep - vec3(0.13, -0.04, 0.0), vec3(0.175, 0.082, 0.068)), primary_col, 0.42, 0.0), 0.05);
      pet = opUnion(pet, Hit(sdEllipsoid(ep - vec3(0.13, -0.05, 0.044), vec3(0.115, 0.044, 0.032)), ear_inner_col, 0.46, 0.0));
    } else if (is_unicorn) {
      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.30, 0.32, 0.00);
      ep.xy = rot2(-0.34) * ep.xy;
      pet = opSmoothUnion(pet, Hit(sdRoundCone(ep, 0.120, 0.026, 0.25), primary_col, 0.34, 0.0), 0.06);
      pet = opUnion(pet, Hit(sdRoundCone(ep - vec3(0.0, 0.02, 0.065), 0.064, 0.014, 0.16), ear_inner_col, 0.42, 0.0));
      vec3 hnp = hp - vec3(0.0, 0.36, 0.23);
      hnp.yz = rot2(-0.34) * hnp.yz;
      float spiral = sin(atan(hnp.z, hnp.x) * 2.0 + hnp.y * 30.0) * 0.010;
      float d_horn = sdRoundCone(hnp, 0.082, 0.014, 0.42) - spiral;
      vec3 horn_col = shade ? mix(vec3(1.00, 0.78, 0.26), vec3(1.00, 0.96, 0.78), smoothstep(0.0, 0.42, hnp.y)) : vec3(1.00, 0.82, 0.36);
      pet = opUnion(pet, Hit(d_horn, horn_col, 0.08, 0.42));
      float d_mane1 = smin(sdSphere(hp - vec3(-0.16, 0.36, 0.20), 0.125), sdSphere(hp - vec3(-0.32, 0.24, 0.16), 0.115), 0.04);
      pet = opSmoothUnion(pet, Hit(d_mane1, vec3(1.00, 0.54, 0.82), 0.36, 0.10), 0.04);
      pet = opSmoothUnion(pet, Hit(sdSphere(hp - vec3(0.16, 0.34, 0.18), 0.105), vec3(0.54, 0.88, 1.00), 0.36, 0.10), 0.04);
      pet = opSmoothUnion(pet, Hit(sdSphere(hp - vec3(-0.38, 0.08, 0.14), 0.110), vec3(1.00, 0.84, 0.44), 0.36, 0.10), 0.04);
    } else {
      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.31, 0.28, 0.02);
      ep.xy = rot2(-0.36) * ep.xy;
      float ear_h = is_shiba ? 0.25 : 0.22;
      vec3 outer_ear_col = primary_col;
      if (shade && is_calico) {
        outer_ear_col = (hp.x < 0.0) ? vec3(0.90, 0.42, 0.12) : vec3(0.18, 0.10, 0.09);
      }
      pet = opSmoothUnion(pet, Hit(sdRoundCone(ep, 0.14, 0.04, ear_h), outer_ear_col, 0.36, 0.0), 0.07);
      pet = opUnion(pet, Hit(sdRoundCone(ep - vec3(0.0, 0.02, 0.072), 0.082, 0.022, ear_h * 0.72), ear_inner_col, 0.44, 0.0));
    }

    // Species-distinct glossy eyes
    float eye_x = is_axolotl ? 0.245 : (is_koala ? 0.225 : (is_capybara ? 0.215 : (is_puppy ? 0.210 : 0.195)));
    float eye_y = is_capybara ? 0.115 : (is_axolotl ? 0.055 : (is_koala ? 0.025 : 0.040));
    float eye_z = is_capybara ? 0.430 : (is_axolotl ? 0.390 : 0.402);
    vec3 eye_p = vec3(abs(hp.x), hp.y, hp.z) - vec3(eye_x, eye_y, eye_z);
    if (is_fox) {
      eye_p.xy = rot2(-0.22) * eye_p.xy;
    }
    float base_squint = is_capybara ? 0.62 : 0.0;
    float happy_squint = max(blink, max(u_pat_energy * 0.78, base_squint));
    float eye_ry = mix(is_puppy ? 0.082 : 0.074, 0.016, happy_squint);
    float d_eye = sdEllipsoid(eye_p, vec3(is_capybara ? 0.078 : 0.066, eye_ry, 0.052));
    vec3 eye_col = vec3(0.04, 0.04, 0.06);
    float eye_em = 0.0;
    if (shade) {
      if (is_puppy) eye_col = vec3(0.12, 0.54, 0.98);
      else if (is_fox || is_unicorn) eye_col = vec3(0.46, 0.20, 0.64);
      else if (is_bunny) eye_col = vec3(0.24, 0.13, 0.18);
      float spec1 = smoothstep(0.024, 0.009, length(eye_p - vec3(-0.022, 0.026, 0.044)));
      float spec2 = smoothstep(0.013, 0.005, length(eye_p - vec3(0.020, -0.018, 0.045)));
      float sparkle = saturate(spec1 + spec2 * 0.85) * (1.0 - happy_squint);
      eye_col = mix(eye_col, vec3(1.0), sparkle);
      eye_em = sparkle * 0.65;
    }
    pet = opUnion(pet, Hit(d_eye, eye_col, 0.03, eye_em));

    // Character-specific beak / snout / nose / mouth
    if (is_penguin) {
      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.038, 0.465), vec3(0.098, 0.052, 0.092)), vec3(1.00, 0.64, 0.10), 0.12, 0.0));
    } else if (is_capybara) {
      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.022, 0.515), vec3(0.068, 0.032, 0.034)), vec3(0.14, 0.09, 0.07), 0.14, 0.0));
      vec3 mp = vec3(abs(hp.x), hp.y, hp.z);
      float d_m = min(sdCapsule(mp, vec3(0.0, -0.054, 0.510), vec3(0.0, -0.112, 0.506), 0.012),
        sdCapsule(mp, vec3(0.0, -0.112, 0.506), vec3(0.064, -0.128, 0.498), 0.012));
      pet = opUnion(pet, Hit(d_m, vec3(0.16, 0.10, 0.08), 0.28, 0.0));
    } else if (is_koala) {
      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.012, 0.462), vec3(0.078, 0.110, 0.056)), vec3(0.09, 0.10, 0.13), 0.26, 0.0));
      vec3 mp = vec3(abs(hp.x), hp.y, hp.z);
      pet = opUnion(pet, Hit(sdCapsule(mp, vec3(0.0, -0.122, 0.442), vec3(0.058, -0.134, 0.432), 0.012), vec3(0.18, 0.18, 0.22), 0.30, 0.0));
    } else if (is_axolotl) {
      vec3 mp = vec3(abs(hp.x), hp.y, hp.z);
      float d_m = min(sdCapsule(mp, vec3(0.0, -0.068, 0.436), vec3(0.110, -0.044, 0.418), 0.013),
        sdCapsule(mp, vec3(0.110, -0.044, 0.418), vec3(0.168, -0.008, 0.398), 0.012));
      pet = opUnion(pet, Hit(d_m, vec3(0.42, 0.14, 0.26), 0.24, 0.0));
    } else if (is_bear) {
      pet = opSmoothUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.062, 0.428), vec3(0.162, 0.116, 0.122)), vec3(0.98, 0.91, 0.76), 0.40, 0.0), 0.05);
      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.014, 0.535), vec3(0.052, 0.036, 0.038)), vec3(0.16, 0.09, 0.07), 0.10, 0.0));
      vec3 mp = vec3(abs(hp.x), hp.y, hp.z);
      pet = opUnion(pet, Hit(sdCapsule(mp, vec3(0.0, -0.054, 0.532), vec3(0.048, -0.084, 0.522), 0.012), vec3(0.20, 0.12, 0.10), 0.28, 0.0));
    } else if (is_unicorn) {
      vec3 up_m = vec3(abs(hp.x), hp.y, hp.z);
      float d_un = min(sdSphere(up_m - vec3(0.044, -0.038, 0.498), 0.015),
        sdCapsule(up_m, vec3(0.0, -0.098, 0.498), vec3(0.066, -0.082, 0.484), 0.011));
      pet = opUnion(pet, Hit(d_un, vec3(0.54, 0.30, 0.58), 0.26, 0.0));
    } else if (is_lamb) {
      vec3 mp = vec3(abs(hp.x), hp.y, hp.z);
      float d_v = min(sdCapsule(mp, vec3(0.0, -0.032, 0.448), vec3(0.026, -0.010, 0.446), 0.012),
        min(sdCapsule(mp, vec3(0.0, -0.032, 0.448), vec3(0.0, -0.072, 0.446), 0.011),
            sdCapsule(mp, vec3(0.0, -0.072, 0.446), vec3(0.044, -0.088, 0.438), 0.011)));
      pet = opUnion(pet, Hit(d_v, vec3(0.56, 0.28, 0.30), 0.28, 0.0));
    } else if (is_shiba) {
      pet = opSmoothUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.06, 0.41), vec3(0.13, 0.09, 0.11)), vec3(0.98, 0.94, 0.87), 0.36, 0.0), 0.06);
      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.01, 0.50), vec3(0.046, 0.032, 0.035)), vec3(0.08, 0.07, 0.08), 0.08, 0.0));
      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.13, 0.48), vec3(0.040, 0.050, 0.026)), vec3(1.0, 0.44, 0.56), 0.22, 0.0));
    } else {
      vec3 nose_col = (is_panda || is_red_panda) ? vec3(0.08, 0.08, 0.12)
        : (is_fox ? vec3(0.28, 0.16, 0.22) : vec3(0.98, 0.42, 0.58));
      float nose_z = is_fox ? 0.520 : 0.450;
      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.018, nose_z), vec3(0.036, 0.024, 0.026)), nose_col, 0.14, 0.0));
      vec3 mp_m = vec3(abs(hp.x), hp.y, hp.z);
      float d_mouth = sdCapsule(mp_m, vec3(0.0, -0.056, nose_z - 0.004), vec3(0.042, -0.082, nose_z - 0.012), 0.012);
      d_mouth = min(d_mouth, sdCapsule(mp_m, vec3(0.042, -0.082, nose_z - 0.012), vec3(0.080, -0.054, nose_z - 0.024), 0.012));
      pet = opUnion(pet, Hit(d_mouth, vec3(0.24, 0.16, 0.19), 0.28, 0.0));
    }
  }

  pet = opUnion(pet, mapHeadwear(hp, t, shade));

  // 5. Articulated 3D Paws: Left Paw on Mouse, Right Paw Aiming at Active Key
  vec3 paw_col = (is_shiba || is_panda || is_fox || is_red_panda || is_capybara) ? secondary_col : primary_col;

  float lr_shift = (u_mouse_right - u_mouse_left) * 0.028;
  vec3 mouse_shoulder = vec3(-0.44, -0.14 + trick_hop * 0.65, 0.05);
  vec3 mouse_hand = mouse_center + vec3(0.02 + lr_shift, 0.105 - mouse_click * 0.024 + trick_hop * 0.45, -0.05);
  float d_mpaw = sdCapsule(p, mouse_shoulder, mouse_hand, is_penguin ? 0.085 : 0.108);
  pet = opSmoothUnion(pet, Hit(d_mpaw, paw_col, (is_bot ? 0.22 : 0.35), 0.0), 0.06);

  vec3 k_local = vec3(
    u_key_target_xz.x,
    mix(0.285, 0.148, u_key_press) + trick_hop * 0.45,
    u_key_target_xz.y - mix(0.055, 0.0, u_key_press)
  );
  k_local.yz = rot2(-0.28) * k_local.yz;
  k_local.xz = rot2(0.10) * k_local.xz;
  vec3 kb_hand = kb_origin + k_local;

  vec3 kb_shoulder = vec3(0.28, -0.14 + trick_hop * 0.65, 0.05);
  float d_kpaw = sdCapsule(p, kb_shoulder, kb_hand, is_penguin ? 0.085 : 0.105);
  pet = opSmoothUnion(pet, Hit(d_kpaw, paw_col, (is_bot ? 0.22 : 0.35), 0.0), 0.06);

  if (!is_bot && !is_penguin) {
    float d_kpad = sdSphere(p - (kb_hand + vec3(0.0, -0.030, 0.082)), 0.038);
    pet = opUnion(pet, Hit(d_kpad, ear_inner_col, 0.32, 0.0));
  }

  return opUnion(scene, pet);
}

vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(0.0024, -0.0024);
  return normalize(
    e.xyy * mapScene(p + e.xyy, false).d +
    e.yyx * mapScene(p + e.yyx, false).d +
    e.yxy * mapScene(p + e.yxy, false).d +
    e.xxx * mapScene(p + e.xxx, false).d
  );
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 3; i++) {
    float h = 0.035 + 0.13 * float(i);
    float d = mapScene(pos + h * nor, false).d;
    occ += (h - d) * sca;
    sca *= 0.70;
  }
  return clamp(1.0 - 2.1 * occ, 0.20, 1.0);
}

float calcSoftShadow(vec3 ro, vec3 rd) {
  float res = 1.0;
  float t = 0.045;
  for (int i = 0; i < 12; i++) {
    float h = mapScene(ro + rd * t, false).d;
    res = min(res, 6.2 * h / t);
    t += clamp(h, 0.028, 0.22);
    if (res < 0.04 || t > 2.2) break;
  }
  return clamp(res, 0.30, 1.0);
}

void main() {
  vec2 res = max(u_resolution, vec2(1.0));
  float scale_ref = max(min(res.x, res.y), res.x * 0.56);
  vec2 p = (2.0 * gl_FragCoord.xy - res) / scale_ref;

  vec3 ta = vec3(-0.04, 0.00, 0.14);
  vec3 cam_off = vec3(0.02, 0.70, 3.08);
  cam_off.xz = rot2(u_turn_angle) * cam_off.xz;
  vec3 ro = ta + cam_off;

  vec3 ww = normalize(ta - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 vv = cross(uu, ww);
  vec3 rd = normalize(p.x * uu + p.y * vv + 2.04 * ww);

  vec3 inv_rd = 1.0 / vec3(
    abs(rd.x) < 1e-5 ? 1e-5 : rd.x,
    abs(rd.y) < 1e-5 ? 1e-5 : rd.y,
    abs(rd.z) < 1e-5 ? 1e-5 : rd.z
  );
  vec2 box_hit = intersectAABB(ro, inv_rd, vec3(-1.68, -0.76, -1.05), vec3(1.78, 1.48, 1.25));
  if (box_hit.y < max(box_hit.x, 0.0)) {
    fragColor = vec4(0.0);
    return;
  }

  float t = max(box_hit.x - 0.02, 0.0);
  float t_end = min(box_hit.y + 0.02, 7.2);
  float min_d = 1e6;
  bool hit = false;
  for (int i = 0; i < 48; i++) {
    vec3 pos = ro + rd * t;
    float d = mapScene(pos, false).d;
    min_d = min(min_d, d);
    if (d < 0.0022) {
      hit = true;
      break;
    }
    t += d;
    if (t > t_end) break;
  }

  if (!hit) {
    float halo = smoothstep(0.055, 0.0, min_d) * 0.10;
    fragColor = vec4(vec3(0.04, 0.05, 0.09) * halo, halo);
    return;
  }

  vec3 pos = ro + rd * t;
  Hit h = mapScene(pos, true);
  vec3 nor = calcNormal(pos);
  vec3 view_dir = -rd;

  vec3 key_dir = normalize(vec3(0.55, 0.88, 0.72));
  vec3 fill_dir = normalize(vec3(-0.70, 0.35, 0.50));
  float ao = calcAO(pos, nor);
  float shadow = calcSoftShadow(pos + nor * 0.010, key_dir);

  float ndl = max(dot(nor, key_dir), 0.0);
  float wrap_diff = clamp((dot(nor, key_dir) + 0.34) / 1.34, 0.0, 1.0);
  float fill = max(dot(nor, fill_dir), 0.0) * 0.25;
  float sky = (0.5 + 0.5 * nor.y) * 0.26;

  vec3 half_vec = normalize(key_dir + view_dir);
  float shininess = mix(96.0, 14.0, clamp(h.roughness, 0.0, 1.0));
  float spec = pow(max(dot(nor, half_vec), 0.0), shininess) * mix(0.62, 0.12, h.roughness) * shadow;

  float fresnel = pow(clamp(1.0 - max(dot(nor, view_dir), 0.0), 0.0, 1.0), 3.0);
  vec3 rim_col = mix(
    mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.62, 0.82), u_pat_energy),
    vec3(1.0, 0.82, 0.28),
    u_fever
  );
  float rim_strength = mix(0.24, 0.78, max(u_fever, u_pat_energy * 0.70));

  vec3 lit = h.albedo * (
    vec3(0.96, 0.93, 0.89) * wrap_diff * (0.42 + 0.58 * shadow) +
    vec3(0.78, 0.85, 1.00) * (fill + sky) * ao
  );
  lit += vec3(1.0, 0.98, 0.96) * spec * (0.5 + 0.5 * ndl);
  lit += rim_col * fresnel * rim_strength * ao;
  lit += h.albedo * h.emissive;

  lit *= 1.18;
  lit = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);
  lit = pow(clamp(lit, 0.0, 1.0), vec3(0.92));

  fragColor = vec4(lit, 1.0);
}
