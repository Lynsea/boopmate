(function () {
  "use strict";

  var ASSETS = {"sfx_thock0": "/_a/key-creamythock-0.6d20ef567e.wav", "sfx_thock1": "/_a/key-creamythock-1.cbb7440deb.wav", "sfx_kalimba": "/_a/key-kalimba-1.a27ecd14b6.wav", "sfx_muyu_gold": "/_a/muyu-gold.2d55e45734.wav", "sfx_purr": "/_a/pet-purr.f3b7cd318a.wav", "sfx_chirp": "/_a/pet-chirp.379a1e00af.wav", "pet_cat": "/_a/pet-cat.e8e98c8603.png", "pet_bunny": "/_a/pet-bunny.2d1c68a76b.png", "pet_puppy": "/_a/pet-puppy.1d41c415c5.png", "pet_calico": "/_a/pet-calico.255a5a31a1.png", "pet_capybara": "/_a/pet-capybara.3dd32e482c.png", "pet_bear": "/_a/pet-bear.6f3b1c52e0.png", "pet_koala": "/_a/pet-koala.d9bc3f41c4.png", "pet_shiba": "/_a/pet-shiba.8b873cdf69.png", "pet_panda": "/_a/pet-panda.f605933597.png", "pet_fox": "/_a/pet-fox.2fe6f24af8.png", "pet_cyberbot": "/_a/pet-cyberbot.3ae85e58b0.png", "pet_redpanda": "/_a/pet-redpanda.e1d6a745da.png", "pet_penguin": "/_a/pet-penguin.c58e23e9d0.png", "pet_lamb": "/_a/pet-lamb.45ab84046c.png", "pet_unicorn": "/_a/pet-unicorn.2885ea5557.png", "pet_axolotl": "/_a/pet-axolotl.5a5f515b75.png"};
  var FRAG_SRC = "#version 300 es\nprecision highp float;\nprecision highp int;\n\nuniform vec2 u_resolution;\nuniform float u_time;\nuniform float u_fever;\nuniform vec2 u_look_xy;\nuniform float u_mouse_left;\nuniform float u_mouse_right;\nuniform vec2 u_key_target_xz;\nuniform float u_key_press;\nuniform uint u_last_key_idx;\nuniform uint u_keys_lo;\nuniform uint u_keys_hi;\nuniform uint u_character;\nuniform uint u_headwear_id;\nuniform uint u_desk_prop_id;\nuniform uint u_fur_theme;\nuniform uint u_kb_theme;\nuniform uint u_desk_theme;\nuniform float u_pat_energy;\nuniform uint u_muyu_skin;\nuniform float u_muyu_hit;\nuniform float u_turn_angle;\nuniform uint u_trick_id;\nuniform float u_trick_phase;\n\nout vec4 fragColor;\n\nconst uint KEY_GLYPH[61] = uint[61](\n  0x79a7u, 0x2c97u, 0x73e7u, 0x73cfu, 0x5bc9u, 0x79cfu, 0x79efu, 0x7292u, 0x7befu, 0x7bcfu,\n  0x7b6fu, 0x01c0u, 0x0e38u, 0x05d0u, 0x17d9u, 0x7b79u, 0x5bfdu, 0x79a7u, 0x6badu, 0x7492u,\n  0x5a92u, 0x5b6fu, 0x7497u, 0x7b6fu, 0x7be4u, 0x6926u, 0x324bu, 0x4889u, 0x2e87u, 0x2bedu,\n  0x79cfu, 0x6b6eu, 0x79a4u, 0x796fu, 0x5bedu, 0x126fu, 0x5badu, 0x4927u, 0x2094u, 0x2400u,\n  0x13d0u, 0x2f6fu, 0x72a7u, 0x5aadu, 0x7927u, 0x5b6au, 0x6baeu, 0x7b6du, 0x5fedu, 0x0014u,\n  0x0002u, 0x12a4u, 0x2f6fu, 0x2a00u, 0x64c0u, 0x5ebdu, 0x01c0u, 0x5ebdu, 0x17d9u, 0x25d0u,\n  0x4df4u\n);\n\nfloat saturate(float x) {\n  return clamp(x, 0.0, 1.0);\n}\n\nmat2 rot2(float a) {\n  float c = cos(a);\n  float s = sin(a);\n  return mat2(c, -s, s, c);\n}\n\nfloat smin(float a, float b, float k) {\n  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);\n  return mix(b, a, h) - k * h * (1.0 - h);\n}\n\nfloat sdSphere(vec3 p, float r) {\n  return length(p) - r;\n}\n\nfloat sdEllipsoid(vec3 p, vec3 r) {\n  float k0 = length(p / r);\n  float k1 = length(p / (r * r));\n  return k0 * (k0 - 1.0) / max(k1, 1e-5);\n}\n\nfloat sdRoundBox(vec3 p, vec3 b, float r) {\n  vec3 q = abs(p) - b;\n  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;\n}\n\nfloat sdCapsule(vec3 p, vec3 a, vec3 b, float r) {\n  vec3 pa = p - a, ba = b - a;\n  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);\n  return length(pa - ba * h) - r;\n}\n\nfloat sdTorusXZ(vec3 p, vec2 t) {\n  vec2 q = vec2(length(p.xz) - t.x, p.y);\n  return length(q) - t.y;\n}\n\nfloat sdTorusXY(vec3 p, vec2 t) {\n  vec2 q = vec2(length(p.xy) - t.x, p.z);\n  return length(q) - t.y;\n}\n\nfloat sdCylinderY(vec3 p, float r, float h) {\n  vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);\n  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));\n}\n\nfloat sdRoundCone(vec3 p, float r1, float r2, float h) {\n  vec2 q = vec2(length(p.xz), p.y);\n  float b = (r1 - r2) / h;\n  float a = sqrt(max(1.0 - b * b, 1e-5));\n  float k = dot(q, vec2(-b, a));\n  if (k < 0.0) return length(q) - r1;\n  if (k > a * h) return length(q - vec2(0.0, h)) - r2;\n  return dot(q, vec2(a, b)) - r1;\n}\n\nvec2 intersectAABB(vec3 ro, vec3 inv_rd, vec3 bmin, vec3 bmax) {\n  vec3 t0 = (bmin - ro) * inv_rd;\n  vec3 t1 = (bmax - ro) * inv_rd;\n  vec3 tsmall = min(t0, t1);\n  vec3 tbig = max(t0, t1);\n  float t_near = max(max(tsmall.x, tsmall.y), tsmall.z);\n  float t_far = min(min(tbig.x, tbig.y), tbig.z);\n  return vec2(t_near, t_far);\n}\n\nstruct Hit {\n  float d;\n  vec3 albedo;\n  float roughness;\n  float emissive;\n};\n\nHit opUnion(Hit a, Hit b) {\n  if (a.d < b.d) return a;\n  return b;\n}\n\nHit opSmoothUnion(Hit a, Hit b, float k) {\n  float h = clamp(0.5 + 0.5 * (b.d - a.d) / k, 0.0, 1.0);\n  Hit outHit;\n  outHit.d = mix(b.d, a.d, h) - k * h * (1.0 - h);\n  outHit.albedo = mix(b.albedo, a.albedo, h);\n  outHit.roughness = mix(b.roughness, a.roughness, h);\n  outHit.emissive = mix(b.emissive, a.emissive, h);\n  return outHit;\n}\n\nbool isKeyDown(uint idx) {\n  if (idx < 32u) {\n    return ((u_keys_lo >> idx) & 1u) != 0u;\n  }\n  return ((u_keys_hi >> (idx - 32u)) & 1u) != 0u;\n}\n\nfloat sampleKeyGlyph(uint key_idx, vec2 local_xz, float half_w) {\n  if (key_idx == 56u) {\n    float bar = smoothstep(0.105, 0.095, abs(local_xz.x))\n              * smoothstep(0.0085, 0.004, abs(local_xz.y));\n    return bar * 0.72;\n  }\n  float leg_hx = min(half_w * 0.58, 0.022);\n  float leg_hz = 0.025;\n  float gx = (local_xz.x / leg_hx) * 0.5 + 0.5;\n  float gz = (local_xz.y / leg_hz) * 0.5 + 0.5;\n  if (gx < 0.0 || gx >= 1.0 || gz < 0.0 || gz >= 1.0) {\n    if ((key_idx == 32u || key_idx == 35u)\n        && abs(local_xz.x) < 0.015\n        && abs(local_xz.y - 0.030) < 0.0038) {\n      return 0.85;\n    }\n    return 0.0;\n  }\n  float fx = gx * 3.0;\n  float fz = gz * 5.0;\n  int col = clamp(int(floor(fx)), 0, 2);\n  int row = clamp(int(floor(fz)), 0, 4);\n  uint bit = uint(14 - (row * 3 + col));\n  if (((KEY_GLYPH[key_idx] >> bit) & 1u) == 0u) {\n    return 0.0;\n  }\n  vec2 fcell = fract(vec2(fx, fz)) - 0.5;\n  return smoothstep(0.50, 0.34, max(abs(fcell.x), abs(fcell.y)));\n}\n\nvec3 applyFurTheme(vec3 base_col, uint fur_theme) {\n  if (fur_theme == 0u) return base_col;\n  vec3 target = base_col;\n  if (fur_theme == 1u) target = vec3(1.00, 0.82, 0.88);\n  else if (fur_theme == 2u) target = vec3(0.87, 0.80, 1.00);\n  else if (fur_theme == 3u) target = vec3(0.79, 0.91, 0.78);\n  else if (fur_theme == 4u) target = vec3(1.00, 0.82, 0.70);\n  else if (fur_theme == 5u) target = vec3(1.00, 0.90, 0.65);\n  else if (fur_theme == 6u) target = vec3(0.78, 0.90, 1.00);\n  else if (fur_theme == 7u) target = vec3(0.20, 0.22, 0.32);\n  return mix(base_col, target, (fur_theme == 7u) ? 0.86 : 0.76);\n}\n\nHit mapKeyboard(vec3 kb_p, vec3 led_accent, bool shade) {\n  float kb_sphere = length(kb_p) - 0.88;\n  if (kb_sphere > 0.14) {\n    return Hit(kb_sphere, vec3(0.0), 0.3, 0.0);\n  }\n\n  float d_kb = sdRoundBox(kb_p, vec3(0.765, 0.046, 0.308), 0.026);\n  vec3 kb_case_col = vec3(0.86, 0.87, 0.92);\n  if (shade) {\n    if (u_kb_theme == 1u) kb_case_col = vec3(0.98, 0.74, 0.83);\n    else if (u_kb_theme == 2u) kb_case_col = vec3(0.68, 0.62, 0.94);\n    else if (u_kb_theme == 3u) kb_case_col = vec3(0.42, 0.64, 0.48);\n    else if (u_kb_theme == 4u || u_character == 7u) kb_case_col = vec3(0.12, 0.15, 0.24);\n    else if (u_character == 1u || u_character == 6u || u_character == 15u) kb_case_col = vec3(0.96, 0.82, 0.87);\n    else if (u_character == 2u || u_character == 11u) kb_case_col = vec3(0.72, 0.85, 0.99);\n    else if (u_character == 13u) kb_case_col = vec3(0.78, 0.72, 0.96);\n    else if (u_character == 4u || u_character == 8u || u_character == 9u || u_character == 10u) kb_case_col = vec3(0.46, 0.32, 0.22);\n    else if (u_character == 5u || u_character == 14u) kb_case_col = vec3(0.54, 0.70, 0.58);\n  }\n  Hit res = Hit(d_kb, kb_case_col, 0.28, 0.0);\n\n  float d_strip = sdRoundBox(kb_p - vec3(0.0, -0.020, 0.304), vec3(0.68, 0.011, 0.015), 0.007);\n  res = opUnion(res, Hit(d_strip, led_accent, 0.16, 0.72 + 0.45 * u_fever + 0.30 * u_key_press));\n\n  float d_plate = sdRoundBox(kb_p - vec3(0.0, 0.036, 0.0), vec3(0.720, 0.006, 0.268), 0.006);\n  res = opUnion(res, Hit(d_plate, vec3(0.08, 0.09, 0.13), 0.58, 0.0));\n\n  float d_bounds = sdRoundBox(kb_p - vec3(0.0, 0.072, 0.0), vec3(0.735, 0.042, 0.280), 0.015);\n  if (d_bounds > 0.08) {\n    return res;\n  }\n\n  const float UNIT_X = 0.094;\n  const float UNIT_Z = 0.102;\n  const float X0 = -7.5 * UNIT_X;\n  const float Z0 = -2.5 * UNIT_Z;\n\n  int row = clamp(int(floor((kb_p.z - Z0) / UNIT_Z)), 0, 4);\n  float u_pos = clamp((kb_p.x - X0) / UNIT_X, 0.0001, 14.9999);\n\n  uint key_idx = 0u;\n  float u_start = 0.0;\n  float u_width = 1.0;\n\n  if (row == 0) {\n    if (u_pos >= 13.0) { key_idx = 13u; u_start = 13.0; u_width = 2.0; }\n    else { int c = clamp(int(floor(u_pos)), 0, 12); key_idx = uint(c); u_start = float(c); u_width = 1.0; }\n  } else if (row == 1) {\n    if (u_pos < 1.5) { key_idx = 14u; u_start = 0.0; u_width = 1.5; }\n    else if (u_pos >= 13.5) { key_idx = 27u; u_start = 13.5; u_width = 1.5; }\n    else { int c = clamp(int(floor(u_pos - 1.5)), 0, 11); key_idx = uint(15 + c); u_start = 1.5 + float(c); u_width = 1.0; }\n  } else if (row == 2) {\n    if (u_pos < 1.75) { key_idx = 28u; u_start = 0.0; u_width = 1.75; }\n    else if (u_pos >= 12.75) { key_idx = 40u; u_start = 12.75; u_width = 2.25; }\n    else { int c = clamp(int(floor(u_pos - 1.75)), 0, 10); key_idx = uint(29 + c); u_start = 1.75 + float(c); u_width = 1.0; }\n  } else if (row == 3) {\n    if (u_pos < 2.25) { key_idx = 41u; u_start = 0.0; u_width = 2.25; }\n    else if (u_pos >= 12.25) { key_idx = 52u; u_start = 12.25; u_width = 2.75; }\n    else { int c = clamp(int(floor(u_pos - 2.25)), 0, 9); key_idx = uint(42 + c); u_start = 2.25 + float(c); u_width = 1.0; }\n  } else {\n    if (u_pos < 3.75) { int c = clamp(int(floor(u_pos / 1.25)), 0, 2); key_idx = uint(53 + c); u_start = float(c) * 1.25; u_width = 1.25; }\n    else if (u_pos < 10.0) { key_idx = 56u; u_start = 3.75; u_width = 6.25; }\n    else { int c = clamp(int(floor((u_pos - 10.0) / 1.25)), 0, 3); key_idx = uint(57 + c); u_start = 10.0 + float(c) * 1.25; u_width = 1.25; }\n  }\n\n  float cell_cx = X0 + (u_start + u_width * 0.5) * UNIT_X;\n  float cell_cz = Z0 + (float(row) + 0.5) * UNIT_Z;\n  float cell_half_w = u_width * 0.5 * UNIT_X;\n  float cell_half_d = 0.5 * UNIT_Z;\n\n  bool held = isKeyDown(key_idx);\n  float keyActive = held ? 1.0 : ((key_idx == u_last_key_idx) ? u_key_press : 0.0);\n\n  float cap_half_w = max(cell_half_w - 0.011, 0.018);\n  float cap_half_d = cell_half_d - 0.012;\n  float cap_y = 0.072 - keyActive * 0.024;\n  vec3 local_p = kb_p - vec3(cell_cx, cap_y, cell_cz);\n\n  float taper = clamp((local_p.y + 0.016) * 0.16, 0.0, 0.008);\n  float d_cap = sdRoundBox(\n    local_p,\n    vec3(max(cap_half_w - taper, 0.012), 0.016, max(cap_half_d - taper, 0.014)),\n    0.008\n  );\n  float edge_x = max(cell_half_w - abs(kb_p.x - cell_cx), 0.0);\n  float edge_z = max(cell_half_d - abs(kb_p.z - cell_cz), 0.0);\n  float d_safe = min(d_cap, min(edge_x, edge_z) + 0.012);\n\n  if (!shade) {\n    return opUnion(res, Hit(d_safe, vec3(0.0), 0.28, 0.0));\n  }\n\n  bool is_mod = (key_idx == 13u || key_idx == 14u || key_idx == 27u || key_idx == 28u\n    || key_idx == 41u || key_idx == 52u || (key_idx >= 53u && key_idx != 56u));\n  bool cyber_kb = (u_kb_theme == 4u) || (u_kb_theme == 0u && u_character == 7u);\n\n  vec3 alpha_col = vec3(0.97, 0.97, 0.99);\n  vec3 mod_col = vec3(0.84, 0.86, 0.92);\n  vec3 esc_col = vec3(0.98, 0.42, 0.54);\n  vec3 enter_col = vec3(0.36, 0.72, 0.98);\n  vec3 key_glow = vec3(0.02, 0.44, 0.96);\n\n  if (u_kb_theme == 1u) {\n    alpha_col = vec3(1.00, 0.96, 0.98);\n    mod_col = vec3(1.00, 0.76, 0.85);\n    esc_col = vec3(0.98, 0.34, 0.56);\n    enter_col = vec3(0.96, 0.48, 0.70);\n    key_glow = vec3(0.96, 0.20, 0.56);\n  } else if (u_kb_theme == 2u) {\n    alpha_col = vec3(0.97, 0.96, 1.00);\n    mod_col = vec3(0.80, 0.74, 0.98);\n    esc_col = vec3(0.64, 0.44, 0.98);\n    enter_col = vec3(0.54, 0.46, 0.98);\n    key_glow = vec3(0.48, 0.26, 0.98);\n  } else if (u_kb_theme == 3u) {\n    alpha_col = vec3(0.96, 0.97, 0.93);\n    mod_col = vec3(0.72, 0.86, 0.72);\n    esc_col = vec3(0.94, 0.52, 0.38);\n    enter_col = vec3(0.36, 0.72, 0.48);\n    key_glow = vec3(0.14, 0.66, 0.40);\n  } else if (cyber_kb) {\n    alpha_col = vec3(0.20, 0.24, 0.36);\n    mod_col = vec3(0.13, 0.17, 0.28);\n    esc_col = vec3(0.98, 0.34, 0.48);\n    enter_col = vec3(0.20, 0.78, 0.98);\n    key_glow = vec3(0.06, 0.58, 0.98);\n  } else if (u_character == 1u || u_character == 6u || u_character == 15u) {\n    alpha_col = vec3(1.00, 0.97, 0.98);\n    mod_col = vec3(0.98, 0.84, 0.90);\n    enter_col = vec3(0.98, 0.52, 0.70);\n    key_glow = vec3(0.94, 0.24, 0.58);\n  } else if (u_character == 4u || u_character == 8u || u_character == 9u || u_character == 10u) {\n    alpha_col = vec3(0.97, 0.94, 0.87);\n    mod_col = vec3(0.85, 0.75, 0.63);\n    enter_col = vec3(0.96, 0.62, 0.22);\n  } else if (u_character == 5u || u_character == 14u) {\n    alpha_col = vec3(0.97, 0.98, 0.95);\n    mod_col = vec3(0.76, 0.88, 0.76);\n    enter_col = vec3(0.38, 0.74, 0.50);\n  } else if (u_character == 13u) {\n    alpha_col = vec3(0.98, 0.96, 1.00);\n    mod_col = vec3(0.86, 0.80, 0.99);\n    enter_col = vec3(0.96, 0.56, 0.82);\n  }\n\n  vec3 cap_col = is_mod ? mod_col : alpha_col;\n  bool dark_cap = cyber_kb;\n  if (key_idx == 0u) { cap_col = esc_col; dark_cap = true; }\n  else if (key_idx == 40u) { cap_col = enter_col; dark_cap = true; }\n\n  key_glow = mix(key_glow, vec3(0.98, 0.44, 0.04), u_fever);\n  cap_col = mix(cap_col, key_glow, keyActive * 0.95);\n\n  float legend = 0.0;\n  if (local_p.y > 0.008) {\n    legend = sampleKeyGlyph(key_idx, local_p.xz, cap_half_w);\n    vec3 leg_col = dark_cap ? vec3(0.97, 0.98, 1.0) : vec3(0.22, 0.24, 0.32);\n    leg_col = mix(leg_col, vec3(1.0, 1.0, 1.0), keyActive);\n    cap_col = mix(cap_col, leg_col, legend * 0.95);\n  }\n\n  float cap_rough = mix(0.28, 0.60, keyActive);\n  float emissive = keyActive * (0.22 + legend * 0.90) + (cyber_kb ? legend * 0.26 : 0.0);\n  return opUnion(res, Hit(d_safe, cap_col, cap_rough, emissive));\n}\n\nHit mapHeadwear(vec3 hp, float t, bool shade) {\n  Hit none = Hit(1e5, vec3(0.0), 0.5, 0.0);\n  if (u_headwear_id == 0u || length(hp) > 1.25) return none;\n\n  bool is_bot = (u_character == 7u);\n  bool is_puppy = (u_character == 2u);\n  bool is_bunny = (u_character == 1u);\n  bool is_panda = (u_character == 5u || u_character == 9u || u_character == 14u);\n  bool is_axolotl = (u_character == 15u);\n  bool is_capybara = (u_character == 8u);\n\n  float crown_y = is_bot ? 0.46 : (is_axolotl ? 0.35 : (is_capybara ? 0.40 : (is_puppy ? 0.42 : 0.43)));\n  float head_w = is_bot ? 0.57 : (is_axolotl ? 0.58 : (is_puppy ? 0.55 : 0.53));\n  float eye_z = is_bot ? 0.542 : (is_capybara ? 0.495 : 0.458);\n  float ear_gap_scale = (is_bot || is_puppy || is_axolotl) ? 1.04 : (is_bunny ? 0.78 : (is_panda ? 0.90 : 0.84));\n  Hit hw = none;\n\n  if (u_headwear_id == 1u) {\n    vec3 bow_anchor = is_bot ? vec3(0.35, 0.45, 0.16)\n      : (is_puppy ? vec3(0.32, 0.36, 0.16)\n      : (is_bunny ? vec3(0.26, 0.42, 0.20) : vec3(0.24, 0.37, 0.21)));\n    vec3 bp = hp - bow_anchor;\n    bp.xy = rot2(-0.34) * bp.xy;\n    bp.xz = rot2(-0.20) * bp.xz;\n    vec3 loop_p = vec3(abs(bp.x) - 0.105, bp.y, bp.z);\n    loop_p.xy = rot2(0.18) * loop_p.xy;\n    float d_loops = max(\n      sdEllipsoid(loop_p, vec3(0.105, 0.068, 0.044)),\n      -sdEllipsoid(vec3(abs(bp.x) - 0.115, bp.y, bp.z - 0.025), vec3(0.055, 0.022, 0.022))\n    );\n    float d_knot = sdEllipsoid(bp, vec3(0.045, 0.042, 0.044));\n    float d_tail = sdCapsule(vec3(abs(bp.x), bp.y, bp.z), vec3(0.02, -0.02, -0.01), vec3(0.085, -0.11, 0.01), 0.022);\n    hw = opUnion(hw, Hit(d_loops, vec3(1.0, 0.38, 0.60), 0.28, 0.0));\n    hw = opUnion(hw, Hit(min(d_tail, d_knot), vec3(0.82, 0.18, 0.42), 0.28, 0.0));\n  } else if (u_headwear_id == 2u) {\n    vec3 bp = hp - vec3(0.0, crown_y - 0.06, -0.03);\n    bp.yz = rot2(-0.14) * bp.yz;\n    float rx = 0.33 * ear_gap_scale + 0.05;\n    float d_dome = max(sdEllipsoid(bp - vec3(0.0, 0.02, 0.0), vec3(rx, 0.24, rx * 0.94)), -bp.y - 0.02);\n    vec3 dome_col = vec3(0.90, 0.30, 0.34);\n    if (shade) {\n      float rib = sin(atan(bp.z, bp.x) * 14.0) * 0.5 + 0.5;\n      dome_col = mix(vec3(0.84, 0.25, 0.29), vec3(0.96, 0.36, 0.38), rib);\n    }\n    hw = opUnion(hw, Hit(d_dome, dome_col, 0.72, 0.0));\n    hw = opUnion(hw, Hit(sdTorusXZ(bp - vec3(0.0, 0.005, 0.0), vec2(rx * 0.96, 0.052)), vec3(0.72, 0.18, 0.23), 0.75, 0.0));\n    hw = opUnion(hw, Hit(sdSphere(bp - vec3(0.0, 0.275, -0.02), 0.075), vec3(0.98, 0.95, 0.88), 0.82, 0.0));\n  } else if (u_headwear_id == 3u) {\n    float band_r = head_w + 0.045;\n    vec3 hp_b = hp - vec3(0.0, 0.04, 0.02);\n    float d_arch = max(sdTorusXY(hp_b, vec2(band_r, 0.046)), -hp_b.y - 0.02);\n    vec3 dark_mat = vec3(0.16, 0.19, 0.26);\n    vec3 accent = mix(vec3(0.32, 0.86, 1.0), vec3(1.0, 0.78, 0.28), u_fever);\n    hw = opUnion(hw, Hit(d_arch, dark_mat, 0.24, 0.0));\n    float cup_x = head_w + 0.035;\n    vec3 cp = vec3(abs(hp.x) - cup_x, hp.y - 0.04, hp.z - 0.02);\n    hw = opUnion(hw, Hit(sdEllipsoid(cp - vec3(0.020, 0.0, 0.0), vec3(0.075, 0.155, 0.145)), dark_mat, 0.20, 0.0));\n    hw = opUnion(hw, Hit(sdEllipsoid(cp - vec3(0.078, 0.0, 0.0), vec3(0.024, 0.095, 0.095)), accent, 0.12, 0.95));\n  } else if (u_headwear_id == 5u) {\n    vec3 sp = hp - vec3(0.0, 0.04, eye_z);\n    float eye_sep = is_bot ? 0.165 : 0.190;\n    vec3 lp = vec3(abs(sp.x) - eye_sep, sp.y, sp.z);\n    float d_frame = sdRoundBox(lp, vec3(0.118, 0.068, 0.020), 0.020);\n    float d_bridge = sdRoundBox(sp - vec3(0.0, 0.024, 0.002), vec3(0.085, 0.014, 0.015), 0.008);\n    hw = opUnion(hw, Hit(min(d_frame, d_bridge), vec3(0.08, 0.09, 0.13), 0.16, 0.0));\n    float d_lens = sdRoundBox(lp - vec3(0.0, 0.0, 0.010), vec3(0.098, 0.050, 0.014), 0.014);\n    float streak = shade ? smoothstep(0.026, 0.006, abs((lp.x - lp.y * 1.1) - 0.02)) : 0.0;\n    hw = opUnion(hw, Hit(d_lens, mix(vec3(0.08, 0.13, 0.22), vec3(0.24, 0.95, 1.0), streak * 0.95), 0.06, streak * 1.05 + 0.15));\n  } else if (u_headwear_id == 7u) {\n    vec3 gp = hp - vec3(0.0, crown_y - 0.01, 0.02);\n    gp.yz = rot2(-0.10) * gp.yz;\n    float cr = 0.205 * ear_gap_scale + 0.025;\n    float ang = atan(gp.z, gp.x);\n    float prong_h = 0.095 + 0.068 * max(cos(ang * 5.0 - 1.57), 0.0);\n    float d_ring = max(abs(length(gp.xz) - cr) - 0.024, max(-gp.y - 0.02, gp.y - prong_h));\n    float d_base = sdTorusXZ(gp, vec2(cr, 0.028));\n    hw = opUnion(hw, Hit(min(d_ring, d_base), vec3(1.0, 0.78, 0.18), 0.14, 0.22));\n    hw = opUnion(hw, Hit(sdEllipsoid(gp - vec3(0.0, 0.05, 0.0), vec3(cr * 0.84, 0.075, cr * 0.84)), vec3(0.76, 0.12, 0.22), 0.68, 0.0));\n    hw = opUnion(hw, Hit(sdSphere(gp - vec3(0.0, 0.025, cr + 0.024), 0.032), vec3(1.0, 0.16, 0.30), 0.08, 0.65));\n  } else if (u_headwear_id == 10u) {\n    vec3 tp = hp - vec3(0.0, crown_y - 0.02, 0.07);\n    tp.yz = rot2(-0.18) * tp.yz;\n    float tr = 0.20 * ear_gap_scale + 0.03;\n    float d_band = max(sdTorusXZ(tp, vec2(tr, 0.022)), -tp.z - 0.04);\n    float d_arch = sdCapsule(vec3(abs(tp.x), tp.y, tp.z), vec3(tr * 0.88, 0.01, tr * 0.45), vec3(0.0, 0.145, tr * 0.96), 0.018);\n    float d_side = sdCapsule(vec3(abs(tp.x), tp.y, tp.z), vec3(tr * 0.62, 0.01, tr * 0.78), vec3(tr * 0.48, 0.095, tr * 0.88), 0.015);\n    hw = opUnion(hw, Hit(min(min(d_band, d_arch), d_side), vec3(0.94, 0.95, 1.00), 0.10, 0.25));\n    float shimmer = 0.75 + 0.25 * sin(t * 4.5);\n    hw = opUnion(hw, Hit(sdEllipsoid(tp - vec3(0.0, 0.125, tr * 0.97), vec3(0.042, 0.052, 0.034)), vec3(1.00, 0.36, 0.68), 0.06, 0.75 * shimmer));\n    float d_pm = sdSphere(tp - vec3(0.0, 0.195, tr * 0.95), 0.026);\n    float d_ps = sdSphere(vec3(abs(tp.x) - tr * 0.48, tp.y - 0.115, tp.z - tr * 0.88), 0.024);\n    hw = opUnion(hw, Hit(min(d_pm, d_ps), vec3(1.00, 0.97, 0.99), 0.08, 0.32));\n  } else if (u_headwear_id == 11u) {\n    vec3 bp = hp - vec3(0.05, crown_y + 0.03, -0.02);\n    bp.xy = rot2(-0.24) * bp.xy;\n    bp.yz = rot2(-0.12) * bp.yz;\n    float rx = 0.34 * ear_gap_scale + 0.07;\n    hw = opUnion(hw, Hit(sdEllipsoid(bp - vec3(0.0, 0.05, 0.0), vec3(rx, 0.145, rx * 0.92)), vec3(1.00, 0.52, 0.68), 0.68, 0.0));\n    hw = opUnion(hw, Hit(sdTorusXZ(bp - vec3(0.0, -0.045, 0.0), vec2(rx * 0.78, 0.036)), vec3(0.90, 0.34, 0.52), 0.70, 0.0));\n    hw = opUnion(hw, Hit(sdCapsule(bp, vec3(0.0, 0.17, 0.0), vec3(0.04, 0.255, 0.01), 0.016), vec3(0.36, 0.22, 0.24), 0.52, 0.0));\n  } else if (u_headwear_id == 12u) {\n    // 12. Lucky Tangerine — iconic Capybara juicy orange perched atop head with fresh leaf!\n    vec3 tp = hp - vec3(0.0, crown_y + 0.11, 0.05);\n    float d_fruit = sdEllipsoid(tp, vec3(0.155, 0.128, 0.155));\n    vec3 fruit_col = vec3(1.00, 0.50, 0.08);\n    if (shade) {\n      float dimple = sin(atan(tp.z, tp.x) * 10.0) * 0.5 + 0.5;\n      fruit_col = mix(vec3(0.96, 0.44, 0.06), vec3(1.00, 0.62, 0.14), dimple * 0.5);\n    }\n    float d_stem = sdCapsule(tp, vec3(0.0, 0.11, 0.0), vec3(0.015, 0.175, 0.0), 0.014);\n    vec3 lp = tp - vec3(0.085, 0.165, 0.01);\n    lp.xy = rot2(0.32) * lp.xy;\n    float d_leaf = sdEllipsoid(lp, vec3(0.082, 0.022, 0.044));\n    hw = opUnion(hw, Hit(d_fruit, fruit_col, 0.34, 0.0));\n    hw = opUnion(hw, Hit(d_stem, vec3(0.32, 0.22, 0.12), 0.52, 0.0));\n    hw = opUnion(hw, Hit(d_leaf, vec3(0.22, 0.72, 0.30), 0.36, 0.0));\n  }\n  return hw;\n}\n\nHit mapDeskProp(vec3 p, float t, bool shade) {\n  Hit none = Hit(1e5, vec3(0.0), 0.5, 0.0);\n  if (u_desk_prop_id == 0u) return none;\n  vec3 dp = p - vec3(-1.08, -0.535, 0.14);\n  if (length(dp) > 0.44) return none;\n  Hit prop = none;\n\n  if (u_desk_prop_id == 1u) {\n    float d_cup = sdRoundCone(dp - vec3(0.0, 0.01, 0.0), 0.082, 0.102, 0.21);\n    float d_lid = sdCylinderY(dp - vec3(0.0, 0.225, 0.0), 0.110, 0.016);\n    float d_straw = sdCapsule(dp, vec3(0.01, 0.20, 0.0), vec3(0.055, 0.34, 0.02), 0.012);\n    vec3 cup_col = (dp.y < 0.155) ? vec3(0.36, 0.20, 0.11) : vec3(0.92, 0.88, 0.82);\n    prop = opUnion(prop, Hit(d_cup, cup_col, 0.22, 0.0));\n    prop = opUnion(prop, Hit(d_lid, vec3(0.93, 0.95, 0.98), 0.18, 0.0));\n    prop = opUnion(prop, Hit(d_straw, vec3(0.18, 0.78, 0.48), 0.24, 0.0));\n  } else if (u_desk_prop_id == 8u) {\n    float d_cup = sdRoundCone(dp - vec3(0.0, 0.01, 0.0), 0.086, 0.108, 0.22);\n    float d_dome = max(sdSphere(dp - vec3(0.0, 0.225, 0.0), 0.107), -dp.y + 0.225);\n    float d_rim = sdTorusXZ(dp - vec3(0.0, 0.228, 0.0), vec2(0.108, 0.013));\n    float d_straw = sdCapsule(dp, vec3(0.01, 0.22, 0.0), vec3(0.058, 0.375, 0.02), 0.021);\n    vec3 cup_col = vec3(0.76, 0.50, 0.30);\n    if (shade) {\n      cup_col = (dp.y > 0.172) ? vec3(0.97, 0.93, 0.88) : vec3(0.76, 0.50, 0.30);\n      if (dp.y < 0.098) {\n        float ang = atan(dp.z, dp.x);\n        float p_ang = fract(ang * 2.25) - 0.5;\n        float p_y = fract(dp.y * 22.0) - 0.5;\n        float pearl = smoothstep(0.40, 0.18, length(vec2(p_ang, p_y)));\n        cup_col = mix(cup_col, vec3(0.05, 0.025, 0.02), pearl * 0.96);\n      }\n    }\n    prop = opUnion(prop, Hit(d_cup, cup_col, 0.18, 0.0));\n    prop = opUnion(prop, Hit(min(d_dome, d_rim), vec3(0.95, 0.94, 0.98), 0.10, 0.0));\n    prop = opUnion(prop, Hit(d_straw, vec3(0.98, 0.36, 0.58), 0.22, 0.0));\n  } else if (u_desk_prop_id == 5u) {\n    vec3 mp = dp - vec3(0.0, 0.155, 0.0);\n    mp.xz = rot2(-0.35) * mp.xz;\n    float d_bezel = sdRoundBox(mp, vec3(0.155, 0.105, 0.022), 0.014);\n    float d_stand = sdRoundBox(dp - vec3(0.0, 0.035, -0.01), vec3(0.038, 0.045, 0.026), 0.008);\n    float d_base = sdRoundBox(dp - vec3(0.0, 0.008, 0.0), vec3(0.095, 0.012, 0.065), 0.008);\n    prop = opUnion(prop, Hit(min(d_bezel, min(d_stand, d_base)), vec3(0.14, 0.16, 0.22), 0.24, 0.0));\n    float d_scr = sdRoundBox(mp - vec3(0.0, 0.0, 0.028), vec3(0.132, 0.082, 0.010), 0.006);\n    vec3 scr_col = vec3(0.05, 0.09, 0.15);\n    float em = 0.0;\n    if (shade) {\n      float l1 = smoothstep(0.012, 0.004, abs(mp.y - 0.040)) * step(mp.x, 0.05) * step(-0.10, mp.x);\n      float l2 = smoothstep(0.012, 0.004, abs(mp.y - 0.000)) * step(mp.x, 0.09) * step(-0.10, mp.x);\n      float l3 = smoothstep(0.012, 0.004, abs(mp.y + 0.040)) * step(mp.x, 0.02) * step(-0.10, mp.x) * (0.65 + 0.35 * sin(t * 5.0));\n      scr_col += vec3(0.28, 0.86, 1.0) * l1 + vec3(0.32, 0.96, 0.58) * l2 + vec3(1.0, 0.80, 0.28) * l3;\n      em = (l1 + l2 + l3) * 0.95;\n    }\n    prop = opUnion(prop, Hit(d_scr, scr_col, 0.08, em));\n  }\n  return prop;\n}\n\nHit mapMuyu(vec3 p, float t, bool shade) {\n  Hit none = Hit(1e5, vec3(0.0), 0.5, 0.0);\n  if (u_muyu_skin == 0u) return none;\n  vec3 mp = p - vec3(1.18, -0.502, 0.44);\n  if (length(mp) > 0.62) return none;\n\n  vec3 body_col = vec3(0.46, 0.20, 0.10);\n  vec3 cushion_col = vec3(0.76, 0.14, 0.16);\n  vec3 accent_col = vec3(1.00, 0.80, 0.24);\n  float body_rough = 0.28;\n  float body_emit = u_muyu_hit * 0.30;\n  if (shade) {\n    if (u_muyu_skin == 2u) {\n      body_col = vec3(0.99, 0.44, 0.68);\n      cushion_col = vec3(0.98, 0.90, 0.95);\n      accent_col = vec3(1.00, 0.34, 0.64);\n      body_rough = 0.08;\n      body_emit = 0.14 + u_muyu_hit * 0.55;\n    } else if (u_muyu_skin == 3u) {\n      body_col = vec3(0.14, 0.74, 0.48);\n      cushion_col = vec3(0.10, 0.32, 0.22);\n      accent_col = vec3(0.36, 0.96, 0.70);\n      body_rough = 0.10;\n      body_emit = 0.14 + u_muyu_hit * 0.55;\n    } else if (u_muyu_skin == 4u) {\n      body_col = vec3(1.00, 0.72, 0.14);\n      cushion_col = vec3(0.10, 0.11, 0.17);\n      accent_col = vec3(1.00, 0.86, 0.26);\n      body_rough = 0.08;\n      body_emit = 0.22 + u_muyu_hit * 0.78;\n    }\n  }\n\n  float d_cush = min(\n    sdCylinderY(mp - vec3(0.0, 0.026, 0.0), 0.185, 0.026),\n    sdTorusXZ(mp - vec3(0.0, 0.030, 0.0), vec2(0.176, 0.024))\n  );\n  float d_trim = sdTorusXZ(mp - vec3(0.0, 0.052, 0.0), vec2(0.164, 0.009));\n  Hit muyu = Hit(d_cush, cushion_col, 0.62, 0.0);\n  muyu = opUnion(muyu, Hit(d_trim, accent_col, 0.16, 0.20 + u_muyu_hit * 0.48));\n\n  float hit_sq = sin(u_muyu_hit * 3.14159) * 0.14;\n  vec3 fp = mp - vec3(0.0, 0.172 - hit_sq * 0.08, 0.0);\n  fp.xz = rot2(-0.22) * fp.xz;\n  fp.y *= (1.0 + hit_sq);\n  fp.xz /= (1.0 + hit_sq * 0.42);\n\n  float d_bulb = sdEllipsoid(fp, vec3(0.178, 0.136, 0.154));\n  float d_tail = sdEllipsoid(fp - vec3(0.0, 0.010, -0.142), vec3(0.072, 0.070, 0.068));\n  float d_fish = smin(d_bulb, d_tail, 0.038);\n\n  float d_slit = sdRoundBox(fp - vec3(0.0, -0.014, 0.122), vec3(0.128, 0.020, 0.100), 0.010);\n  float d_hole_l = sdSphere(fp - vec3(-0.114, -0.014, 0.114), 0.034);\n  float d_hole_r = sdSphere(fp - vec3( 0.114, -0.014, 0.114), 0.034);\n  float d_cutout = min(d_slit, min(d_hole_l, d_hole_r));\n  float d_carved = max(d_fish, -d_cutout);\n\n  vec3 fish_col = body_col;\n  if (shade) {\n    if (u_muyu_skin == 1u) {\n      float grain = sin(fp.y * 58.0 + sin(fp.x * 20.0) * 1.4) * 0.5 + 0.5;\n      fish_col = mix(body_col * 0.84, body_col * 1.14, grain);\n    }\n    float in_cavity = smoothstep(0.026, -0.002, d_cutout);\n    fish_col = mix(fish_col, body_col * 0.16, in_cavity * 0.90);\n    float band = smoothstep(0.020, 0.004, abs(fp.y - 0.052)) * smoothstep(0.02, 0.09, fp.z);\n    fish_col = mix(fish_col, accent_col, band * 0.68);\n  }\n  muyu = opUnion(muyu, Hit(d_carved, fish_col, body_rough, body_emit));\n\n  float strike = pow(max(u_muyu_hit, 0.0001), 0.52) * step(0.001, u_muyu_hit);\n  float idle_bob = sin(t * 2.4) * 0.05;\n  float swing = mix(0.48 + idle_bob, -0.04, strike);\n  vec3 hp_m = mp - vec3(0.28, 0.30, 0.02);\n  hp_m.xy = rot2(swing) * hp_m.xy;\n  float d_handle = sdCapsule(hp_m, vec3(0.04, 0.01, 0.0), vec3(-0.23, -0.02, 0.0), 0.015);\n  float d_head = sdSphere(hp_m - vec3(-0.25, -0.022, 0.0), 0.048);\n  vec3 handle_col = (u_muyu_skin == 4u) ? vec3(0.95, 0.78, 0.28) : vec3(0.58, 0.30, 0.16);\n  vec3 tip_col = (u_muyu_skin == 2u) ? vec3(1.00, 0.90, 0.95) : vec3(0.98, 0.93, 0.82);\n  muyu = opUnion(muyu, Hit(d_handle, handle_col, 0.36, 0.0));\n  muyu = opUnion(muyu, Hit(d_head, tip_col, 0.45, strike * 0.28));\n\n  if (u_muyu_hit > 0.02) {\n    float prog = 1.0 - u_muyu_hit;\n    float ring_r = mix(0.19, 0.32, prog);\n    float d_ring = sdTorusXZ(mp - vec3(0.0, 0.014, 0.0), vec2(ring_r, 0.010 * u_muyu_hit + 0.003));\n    muyu = opUnion(muyu, Hit(d_ring, accent_col, 0.10, 1.45 * u_muyu_hit));\n  }\n  return muyu;\n}\n\nHit mapScene(vec3 p, bool shade) {\n  float t = u_time;\n  float mouse_click = max(u_mouse_left, u_mouse_right);\n  float impact = max(mouse_click * 0.65, u_key_press);\n  float pat_hop = sin(t * 14.0) * 0.024 * u_pat_energy;\n  float breath = sin(t * 2.3) * 0.018 + pat_hop;\n  float squash = impact * 0.042;\n\n  float tp = clamp(u_trick_phase, 0.0, 1.0);\n  float t_env = sin(tp * 3.14159265);\n  float trick_hop = (u_trick_id == 1u) ? (t_env * 0.32) : ((u_trick_id == 2u) ? (t_env * 0.38) : 0.0);\n\n  float blink_cycle = mod(t, 3.9);\n  float blink = smoothstep(3.68, 3.77, blink_cycle) * (1.0 - smoothstep(3.77, 3.86, blink_cycle));\n\n  vec3 base_led = (u_kb_theme == 1u || u_character == 1u || u_character == 6u || u_character == 15u)\n    ? vec3(1.0, 0.48, 0.74)\n    : (u_kb_theme == 2u || u_character == 13u ? vec3(0.68, 0.52, 1.0)\n    : (u_kb_theme == 3u || u_character == 5u || u_character == 14u ? vec3(0.36, 0.90, 0.62)\n    : vec3(0.28, 0.88, 1.0)));\n  vec3 led_accent = mix(base_led, vec3(1.0, 0.80, 0.24), max(u_fever, mouse_click * 0.75));\n\n  // 1. 3D Desk Surface\n  vec3 desk_p = p - vec3(0.04, -0.58, 0.44);\n  float d_desk = sdRoundBox(desk_p, vec3(1.44, 0.042, 0.54), 0.036);\n  vec3 desk_col = vec3(0.86, 0.84, 0.80);\n  if (shade) {\n    if (u_desk_theme == 1u) desk_col = vec3(0.87, 0.85, 0.81);\n    else if (u_desk_theme == 2u) desk_col = vec3(0.93, 0.73, 0.81);\n    else if (u_desk_theme == 3u) desk_col = vec3(0.66, 0.46, 0.29);\n    else if (u_desk_theme == 4u) desk_col = vec3(0.12, 0.14, 0.22);\n    else if (u_character == 1u || u_character == 6u || u_character == 15u) desk_col = vec3(0.93, 0.74, 0.82);\n    else if (u_character == 2u || u_character == 11u) desk_col = vec3(0.72, 0.84, 0.96);\n    else if (u_character == 3u || u_character == 12u) desk_col = vec3(0.88, 0.80, 0.71);\n    else if (u_character == 4u || u_character == 8u || u_character == 9u || u_character == 10u) desk_col = vec3(0.66, 0.46, 0.29);\n    else if (u_character == 5u || u_character == 14u) desk_col = vec3(0.72, 0.84, 0.72);\n    else if (u_character == 13u) desk_col = vec3(0.84, 0.78, 0.96);\n    else if (u_character == 7u) desk_col = vec3(0.11, 0.13, 0.21);\n  }\n  Hit scene = Hit(d_desk, desk_col, 0.52, 0.0);\n\n  scene = opUnion(scene, mapDeskProp(p, t, shade));\n  scene = opUnion(scene, mapMuyu(p, t, shade));\n\n  // 2. Wireless Mouse + Mousepad\n  vec2 mouse_slide = vec2(u_look_xy.x * 0.13, -u_look_xy.y * 0.085);\n  vec3 mouse_center = vec3(-0.78 + mouse_slide.x, -0.455, 0.51 + mouse_slide.y);\n\n  float mp_sphere = length(p - vec3(-0.78, -0.47, 0.50)) - 0.52;\n  if (mp_sphere < 0.14) {\n    vec3 pad_p = p - vec3(-0.78, -0.525, 0.50);\n    pad_p.xz = rot2(0.08) * pad_p.xz;\n    float d_pad = sdRoundBox(pad_p, vec3(0.34, 0.014, 0.29), 0.012);\n    vec3 pad_col = vec3(0.28, 0.31, 0.39);\n    if (shade) {\n      if (u_desk_theme == 2u || (u_desk_theme == 0u && (u_character == 1u || u_character == 6u || u_character == 15u)))\n        pad_col = vec3(0.90, 0.52, 0.68);\n      else if (u_desk_theme == 3u || (u_desk_theme == 0u && (u_character == 4u || u_character == 8u || u_character == 9u || u_character == 10u)))\n        pad_col = vec3(0.32, 0.24, 0.18);\n      else if (u_desk_theme == 4u || (u_desk_theme == 0u && u_character == 7u))\n        pad_col = vec3(0.17, 0.21, 0.34);\n      else if (u_desk_theme == 0u && (u_character == 2u || u_character == 11u))\n        pad_col = vec3(0.44, 0.68, 0.94);\n      else if (u_desk_theme == 0u && (u_character == 5u || u_character == 14u))\n        pad_col = vec3(0.36, 0.60, 0.42);\n      else if (u_desk_theme == 0u && u_character == 13u)\n        pad_col = vec3(0.58, 0.46, 0.84);\n      else if (u_desk_theme == 0u && u_character == 3u)\n        pad_col = vec3(0.62, 0.48, 0.38);\n    }\n    scene = opUnion(scene, Hit(d_pad, pad_col, 0.60, 0.0));\n\n    vec3 mp_loc = p - mouse_center;\n    mp_loc.xz = rot2(0.10 - u_look_xy.x * 0.12) * mp_loc.xz;\n    float front_mask = smoothstep(-0.015, 0.015, mp_loc.z);\n    float btn_press = front_mask * ((mp_loc.x < 0.0) ? u_mouse_left : u_mouse_right);\n    vec3 m_deformed = mp_loc + vec3(0.0, btn_press * 0.018, 0.0);\n    float d_mshell = max(\n      sdEllipsoid(m_deformed - vec3(0.0, -0.01, 0.0), vec3(0.135, 0.085, 0.195)),\n      -mp_loc.y - 0.055\n    );\n    vec3 mouse_body_col = vec3(0.97, 0.97, 0.99);\n    if (shade) {\n      float v_seam = smoothstep(0.010, 0.002, abs(mp_loc.x)) * smoothstep(-0.01, 0.02, mp_loc.z);\n      float h_seam = smoothstep(0.008, 0.002, abs(mp_loc.z + 0.008)) * smoothstep(0.01, 0.05, mp_loc.y);\n      mouse_body_col = (u_character == 7u || u_kb_theme == 4u)\n        ? vec3(0.20, 0.24, 0.34)\n        : (u_kb_theme == 1u ? vec3(1.00, 0.93, 0.96) : vec3(0.97, 0.97, 0.99));\n      vec3 btn_glow_col = (mp_loc.x < 0.0) ? led_accent : vec3(1.0, 0.50, 0.44);\n      mouse_body_col = mix(mouse_body_col, btn_glow_col, btn_press * 0.72);\n      mouse_body_col = mix(mouse_body_col, vec3(0.26, 0.28, 0.36), max(v_seam, h_seam) * 0.65);\n    }\n    scene = opUnion(scene, Hit(d_mshell, mouse_body_col, 0.18, btn_press * 0.45));\n\n    vec3 wheel_p = mp_loc - vec3(0.0, 0.062 - mouse_click * 0.008, 0.075);\n    float d_wheel = sdRoundBox(wheel_p, vec3(0.016, 0.022, 0.044), 0.012);\n    vec3 wheel_col = mix(led_accent * 0.75, vec3(1.0, 0.80, 0.24), max(mouse_click, u_fever * 0.7));\n    scene = opUnion(scene, Hit(d_wheel, wheel_col, 0.22, 0.25 + mouse_click * 0.95));\n\n    float d_mled = sdEllipsoid(mp_loc - vec3(0.0, -0.036, 0.0), vec3(0.136, 0.012, 0.190));\n    scene = opUnion(scene, Hit(d_mled, led_accent, 0.15, 0.55 + mouse_click * 0.65));\n  } else {\n    scene = opUnion(scene, Hit(mp_sphere, vec3(0.0), 0.5, 0.0));\n  }\n\n  // 3. 61-Key Mechanical Keyboard\n  vec3 kb_origin = vec3(0.32, -0.455, 0.49);\n  vec3 kb_p = p - kb_origin;\n  kb_p.xz = rot2(-0.10) * kb_p.xz;\n  kb_p.yz = rot2(0.28) * kb_p.yz;\n  scene = opUnion(scene, mapKeyboard(kb_p, led_accent, shade));\n\n  // 4. All 16 Sculpted 3D Pet Companions\n  vec3 bp = p - vec3(-0.08, -0.05 + breath + trick_hop - squash * 0.50, -0.15);\n  float yaw = u_look_xy.x * 0.40;\n  float pitch = u_look_xy.y * 0.22;\n  if (u_trick_id == 2u && tp > 0.001) {\n    // 360-degree mid-air joyful barrel roll!\n    bp.xy = rot2(tp * 6.2831853) * bp.xy;\n  }\n  bp.xz = rot2(yaw * 0.40) * bp.xz;\n\n  vec3 hp = bp - vec3(0.0, 0.27, 0.04);\n  hp.xz = rot2(yaw * 0.58) * hp.xz;\n  hp.yz = rot2(pitch) * hp.yz;\n  if (u_pat_energy > 0.001) {\n    hp.xy = rot2(sin(t * 11.0) * 0.12 * u_pat_energy) * hp.xy;\n  }\n  hp.y /= (1.0 - squash * 0.50);\n  hp.xz *= (1.0 - squash * 0.18);\n\n  bool is_bunny = (u_character == 1u);\n  bool is_puppy = (u_character == 2u);\n  bool is_calico = (u_character == 3u);\n  bool is_shiba = (u_character == 4u);\n  bool is_panda = (u_character == 5u);\n  bool is_fox = (u_character == 6u);\n  bool is_bot = (u_character == 7u);\n  bool is_capybara = (u_character == 8u);\n  bool is_bear = (u_character == 9u);\n  bool is_red_panda = (u_character == 10u);\n  bool is_penguin = (u_character == 11u);\n  bool is_lamb = (u_character == 12u);\n  bool is_unicorn = (u_character == 13u);\n  bool is_koala = (u_character == 14u);\n  bool is_axolotl = (u_character == 15u);\n\n  vec3 primary_col = vec3(0.97, 0.94, 0.90);\n  vec3 secondary_col = vec3(0.98, 0.87, 0.84);\n  vec3 ear_inner_col = vec3(0.98, 0.46, 0.62);\n  vec3 blush_col = vec3(0.98, 0.38, 0.54);\n\n  if (shade) {\n    if (is_bunny) {\n      primary_col = vec3(0.99, 0.91, 0.94);\n      secondary_col = vec3(0.99, 0.86, 0.91);\n      ear_inner_col = vec3(0.98, 0.40, 0.60);\n      blush_col = vec3(0.99, 0.36, 0.56);\n    } else if (is_puppy) {\n      primary_col = vec3(0.96, 0.97, 0.99);\n      secondary_col = vec3(0.90, 0.94, 0.99);\n      ear_inner_col = vec3(0.96, 0.58, 0.72);\n      blush_col = vec3(0.98, 0.42, 0.60);\n    } else if (is_calico) {\n      primary_col = vec3(0.98, 0.94, 0.89);\n      secondary_col = vec3(0.92, 0.84, 0.76);\n      ear_inner_col = vec3(0.98, 0.48, 0.60);\n      blush_col = vec3(0.98, 0.40, 0.52);\n    } else if (is_shiba) {\n      primary_col = vec3(0.88, 0.48, 0.18);\n      secondary_col = vec3(0.98, 0.93, 0.84);\n      ear_inner_col = vec3(0.96, 0.62, 0.50);\n      blush_col = vec3(0.96, 0.38, 0.36);\n    } else if (is_panda) {\n      primary_col = vec3(0.96, 0.96, 0.97);\n      secondary_col = vec3(0.06, 0.07, 0.10);\n      ear_inner_col = vec3(0.96, 0.48, 0.62);\n      blush_col = vec3(0.98, 0.38, 0.56);\n    } else if (is_fox) {\n      primary_col = vec3(0.96, 0.48, 0.42);\n      secondary_col = vec3(0.99, 0.95, 0.96);\n      ear_inner_col = vec3(0.99, 0.72, 0.80);\n      blush_col = vec3(0.98, 0.34, 0.50);\n    } else if (is_bot) {\n      primary_col = vec3(0.84, 0.90, 0.99);\n      secondary_col = vec3(0.16, 0.21, 0.34);\n      ear_inner_col = vec3(0.22, 0.92, 1.00);\n      blush_col = vec3(0.76, 0.56, 1.00);\n    } else if (is_capybara) {\n      primary_col = vec3(0.60, 0.41, 0.25);\n      secondary_col = vec3(0.38, 0.24, 0.15);\n      ear_inner_col = vec3(0.34, 0.21, 0.14);\n      blush_col = vec3(0.92, 0.46, 0.40);\n    } else if (is_bear) {\n      primary_col = vec3(0.84, 0.56, 0.24);\n      secondary_col = vec3(0.98, 0.91, 0.76);\n      ear_inner_col = vec3(0.97, 0.86, 0.68);\n      blush_col = vec3(0.97, 0.44, 0.48);\n    } else if (is_red_panda) {\n      primary_col = vec3(0.86, 0.28, 0.12);\n      secondary_col = vec3(0.14, 0.09, 0.09);\n      ear_inner_col = vec3(0.99, 0.96, 0.93);\n      blush_col = vec3(0.98, 0.44, 0.46);\n    } else if (is_penguin) {\n      primary_col = vec3(0.20, 0.34, 0.56);\n      secondary_col = vec3(0.98, 0.99, 1.00);\n      ear_inner_col = vec3(1.00, 0.68, 0.14);\n      blush_col = vec3(1.00, 0.52, 0.64);\n    } else if (is_lamb) {\n      primary_col = vec3(0.99, 0.98, 0.96);\n      secondary_col = vec3(0.96, 0.78, 0.66);\n      ear_inner_col = vec3(0.99, 0.56, 0.68);\n      blush_col = vec3(0.99, 0.42, 0.56);\n    } else if (is_unicorn) {\n      primary_col = vec3(0.87, 0.79, 1.00);\n      secondary_col = vec3(1.00, 0.62, 0.86);\n      ear_inner_col = vec3(1.00, 0.52, 0.78);\n      blush_col = vec3(1.00, 0.42, 0.74);\n    } else if (is_koala) {\n      primary_col = vec3(0.58, 0.63, 0.73);\n      secondary_col = vec3(0.97, 0.98, 1.00);\n      ear_inner_col = vec3(0.98, 0.99, 1.00);\n      blush_col = vec3(0.98, 0.46, 0.62);\n    } else if (is_axolotl) {\n      primary_col = vec3(1.00, 0.76, 0.85);\n      secondary_col = vec3(0.99, 0.28, 0.54);\n      ear_inner_col = vec3(0.99, 0.34, 0.58);\n      blush_col = vec3(1.00, 0.28, 0.56);\n    }\n    primary_col = applyFurTheme(primary_col, u_fur_theme);\n  }\n\n  float d_torso = sdEllipsoid(bp - vec3(0.0, -0.22, -0.02), vec3(0.54, 0.44, 0.42));\n  vec3 torso_col = primary_col;\n  if (shade) {\n    if (is_panda) {\n      float band = smoothstep(-0.08, 0.02, bp.y + 0.14);\n      torso_col = mix(primary_col, vec3(0.06, 0.07, 0.10), band * 0.95);\n    } else if (is_penguin || is_koala) {\n      float belly = smoothstep(0.36, 0.16, length((bp - vec3(0.0, -0.24, 0.24)) * vec3(0.95, 0.82, 1.0)));\n      torso_col = mix(primary_col, vec3(0.98, 0.99, 1.00), belly * 0.95);\n    } else if (is_red_panda) {\n      float chest = smoothstep(0.34, 0.14, length(bp - vec3(0.0, -0.24, 0.26)));\n      torso_col = mix(primary_col, vec3(0.14, 0.09, 0.09), chest * 0.92);\n    }\n  }\n  Hit pet = Hit(d_torso, torso_col, (is_bot ? 0.22 : 0.36), 0.0);\n\n  if (is_bot) {\n    float d_head = sdRoundBox(hp, vec3(0.42, 0.32, 0.28), 0.15);\n    pet = opSmoothUnion(pet, Hit(d_head, primary_col, 0.20, 0.0), 0.08);\n    vec3 ear_p = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.57, 0.02, 0.0);\n    pet = opUnion(pet, Hit(sdEllipsoid(ear_p, vec3(0.10, 0.17, 0.17)), secondary_col, 0.24, 0.0));\n    vec3 bot_accent = (u_pat_energy > 0.1)\n      ? vec3(1.0, 0.52, 0.80)\n      : mix(vec3(0.32, 0.86, 1.0), vec3(1.0, 0.82, 0.24), u_fever);\n    pet = opUnion(pet, Hit(sdEllipsoid(ear_p - vec3(0.065, 0.0, 0.0), vec3(0.045, 0.105, 0.105)), bot_accent, 0.14, 0.95));\n    if (u_headwear_id == 0u || u_headwear_id == 1u || u_headwear_id == 5u) {\n      float ant_sway = sin(t * 3.2) * 0.06 + u_look_xy.x * 0.08;\n      pet = opUnion(pet, Hit(sdCapsule(hp, vec3(0.0, 0.44, 0.0), vec3(ant_sway, 0.65, 0.0), 0.024), secondary_col, 0.25, 0.0));\n      pet = opUnion(pet, Hit(sdSphere(hp - vec3(ant_sway, 0.69, 0.0), 0.070), bot_accent, 0.10, 1.1));\n    }\n    pet = opUnion(pet, Hit(sdRoundBox(hp - vec3(0.0, 0.01, 0.36), vec3(0.35, 0.21, 0.08), 0.085), vec3(0.04, 0.06, 0.11), 0.05, 0.0));\n    float eye_h = mix(0.072, 0.014, max(blink, u_pat_energy * 0.65));\n    vec3 led_p = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.16, 0.04, 0.525);\n    pet = opUnion(pet, Hit(sdEllipsoid(led_p, vec3(0.058, eye_h, 0.024)), bot_accent, 0.08, 1.45));\n    float d_smile = sdCapsule(vec3(abs(hp.x), hp.y, hp.z), vec3(0.0, -0.095, 0.528), vec3(0.068, -0.068, 0.522), 0.016);\n    pet = opUnion(pet, Hit(d_smile, bot_accent, 0.08, 1.25));\n  } else {\n    vec3 head_rad = is_axolotl\n      ? vec3(0.59, 0.36, 0.43)\n      : (is_puppy ? vec3(0.58, 0.41, 0.43)\n      : (is_bunny ? vec3(0.49, 0.46, 0.44)\n      : (is_penguin ? vec3(0.48, 0.43, 0.43)\n      : (is_capybara ? vec3(0.50, 0.41, 0.52)\n      : (is_fox ? vec3(0.51, 0.42, 0.44)\n      : (is_unicorn ? vec3(0.48, 0.44, 0.46)\n      : ((is_panda || is_bear || is_koala) ? vec3(0.56, 0.45, 0.46) : vec3(0.53, 0.44, 0.45))))))));\n    float d_head = sdEllipsoid(hp, head_rad);\n\n    if (is_capybara) {\n      float d_snout = sdRoundBox(hp - vec3(0.0, -0.095, 0.32), vec3(0.165, 0.092, 0.125), 0.085);\n      d_head = smin(d_head, d_snout, 0.09);\n    } else if (is_fox) {\n      float d_muz = sdEllipsoid(hp - vec3(0.0, -0.065, 0.37), vec3(0.145, 0.095, 0.175));\n      d_head = smin(d_head, d_muz, 0.08);\n    } else if (is_shiba || is_red_panda) {\n      vec3 sc = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.34, -0.10, 0.18);\n      d_head = smin(d_head, sdEllipsoid(sc, vec3(0.25, 0.175, 0.195)), 0.12);\n    } else if (is_unicorn) {\n      float d_pmuz = sdEllipsoid(hp - vec3(0.0, -0.080, 0.36), vec3(0.175, 0.115, 0.155));\n      d_head = smin(d_head, d_pmuz, 0.09);\n    } else if (is_penguin) {\n      d_head = smin(d_head, sdEllipsoid(hp - vec3(0.0, -0.22, 0.02), vec3(0.48, 0.30, 0.42)), 0.14);\n    } else if (!is_axolotl) {\n      vec3 cheek_p = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.25, -0.08, 0.21);\n      d_head = smin(d_head, sdEllipsoid(cheek_p, vec3(0.24, 0.175, 0.195)), 0.15);\n    }\n\n    vec3 head_col = primary_col;\n    if (shade) {\n      if (u_character == 0u) {\n        float f_y = smoothstep(0.14, 0.24, hp.y) * smoothstep(0.40, 0.28, hp.y) * smoothstep(0.15, 0.36, hp.z);\n        float st_c = smoothstep(0.032, 0.010, abs(hp.x));\n        float st_s = smoothstep(0.030, 0.010, abs(abs(hp.x) - 0.105));\n        head_col = mix(head_col, vec3(0.84, 0.62, 0.38), f_y * saturate(st_c + st_s) * 0.72);\n      } else if (is_calico) {\n        float caramel = smoothstep(0.40, 0.18, length(hp - vec3(-0.24, 0.22, 0.20)));\n        float cocoa = smoothstep(0.36, 0.16, length(hp - vec3(0.30, 0.18, 0.16)));\n        head_col = mix(head_col, vec3(0.90, 0.42, 0.12), caramel * 0.96);\n        head_col = mix(head_col, vec3(0.18, 0.10, 0.09), cocoa * 0.95);\n      } else if (is_shiba) {\n        float mask_muzzle = smoothstep(0.02, -0.12, hp.y - 0.16 * hp.z + 0.05)\n          + smoothstep(0.20, 0.38, hp.z) * smoothstep(0.08, -0.05, hp.y);\n        float mask_brow = smoothstep(0.085, 0.036, length(vec3(abs(hp.x) - 0.165, hp.y - 0.165, hp.z - 0.39)));\n        head_col = mix(head_col, vec3(0.99, 0.95, 0.89), saturate(mask_muzzle + mask_brow));\n      } else if (is_panda) {\n        vec3 pp = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.195, 0.03, 0.38);\n        pp.xy = rot2(0.28) * pp.xy;\n        float patch_m = smoothstep(0.155, 0.110, length(pp * vec3(0.90, 1.12, 0.85)));\n        head_col = mix(head_col, vec3(0.05, 0.06, 0.09), patch_m * 0.97);\n      } else if (is_fox) {\n        float mask_cheeks = smoothstep(0.04, -0.10, hp.y - 0.12 * hp.z + 0.03);\n        head_col = mix(head_col, vec3(0.99, 0.97, 0.97), saturate(mask_cheeks));\n      } else if (is_capybara) {\n        float snout_shade = smoothstep(0.26, 0.50, hp.z) * smoothstep(0.14, -0.06, hp.y);\n        head_col = mix(head_col, vec3(0.38, 0.24, 0.15), snout_shade * 0.74);\n      } else if (is_red_panda) {\n        float rp_muzzle = smoothstep(0.02, -0.12, hp.y - 0.14 * hp.z + 0.04);\n        float rp_brow = smoothstep(0.095, 0.040, length(vec3(abs(hp.x) - 0.17, hp.y - 0.16, hp.z - 0.39)));\n        float rp_tear = smoothstep(0.080, 0.032, length((vec3(abs(hp.x) - 0.19, hp.y + 0.07, hp.z - 0.40)) * vec3(1.45, 0.65, 1.0)));\n        head_col = mix(head_col, vec3(0.99, 0.96, 0.92), saturate(rp_muzzle + rp_brow));\n        head_col = mix(head_col, vec3(0.18, 0.09, 0.08), rp_tear * 0.94);\n      } else if (is_penguin) {\n        float l_lobe = smoothstep(0.26, 0.20, length(hp - vec3(-0.14, 0.04, 0.34)));\n        float r_lobe = smoothstep(0.26, 0.20, length(hp - vec3( 0.14, 0.04, 0.34)));\n        float chin = smoothstep(0.30, 0.22, length((hp - vec3(0.0, -0.10, 0.34)) * vec3(0.85, 1.10, 0.90)));\n        head_col = mix(head_col, vec3(0.98, 0.99, 1.00), saturate(l_lobe + r_lobe + chin));\n      } else if (is_lamb) {\n        float face_m = smoothstep(0.41, 0.27, length((hp - vec3(0.0, -0.05, 0.34)) * vec3(0.96, 1.06, 0.90)));\n        head_col = mix(head_col, vec3(0.96, 0.78, 0.66), face_m * 0.96);\n      }\n      float blush_x = is_axolotl ? 0.325 : (is_puppy ? 0.310 : 0.285);\n      float blush_d = length(vec3(abs(hp.x) - blush_x, hp.y + 0.055, hp.z - (is_capybara ? 0.40 : 0.37)));\n      head_col = mix(head_col, blush_col, smoothstep(0.155, 0.028, blush_d) * saturate(0.72 + 0.24 * u_pat_energy));\n    }\n    pet = opSmoothUnion(pet, Hit(d_head, head_col, (is_lamb ? 0.42 : 0.35), 0.0), is_penguin ? 0.16 : 0.11);\n\n    // Species-specific sculpted ears / gills / wool halo / unicorn horn / eucalyptus\n    if (is_axolotl) {\n      float gill_sway = sin(t * 3.0) * 0.05 + impact * 0.08;\n      vec3 ax = vec3(abs(hp.x), hp.y, hp.z);\n      float d_g1 = sdCapsule(ax, vec3(0.48, 0.20, 0.02), vec3(0.84, 0.35 + gill_sway, 0.04), 0.046);\n      float d_g2 = sdCapsule(ax, vec3(0.51, 0.05, 0.02), vec3(0.89, 0.07 + gill_sway * 0.6, 0.04), 0.048);\n      float d_g3 = sdCapsule(ax, vec3(0.48, -0.09, 0.02), vec3(0.82, -0.20 - gill_sway * 0.5, 0.04), 0.044);\n      float d_fr1 = sdSphere(ax - vec3(0.68, 0.34 + gill_sway * 0.7, 0.03), 0.056);\n      float d_fr2 = sdSphere(ax - vec3(0.73, 0.14 + gill_sway * 0.5, 0.03), 0.058);\n      float d_fr3 = sdSphere(ax - vec3(0.69, -0.10 - gill_sway * 0.4, 0.03), 0.054);\n      float d_gills = smin(min(d_g1, min(d_g2, d_g3)), min(d_fr1, min(d_fr2, d_fr3)), 0.028);\n      pet = opSmoothUnion(pet, Hit(d_gills, secondary_col, 0.28, 0.14), 0.04);\n    } else if (is_penguin) {\n      float d_tuft = sdEllipsoid(hp - vec3(0.0, 0.43, 0.02), vec3(0.075, 0.065, 0.070));\n      pet = opSmoothUnion(pet, Hit(d_tuft, primary_col, 0.32, 0.0), 0.04);\n    } else if (is_bunny) {\n      float ear_sway = sin(t * 2.6) * 0.05 + impact * 0.12 + u_pat_energy * 0.10;\n      vec3 el = vec3(-hp.x, hp.y, hp.z) - vec3(0.21, 0.37, -0.02);\n      el.xy = rot2(-0.18 - ear_sway) * el.xy;\n      el.yz = rot2(-0.08) * el.yz;\n      float d_el = smin(sdCapsule(el, vec3(0.0), vec3(0.04, 0.41, -0.04), 0.102),\n        sdEllipsoid(el - vec3(0.04, 0.41, -0.04), vec3(0.102, 0.14, 0.082)), 0.06);\n      float d_inl = sdCapsule(el - vec3(0.0, 0.01, 0.058), vec3(0.0, 0.03, 0.0), vec3(0.035, 0.33, -0.02), 0.060);\n      vec3 er = vec3(hp.x, hp.y, hp.z) - vec3(0.21, 0.37, -0.02);\n      er.xy = rot2(-0.22 - ear_sway * 0.8) * er.xy;\n      float d_er = smin(sdCapsule(er, vec3(0.0), vec3(0.03, 0.22, 0.00), 0.102),\n        sdCapsule(er, vec3(0.03, 0.22, 0.00), vec3(0.21, 0.13 - ear_sway * 0.14, 0.10), 0.098), 0.045);\n      pet = opSmoothUnion(pet, Hit(min(d_el, d_er), primary_col, 0.34, 0.0), 0.07);\n      pet = opUnion(pet, Hit(d_inl, ear_inner_col, 0.42, 0.0));\n    } else if (is_puppy) {\n      float ear_flap = sin(t * 2.5) * 0.08 + impact * 0.22 + u_pat_energy * 0.16;\n      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.45, 0.08, -0.02);\n      ep.xy = rot2(-0.35 + ear_flap) * ep.xy;\n      float d_ear = smin(sdCapsule(ep, vec3(0.0), vec3(0.42, -0.23, 0.06), 0.125),\n        sdEllipsoid(ep - vec3(0.44, -0.25, 0.07), vec3(0.17, 0.13, 0.11)), 0.11);\n      pet = opSmoothUnion(pet, Hit(d_ear, primary_col, 0.34, 0.0), 0.08);\n    } else if (is_panda || is_bear || is_koala) {\n      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(is_koala ? 0.46 : 0.38, is_koala ? 0.26 : 0.36, -0.02);\n      vec3 bear_ear_col = is_panda ? vec3(0.05, 0.06, 0.09) : primary_col;\n      float ear_r = is_koala ? 0.245 : (is_bear ? 0.175 : 0.165);\n      pet = opSmoothUnion(pet, Hit(sdEllipsoid(ep, vec3(ear_r, ear_r, 0.120)), bear_ear_col, 0.44, 0.0), 0.06);\n      if (is_bear || is_koala) {\n        float in_r = is_koala ? 0.175 : 0.105;\n        float d_in = sdEllipsoid(ep - vec3(0.0, -0.01, 0.074), vec3(in_r, in_r, 0.058));\n        if (is_koala) {\n          d_in = smin(d_in, sdSphere(ep - vec3(0.12, -0.08, 0.05), 0.105), 0.04);\n          d_in = smin(d_in, sdSphere(ep - vec3(0.08, 0.10, 0.04), 0.095), 0.04);\n        }\n        pet = opUnion(pet, Hit(d_in, ear_inner_col, 0.52, 0.0));\n      }\n      if (is_koala) {\n        vec3 eu = hp - vec3(-0.46, 0.46, 0.08);\n        eu.xy = rot2(0.45) * eu.xy;\n        float d_eu = min(sdEllipsoid(eu, vec3(0.065, 0.110, 0.024)),\n          sdEllipsoid(eu - vec3(0.075, -0.04, 0.02), vec3(0.052, 0.085, 0.022)));\n        pet = opUnion(pet, Hit(d_eu, vec3(0.28, 0.72, 0.46), 0.36, 0.04));\n      }\n    } else if (is_fox || is_red_panda) {\n      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.32, 0.30, 0.01);\n      ep.xy = rot2(-0.40) * ep.xy;\n      float d_ear = sdRoundCone(ep, is_fox ? 0.175 : 0.165, 0.028, is_red_panda ? 0.28 : 0.37);\n      vec3 fox_ear_col = shade\n        ? (is_red_panda\n            ? mix(primary_col, vec3(0.99, 0.97, 0.95), smoothstep(0.08, 0.18, ep.y))\n            : mix(primary_col, vec3(0.99, 0.97, 0.97), smoothstep(0.20, 0.33, ep.y)))\n        : primary_col;\n      pet = opSmoothUnion(pet, Hit(d_ear, fox_ear_col, 0.35, 0.0), 0.07);\n      pet = opUnion(pet, Hit(sdRoundCone(ep - vec3(0.0, 0.02, 0.080), 0.095, 0.016, is_fox ? 0.25 : 0.21),\n        is_red_panda ? vec3(0.22, 0.13, 0.11) : ear_inner_col, 0.44, 0.0));\n    } else if (is_capybara) {\n      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.34, 0.33, -0.14);\n      ep.xy = rot2(-0.35) * ep.xy;\n      pet = opSmoothUnion(pet, Hit(sdEllipsoid(ep, vec3(0.095, 0.105, 0.072)), primary_col, 0.42, 0.0), 0.05);\n      pet = opUnion(pet, Hit(sdEllipsoid(ep - vec3(0.0, -0.01, 0.044), vec3(0.056, 0.062, 0.035)), ear_inner_col, 0.48, 0.0));\n    } else if (is_lamb) {\n      float d_wool = sdSphere(hp - vec3(0.0, 0.42, 0.10), 0.190);\n      d_wool = smin(d_wool, sdSphere(vec3(abs(hp.x), hp.y, hp.z) - vec3(0.22, 0.36, 0.06), 0.170), 0.05);\n      d_wool = smin(d_wool, sdSphere(vec3(abs(hp.x), hp.y, hp.z) - vec3(0.36, 0.22, 0.00), 0.155), 0.05);\n      d_wool = smin(d_wool, sdSphere(vec3(abs(hp.x), hp.y, hp.z) - vec3(0.40, 0.04, -0.02), 0.145), 0.05);\n      pet = opSmoothUnion(pet, Hit(d_wool, primary_col, 0.58, 0.0), 0.05);\n      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.46, 0.06, 0.02);\n      ep.xy = rot2(-0.48) * ep.xy;\n      pet = opSmoothUnion(pet, Hit(sdEllipsoid(ep - vec3(0.13, -0.04, 0.0), vec3(0.175, 0.082, 0.068)), primary_col, 0.42, 0.0), 0.05);\n      pet = opUnion(pet, Hit(sdEllipsoid(ep - vec3(0.13, -0.05, 0.044), vec3(0.115, 0.044, 0.032)), ear_inner_col, 0.46, 0.0));\n    } else if (is_unicorn) {\n      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.30, 0.32, 0.00);\n      ep.xy = rot2(-0.34) * ep.xy;\n      pet = opSmoothUnion(pet, Hit(sdRoundCone(ep, 0.120, 0.026, 0.25), primary_col, 0.34, 0.0), 0.06);\n      pet = opUnion(pet, Hit(sdRoundCone(ep - vec3(0.0, 0.02, 0.065), 0.064, 0.014, 0.16), ear_inner_col, 0.42, 0.0));\n      vec3 hnp = hp - vec3(0.0, 0.36, 0.23);\n      hnp.yz = rot2(-0.34) * hnp.yz;\n      float spiral = sin(atan(hnp.z, hnp.x) * 2.0 + hnp.y * 30.0) * 0.010;\n      float d_horn = sdRoundCone(hnp, 0.082, 0.014, 0.42) - spiral;\n      vec3 horn_col = shade ? mix(vec3(1.00, 0.78, 0.26), vec3(1.00, 0.96, 0.78), smoothstep(0.0, 0.42, hnp.y)) : vec3(1.00, 0.82, 0.36);\n      pet = opUnion(pet, Hit(d_horn, horn_col, 0.08, 0.42));\n      float d_mane1 = smin(sdSphere(hp - vec3(-0.16, 0.36, 0.20), 0.125), sdSphere(hp - vec3(-0.32, 0.24, 0.16), 0.115), 0.04);\n      pet = opSmoothUnion(pet, Hit(d_mane1, vec3(1.00, 0.54, 0.82), 0.36, 0.10), 0.04);\n      pet = opSmoothUnion(pet, Hit(sdSphere(hp - vec3(0.16, 0.34, 0.18), 0.105), vec3(0.54, 0.88, 1.00), 0.36, 0.10), 0.04);\n      pet = opSmoothUnion(pet, Hit(sdSphere(hp - vec3(-0.38, 0.08, 0.14), 0.110), vec3(1.00, 0.84, 0.44), 0.36, 0.10), 0.04);\n    } else {\n      vec3 ep = vec3(abs(hp.x), hp.y, hp.z) - vec3(0.31, 0.28, 0.02);\n      ep.xy = rot2(-0.36) * ep.xy;\n      float ear_h = is_shiba ? 0.25 : 0.22;\n      vec3 outer_ear_col = primary_col;\n      if (shade && is_calico) {\n        outer_ear_col = (hp.x < 0.0) ? vec3(0.90, 0.42, 0.12) : vec3(0.18, 0.10, 0.09);\n      }\n      pet = opSmoothUnion(pet, Hit(sdRoundCone(ep, 0.14, 0.04, ear_h), outer_ear_col, 0.36, 0.0), 0.07);\n      pet = opUnion(pet, Hit(sdRoundCone(ep - vec3(0.0, 0.02, 0.072), 0.082, 0.022, ear_h * 0.72), ear_inner_col, 0.44, 0.0));\n    }\n\n    // Species-distinct glossy eyes\n    float eye_x = is_axolotl ? 0.245 : (is_koala ? 0.225 : (is_capybara ? 0.215 : (is_puppy ? 0.210 : 0.195)));\n    float eye_y = is_capybara ? 0.115 : (is_axolotl ? 0.055 : (is_koala ? 0.025 : 0.040));\n    float eye_z = is_capybara ? 0.430 : (is_axolotl ? 0.390 : 0.402);\n    vec3 eye_p = vec3(abs(hp.x), hp.y, hp.z) - vec3(eye_x, eye_y, eye_z);\n    if (is_fox) {\n      eye_p.xy = rot2(-0.22) * eye_p.xy;\n    }\n    float base_squint = is_capybara ? 0.62 : 0.0;\n    float happy_squint = max(blink, max(u_pat_energy * 0.78, base_squint));\n    float eye_ry = mix(is_puppy ? 0.082 : 0.074, 0.016, happy_squint);\n    float d_eye = sdEllipsoid(eye_p, vec3(is_capybara ? 0.078 : 0.066, eye_ry, 0.052));\n    vec3 eye_col = vec3(0.04, 0.04, 0.06);\n    float eye_em = 0.0;\n    if (shade) {\n      if (is_puppy) eye_col = vec3(0.12, 0.54, 0.98);\n      else if (is_fox || is_unicorn) eye_col = vec3(0.46, 0.20, 0.64);\n      else if (is_bunny) eye_col = vec3(0.24, 0.13, 0.18);\n      float spec1 = smoothstep(0.024, 0.009, length(eye_p - vec3(-0.022, 0.026, 0.044)));\n      float spec2 = smoothstep(0.013, 0.005, length(eye_p - vec3(0.020, -0.018, 0.045)));\n      float sparkle = saturate(spec1 + spec2 * 0.85) * (1.0 - happy_squint);\n      eye_col = mix(eye_col, vec3(1.0), sparkle);\n      eye_em = sparkle * 0.65;\n    }\n    pet = opUnion(pet, Hit(d_eye, eye_col, 0.03, eye_em));\n\n    // Character-specific beak / snout / nose / mouth\n    if (is_penguin) {\n      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.038, 0.465), vec3(0.098, 0.052, 0.092)), vec3(1.00, 0.64, 0.10), 0.12, 0.0));\n    } else if (is_capybara) {\n      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.022, 0.515), vec3(0.068, 0.032, 0.034)), vec3(0.14, 0.09, 0.07), 0.14, 0.0));\n      vec3 mp = vec3(abs(hp.x), hp.y, hp.z);\n      float d_m = min(sdCapsule(mp, vec3(0.0, -0.054, 0.510), vec3(0.0, -0.112, 0.506), 0.012),\n        sdCapsule(mp, vec3(0.0, -0.112, 0.506), vec3(0.064, -0.128, 0.498), 0.012));\n      pet = opUnion(pet, Hit(d_m, vec3(0.16, 0.10, 0.08), 0.28, 0.0));\n    } else if (is_koala) {\n      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.012, 0.462), vec3(0.078, 0.110, 0.056)), vec3(0.09, 0.10, 0.13), 0.26, 0.0));\n      vec3 mp = vec3(abs(hp.x), hp.y, hp.z);\n      pet = opUnion(pet, Hit(sdCapsule(mp, vec3(0.0, -0.122, 0.442), vec3(0.058, -0.134, 0.432), 0.012), vec3(0.18, 0.18, 0.22), 0.30, 0.0));\n    } else if (is_axolotl) {\n      vec3 mp = vec3(abs(hp.x), hp.y, hp.z);\n      float d_m = min(sdCapsule(mp, vec3(0.0, -0.068, 0.436), vec3(0.110, -0.044, 0.418), 0.013),\n        sdCapsule(mp, vec3(0.110, -0.044, 0.418), vec3(0.168, -0.008, 0.398), 0.012));\n      pet = opUnion(pet, Hit(d_m, vec3(0.42, 0.14, 0.26), 0.24, 0.0));\n    } else if (is_bear) {\n      pet = opSmoothUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.062, 0.428), vec3(0.162, 0.116, 0.122)), vec3(0.98, 0.91, 0.76), 0.40, 0.0), 0.05);\n      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.014, 0.535), vec3(0.052, 0.036, 0.038)), vec3(0.16, 0.09, 0.07), 0.10, 0.0));\n      vec3 mp = vec3(abs(hp.x), hp.y, hp.z);\n      pet = opUnion(pet, Hit(sdCapsule(mp, vec3(0.0, -0.054, 0.532), vec3(0.048, -0.084, 0.522), 0.012), vec3(0.20, 0.12, 0.10), 0.28, 0.0));\n    } else if (is_unicorn) {\n      vec3 up_m = vec3(abs(hp.x), hp.y, hp.z);\n      float d_un = min(sdSphere(up_m - vec3(0.044, -0.038, 0.498), 0.015),\n        sdCapsule(up_m, vec3(0.0, -0.098, 0.498), vec3(0.066, -0.082, 0.484), 0.011));\n      pet = opUnion(pet, Hit(d_un, vec3(0.54, 0.30, 0.58), 0.26, 0.0));\n    } else if (is_lamb) {\n      vec3 mp = vec3(abs(hp.x), hp.y, hp.z);\n      float d_v = min(sdCapsule(mp, vec3(0.0, -0.032, 0.448), vec3(0.026, -0.010, 0.446), 0.012),\n        min(sdCapsule(mp, vec3(0.0, -0.032, 0.448), vec3(0.0, -0.072, 0.446), 0.011),\n            sdCapsule(mp, vec3(0.0, -0.072, 0.446), vec3(0.044, -0.088, 0.438), 0.011)));\n      pet = opUnion(pet, Hit(d_v, vec3(0.56, 0.28, 0.30), 0.28, 0.0));\n    } else if (is_shiba) {\n      pet = opSmoothUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.06, 0.41), vec3(0.13, 0.09, 0.11)), vec3(0.98, 0.94, 0.87), 0.36, 0.0), 0.06);\n      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.01, 0.50), vec3(0.046, 0.032, 0.035)), vec3(0.08, 0.07, 0.08), 0.08, 0.0));\n      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.13, 0.48), vec3(0.040, 0.050, 0.026)), vec3(1.0, 0.44, 0.56), 0.22, 0.0));\n    } else {\n      vec3 nose_col = (is_panda || is_red_panda) ? vec3(0.08, 0.08, 0.12)\n        : (is_fox ? vec3(0.28, 0.16, 0.22) : vec3(0.98, 0.42, 0.58));\n      float nose_z = is_fox ? 0.520 : 0.450;\n      pet = opUnion(pet, Hit(sdEllipsoid(hp - vec3(0.0, -0.018, nose_z), vec3(0.036, 0.024, 0.026)), nose_col, 0.14, 0.0));\n      vec3 mp_m = vec3(abs(hp.x), hp.y, hp.z);\n      float d_mouth = sdCapsule(mp_m, vec3(0.0, -0.056, nose_z - 0.004), vec3(0.042, -0.082, nose_z - 0.012), 0.012);\n      d_mouth = min(d_mouth, sdCapsule(mp_m, vec3(0.042, -0.082, nose_z - 0.012), vec3(0.080, -0.054, nose_z - 0.024), 0.012));\n      pet = opUnion(pet, Hit(d_mouth, vec3(0.24, 0.16, 0.19), 0.28, 0.0));\n    }\n  }\n\n  pet = opUnion(pet, mapHeadwear(hp, t, shade));\n\n  // 5. Articulated 3D Paws: Left Paw on Mouse, Right Paw Aiming at Active Key\n  vec3 paw_col = (is_shiba || is_panda || is_fox || is_red_panda || is_capybara) ? secondary_col : primary_col;\n\n  float lr_shift = (u_mouse_right - u_mouse_left) * 0.028;\n  vec3 mouse_shoulder = vec3(-0.44, -0.14 + trick_hop * 0.65, 0.05);\n  vec3 mouse_hand = mouse_center + vec3(0.02 + lr_shift, 0.105 - mouse_click * 0.024 + trick_hop * 0.45, -0.05);\n  float d_mpaw = sdCapsule(p, mouse_shoulder, mouse_hand, is_penguin ? 0.085 : 0.108);\n  pet = opSmoothUnion(pet, Hit(d_mpaw, paw_col, (is_bot ? 0.22 : 0.35), 0.0), 0.06);\n\n  vec3 k_local = vec3(\n    u_key_target_xz.x,\n    mix(0.285, 0.148, u_key_press) + trick_hop * 0.45,\n    u_key_target_xz.y - mix(0.055, 0.0, u_key_press)\n  );\n  k_local.yz = rot2(-0.28) * k_local.yz;\n  k_local.xz = rot2(0.10) * k_local.xz;\n  vec3 kb_hand = kb_origin + k_local;\n\n  vec3 kb_shoulder = vec3(0.28, -0.14 + trick_hop * 0.65, 0.05);\n  float d_kpaw = sdCapsule(p, kb_shoulder, kb_hand, is_penguin ? 0.085 : 0.105);\n  pet = opSmoothUnion(pet, Hit(d_kpaw, paw_col, (is_bot ? 0.22 : 0.35), 0.0), 0.06);\n\n  if (!is_bot && !is_penguin) {\n    float d_kpad = sdSphere(p - (kb_hand + vec3(0.0, -0.030, 0.082)), 0.038);\n    pet = opUnion(pet, Hit(d_kpad, ear_inner_col, 0.32, 0.0));\n  }\n\n  return opUnion(scene, pet);\n}\n\nvec3 calcNormal(vec3 p) {\n  const vec2 e = vec2(0.0024, -0.0024);\n  return normalize(\n    e.xyy * mapScene(p + e.xyy, false).d +\n    e.yyx * mapScene(p + e.yyx, false).d +\n    e.yxy * mapScene(p + e.yxy, false).d +\n    e.xxx * mapScene(p + e.xxx, false).d\n  );\n}\n\nfloat calcAO(vec3 pos, vec3 nor) {\n  float occ = 0.0;\n  float sca = 1.0;\n  for (int i = 0; i < 3; i++) {\n    float h = 0.035 + 0.13 * float(i);\n    float d = mapScene(pos + h * nor, false).d;\n    occ += (h - d) * sca;\n    sca *= 0.70;\n  }\n  return clamp(1.0 - 2.1 * occ, 0.20, 1.0);\n}\n\nfloat calcSoftShadow(vec3 ro, vec3 rd) {\n  float res = 1.0;\n  float t = 0.045;\n  for (int i = 0; i < 12; i++) {\n    float h = mapScene(ro + rd * t, false).d;\n    res = min(res, 6.2 * h / t);\n    t += clamp(h, 0.028, 0.22);\n    if (res < 0.04 || t > 2.2) break;\n  }\n  return clamp(res, 0.30, 1.0);\n}\n\nvoid main() {\n  vec2 res = max(u_resolution, vec2(1.0));\n  float scale_ref = max(min(res.x, res.y), res.x * 0.56);\n  vec2 p = (2.0 * gl_FragCoord.xy - res) / scale_ref;\n\n  vec3 ta = vec3(-0.04, 0.00, 0.14);\n  vec3 cam_off = vec3(0.02, 0.70, 3.08);\n  cam_off.xz = rot2(u_turn_angle) * cam_off.xz;\n  vec3 ro = ta + cam_off;\n\n  vec3 ww = normalize(ta - ro);\n  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));\n  vec3 vv = cross(uu, ww);\n  vec3 rd = normalize(p.x * uu + p.y * vv + 2.04 * ww);\n\n  vec3 inv_rd = 1.0 / vec3(\n    abs(rd.x) < 1e-5 ? 1e-5 : rd.x,\n    abs(rd.y) < 1e-5 ? 1e-5 : rd.y,\n    abs(rd.z) < 1e-5 ? 1e-5 : rd.z\n  );\n  vec2 box_hit = intersectAABB(ro, inv_rd, vec3(-1.68, -0.76, -1.05), vec3(1.78, 1.48, 1.25));\n  if (box_hit.y < max(box_hit.x, 0.0)) {\n    fragColor = vec4(0.0);\n    return;\n  }\n\n  float t = max(box_hit.x - 0.02, 0.0);\n  float t_end = min(box_hit.y + 0.02, 7.2);\n  float min_d = 1e6;\n  bool hit = false;\n  for (int i = 0; i < 48; i++) {\n    vec3 pos = ro + rd * t;\n    float d = mapScene(pos, false).d;\n    min_d = min(min_d, d);\n    if (d < 0.0022) {\n      hit = true;\n      break;\n    }\n    t += d;\n    if (t > t_end) break;\n  }\n\n  if (!hit) {\n    float halo = smoothstep(0.055, 0.0, min_d) * 0.10;\n    fragColor = vec4(vec3(0.04, 0.05, 0.09) * halo, halo);\n    return;\n  }\n\n  vec3 pos = ro + rd * t;\n  Hit h = mapScene(pos, true);\n  vec3 nor = calcNormal(pos);\n  vec3 view_dir = -rd;\n\n  vec3 key_dir = normalize(vec3(0.55, 0.88, 0.72));\n  vec3 fill_dir = normalize(vec3(-0.70, 0.35, 0.50));\n  float ao = calcAO(pos, nor);\n  float shadow = calcSoftShadow(pos + nor * 0.010, key_dir);\n\n  float ndl = max(dot(nor, key_dir), 0.0);\n  float wrap_diff = clamp((dot(nor, key_dir) + 0.34) / 1.34, 0.0, 1.0);\n  float fill = max(dot(nor, fill_dir), 0.0) * 0.25;\n  float sky = (0.5 + 0.5 * nor.y) * 0.26;\n\n  vec3 half_vec = normalize(key_dir + view_dir);\n  float shininess = mix(96.0, 14.0, clamp(h.roughness, 0.0, 1.0));\n  float spec = pow(max(dot(nor, half_vec), 0.0), shininess) * mix(0.62, 0.12, h.roughness) * shadow;\n\n  float fresnel = pow(clamp(1.0 - max(dot(nor, view_dir), 0.0), 0.0, 1.0), 3.0);\n  vec3 rim_col = mix(\n    mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.62, 0.82), u_pat_energy),\n    vec3(1.0, 0.82, 0.28),\n    u_fever\n  );\n  float rim_strength = mix(0.24, 0.78, max(u_fever, u_pat_energy * 0.70));\n\n  vec3 lit = h.albedo * (\n    vec3(0.96, 0.93, 0.89) * wrap_diff * (0.42 + 0.58 * shadow) +\n    vec3(0.78, 0.85, 1.00) * (fill + sky) * ao\n  );\n  lit += vec3(1.0, 0.98, 0.96) * spec * (0.5 + 0.5 * ndl);\n  lit += rim_col * fresnel * rim_strength * ao;\n  lit += h.albedo * h.emissive;\n\n  lit *= 1.18;\n  lit = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);\n  lit = pow(clamp(lit, 0.0, 1.0), vec3(0.92));\n\n  fragColor = vec4(lit, 1.0);\n}\n";
  var VERT_SRC = "#version 300 es\nprecision highp float;\nconst vec2 POS[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));\nvoid main(){ gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0); }\n";

  var PETS = [
    { id: 0, slug: "cat", tier: "free", en: "Cream Cat", zh: "奶油团子猫", shortEn: "Cat", shortZh: "奶油猫", traitEn: "Soft cream coat · toasted tabby stripes", traitZh: "暖白奶油毛 · 软萌粉爪", preset: { hw: 7, prop: 1, kb: 0, muyu: 1 } },
    { id: 1, slug: "bunny", tier: "free", en: "Sakura Bunny", zh: "草莓长耳兔", shortEn: "Bunny", shortZh: "草莓兔", traitEn: "Asymmetric floppy ear · pastel blush", traitZh: "草莓牛奶耳 · 甜妹治愈系", preset: { hw: 10, prop: 8, kb: 1, muyu: 2 } },
    { id: 2, slug: "puppy", tier: "free", en: "Cinnamon Puppy", zh: "玉桂垂耳狗", shortEn: "Puppy", shortZh: "玉桂狗", traitEn: "Bouncy floppy ears · sky-blue eyes", traitZh: "长耳随手抖 · 天空蓝眼眸", preset: { hw: 1, prop: 8, kb: 0, muyu: 2 } },
    { id: 3, slug: "calico", tier: "free", en: "Milk-Tea Calico", zh: "三花奶盖猫", shortEn: "Calico", shortZh: "三花猫", traitEn: "Caramel & espresso asymmetric patches", traitZh: "焦糖三花斑 · 奶茶少女感", preset: { hw: 11, prop: 8, kb: 0, muyu: 1 } },
    { id: 8, slug: "capybara", tier: "free", en: "Chill Capybara", zh: "佛系卡皮巴拉", shortEn: "Capybara", shortZh: "卡皮巴拉", traitEn: "Zen boxy snout · unbothered king", traitZh: "淡定方鼻 · 情绪稳定之神", preset: { hw: 12, prop: 1, kb: 3, muyu: 1 } },
    { id: 9, slug: "bear", tier: "free", en: "Honey Bear", zh: "焦糖泰迪熊", shortEn: "Bear", shortZh: "泰迪熊", traitEn: "Plush round ears · honey muzzle", traitZh: "绒感圆熊耳 · 焦糖奶油吻", preset: { hw: 2, prop: 1, kb: 0, muyu: 1 } },
    { id: 14, slug: "koala", tier: "free", en: "Cozy Koala", zh: "桉叶小考拉", shortEn: "Koala", shortZh: "小考拉", traitEn: "Fluffy tufted ears · eucalyptus sprig", traitZh: "毛绒大圆耳 · 丝绒小黑鼻", preset: { hw: 0, prop: 1, kb: 3, muyu: 3 } },
    { id: 4, slug: "shiba", tier: "pro", en: "Shiba Inu", zh: "元气赤柴", shortEn: "Shiba", shortZh: "元气柴", traitEn: "Cheerful smile · warm oak desk", traitZh: "元气微笑脸 · 暖木桌搭", preset: { hw: 2, prop: 1, kb: 0, muyu: 4 } },
    { id: 5, slug: "panda", tier: "pro", en: "Matcha Panda", zh: "团团大熊猫", shortEn: "Panda", shortZh: "大熊猫", traitEn: "Velvet dark ears · matcha vibes", traitZh: "圆耳熊猫眼 · 抹茶清新风", preset: { hw: 0, prop: 8, kb: 3, muyu: 3 } },
    { id: 6, slug: "fox", tier: "pro", en: "Sakura Fox", zh: "樱花小狐狸", shortEn: "Fox", shortZh: "樱花狐", traitEn: "Peach blossom tips · amethyst eyes", traitZh: "樱粉白耳尖 · 紫晶星眸", preset: { hw: 10, prop: 8, kb: 1, muyu: 2 } },
    { id: 7, slug: "cyberbot", tier: "pro", en: "Dream Bot", zh: "星梦小机甲", shortEn: "Bot", shortZh: "小机甲", traitEn: "Pearl visor · glowing neon antenna", traitZh: "星梦荧光屏 · 赛博机甲感", preset: { hw: 3, prop: 5, kb: 4, muyu: 4 } },
    { id: 10, slug: "redpanda", tier: "pro", en: "Red Panda", zh: "焦糖小熊猫", shortEn: "Red Panda", shortZh: "小熊猫", traitEn: "White-rimmed ears · cinnamon stripes", traitZh: "白边尖圆耳 · 软萌泪痕斑", preset: { hw: 12, prop: 1, kb: 0, muyu: 1 } },
    { id: 11, slug: "penguin", tier: "pro", en: "Snow Penguin", zh: "雪糕小企鹅", shortEn: "Penguin", shortZh: "小企鹅", traitEn: "Heart snow mask · golden beak", traitZh: "心形雪白脸 · 暖橘小尖嘴", preset: { hw: 2, prop: 1, kb: 0, muyu: 3 } },
    { id: 12, slug: "lamb", tier: "pro", en: "Cloud Lamb", zh: "云朵小绵羊", shortEn: "Lamb", shortZh: "小绵羊", traitEn: "Marshmallow wool halo · pastel ears", traitZh: "棉花糖卷毛顶 · 温柔软绵绵", preset: { hw: 1, prop: 8, kb: 1, muyu: 2 } },
    { id: 13, slug: "unicorn", tier: "pro", en: "Starlight Unicorn", zh: "星梦独角兽", shortEn: "Unicorn", shortZh: "独角兽", traitEn: "Spiral gold horn · pastel mane", traitZh: "螺旋鎏金角 · 梦幻紫粉鬃", preset: { hw: 0, prop: 8, kb: 2, muyu: 2 } },
    { id: 15, slug: "axolotl", tier: "pro", en: "Kawaii Axolotl", zh: "粉萌六角恐龙", shortEn: "Axolotl", shortZh: "六角恐龙", traitEn: "Feathery coral gills · bubbly smile", traitZh: "珊瑚羽状鳃 · 治愈甜甜笑", preset: { hw: 10, prop: 8, kb: 1, muyu: 2 } }
  ];

  var PET_BY_ID = {};
  for (var pi = 0; pi < PETS.length; pi++) PET_BY_ID[PETS[pi].id] = PETS[pi];

  var MUYU_MAP = {
    wood: { id: 1, en: "Classic Sandwood", zh: "禅意檀木", popupEn: "Karma +1", popupZh: "功德 +1", timbreEn: "Warm hollow woodblock", timbreZh: "沉稳空腔木鱼声", charId: 8 },
    rose: { id: 2, en: "Rose Quartz", zh: "粉晶桃花", popupEn: "Luck +1", popupZh: "好运 +1", timbreEn: "Airy crystal chime", timbreZh: "空灵粉晶风铃声", charId: 15 },
    jade: { id: 3, en: "Imperial Jade", zh: "翡翠转运", popupEn: "Bug -1", popupZh: "Bug -1", timbreEn: "Clear jade resonance", timbreZh: "清越帝王玉磬声", charId: 5 },
    gold: { id: 4, en: "24K Cyber Gold", zh: "24K 招财金", popupEn: "Wealth +1", popupZh: "暴富 +1", timbreEn: "Golden temple bell", timbreZh: "鎏金古寺禅钟声", charId: 13 }
  };

  var CODE_TO_KEY_IDX = {
    Escape: 0, Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Digit5: 5, Digit6: 6, Digit7: 7, Digit8: 8, Digit9: 9, Digit0: 10, Minus: 11, Equal: 12, Backspace: 13,
    Tab: 14, KeyQ: 15, KeyW: 16, KeyE: 17, KeyR: 18, KeyT: 19, KeyY: 20, KeyU: 21, KeyI: 22, KeyO: 23, KeyP: 24, BracketLeft: 25, BracketRight: 26, Backslash: 27,
    CapsLock: 28, KeyA: 29, KeyS: 30, KeyD: 31, KeyF: 32, KeyG: 33, KeyH: 34, KeyJ: 35, KeyK: 36, KeyL: 37, Semicolon: 38, Quote: 39, Enter: 40,
    ShiftLeft: 41, KeyZ: 42, KeyX: 43, KeyC: 44, KeyV: 45, KeyB: 46, KeyN: 47, KeyM: 48, Comma: 49, Period: 50, Slash: 51, ShiftRight: 52,
    ControlLeft: 53, AltLeft: 54, MetaLeft: 55, Space: 56, MetaRight: 57, AltRight: 58, ArrowDown: 59, ArrowRight: 60
  };

  function keyboardKeyLocalXZ(keyIdx) {
    var UNIT_X = 0.094, UNIT_Z = 0.102, X0 = -7.5 * UNIT_X, Z0 = -2.5 * UNIT_Z;
    var row = 2, uCenter = 6.25;
    if (keyIdx <= 12) { row = 0; uCenter = keyIdx + 0.5; }
    else if (keyIdx === 13) { row = 0; uCenter = 14.0; }
    else if (keyIdx === 14) { row = 1; uCenter = 0.75; }
    else if (keyIdx <= 26) { row = 1; uCenter = 1.5 + (keyIdx - 15) + 0.5; }
    else if (keyIdx === 27) { row = 1; uCenter = 14.25; }
    else if (keyIdx === 28) { row = 2; uCenter = 0.875; }
    else if (keyIdx <= 39) { row = 2; uCenter = 1.75 + (keyIdx - 29) + 0.5; }
    else if (keyIdx === 40) { row = 2; uCenter = 13.875; }
    else if (keyIdx === 41) { row = 3; uCenter = 1.125; }
    else if (keyIdx <= 51) { row = 3; uCenter = 2.25 + (keyIdx - 42) + 0.5; }
    else if (keyIdx === 52) { row = 3; uCenter = 13.625; }
    else if (keyIdx === 53) { row = 4; uCenter = 0.625; }
    else if (keyIdx === 54) { row = 4; uCenter = 1.875; }
    else if (keyIdx === 55) { row = 4; uCenter = 3.125; }
    else if (keyIdx === 56) { row = 4; uCenter = 6.875; }
    else if (keyIdx === 57) { row = 4; uCenter = 10.625; }
    else if (keyIdx === 58) { row = 4; uCenter = 11.875; }
    else if (keyIdx === 59) { row = 4; uCenter = 13.125; }
    else { row = 4; uCenter = 14.375; }
    return [X0 + uCenter * UNIT_X, Z0 + (row + 0.5) * UNIT_Z];
  }

  // --- Authentic BoopMate Audio + Procedural WebAudio Synth ---
  var audioCtx = null;
  var audioBuffers = {};
  var audioLoading = false;
  var kalimbaStep = 0;

  function ensureAudio() {
    if (typeof window === "undefined") return null;
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === "suspended") {
      try { audioCtx.resume(); } catch (_) {}
    }
    if (!audioLoading) {
      audioLoading = true;
      var files = {
        thock0: ASSETS.sfx_thock0,
        thock1: ASSETS.sfx_thock1,
        kalimba: ASSETS.sfx_kalimba,
        muyu_gold: ASSETS.sfx_muyu_gold,
        purr: ASSETS.sfx_purr,
        chirp: ASSETS.sfx_chirp
      };
      Object.keys(files).forEach(function (k) {
        if (!files[k]) return;
        fetch(files[k]).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (buf) {
          if (!buf || !audioCtx) return;
          audioCtx.decodeAudioData(buf.slice(0), function (decoded) { audioBuffers[k] = decoded; }, function () {});
        }).catch(function () {});
      });
    }
    return audioCtx;
  }

  function playSample(key, gainVal, rate) {
    var ctx = ensureAudio();
    if (!ctx || !audioBuffers[key]) return false;
    var src = ctx.createBufferSource();
    src.buffer = audioBuffers[key];
    src.playbackRate.value = rate || 1.0;
    var g = ctx.createGain();
    g.gain.value = gainVal || 0.45;
    src.connect(g);
    g.connect(ctx.destination);
    src.start(0);
    return true;
  }

  function playTone(ctx, master, freq, endFreq, decay, amp, type) {
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + decay);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + decay);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + decay + 0.02);
  }

  function playMuyuSound(skin) {
    if (skin === "gold" && playSample("muyu_gold", 0.55, 1.0)) return;
    var ctx = ensureAudio();
    if (!ctx) return;
    var master = ctx.createGain();
    master.gain.setValueAtTime(0.42, ctx.currentTime);
    master.connect(ctx.destination);
    if (skin === "wood") {
      playTone(ctx, master, 385, 355, 0.17, 0.72, "sine");
      playTone(ctx, master, 730, 710, 0.09, 0.30, "sine");
      playTone(ctx, master, 165, 130, 0.06, 0.25, "sine");
    } else if (skin === "rose") {
      playTone(ctx, master, 420, 412, 0.16, 0.45, "sine");
      playTone(ctx, master, 523.25, 523.25, 0.32, 0.44, "sine");
      playTone(ctx, master, 1046.5, 1046.5, 0.20, 0.20, "sine");
    } else if (skin === "jade") {
      playTone(ctx, master, 440, 438, 0.26, 0.52, "sine");
      playTone(ctx, master, 659.25, 659.25, 0.19, 0.32, "sine");
      playTone(ctx, master, 1318.5, 1318.5, 0.10, 0.15, "sine");
    } else {
      playTone(ctx, master, 392, 390, 0.34, 0.54, "sine");
      playTone(ctx, master, 784, 784, 0.24, 0.28, "sine");
      playTone(ctx, master, 1174.66, 1174.66, 0.16, 0.16, "sine");
    }
  }

  function playPetBoopSound() {
    if (playSample(Math.random() > 0.5 ? "purr" : "chirp", 0.5, 0.98 + Math.random() * 0.06)) return;
    playAsmrSound("bubble");
  }

  function playAsmrSound(pack) {
    if (pack === "creamy") {
      var pick = (kalimbaStep++ % 2 === 0) ? "thock0" : "thock1";
      if (playSample(pick, 0.55, 0.96 + (kalimbaStep % 3) * 0.03)) return;
    }
    if (pack === "kalimba") {
      var ratios = [1.0, 1.122, 1.26, 1.498, 1.682];
      var r = ratios[kalimbaStep++ % ratios.length];
      if (playSample("kalimba", 0.48, r)) return;
    }
    var ctx = ensureAudio();
    if (!ctx) return;
    var master = ctx.createGain();
    master.gain.setValueAtTime(0.36, ctx.currentTime);
    master.connect(ctx.destination);
    if (pack === "creamy") {
      var base = [156, 168, 178][kalimbaStep++ % 3];
      playTone(ctx, master, base + 42, base, 0.065, 0.78, "sine");
      playTone(ctx, master, base * 4.1, base * 3.8, 0.028, 0.20, "triangle");
    } else if (pack === "bubble") {
      var b = [310, 360, 415][kalimbaStep++ % 3];
      playTone(ctx, master, b, b * 2.05, 0.07, 0.65, "sine");
    } else if (pack === "typewriter") {
      var len = Math.floor(ctx.sampleRate * 0.03);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.005));
      var noise = ctx.createBufferSource();
      noise.buffer = buf;
      var gn = ctx.createGain();
      gn.gain.setValueAtTime(0.45, ctx.currentTime);
      noise.connect(gn);
      gn.connect(master);
      noise.start(ctx.currentTime);
      playTone(ctx, master, 1120, 960, 0.045, 0.34, "triangle");
      playTone(ctx, master, 260, 190, 0.035, 0.26, "sine");
    } else if (pack === "kalimba") {
      var notes = [523.25, 587.33, 659.25, 783.99, 880.0];
      var f = notes[kalimbaStep++ % notes.length];
      playTone(ctx, master, f, f, 0.28, 0.60, "sine");
      playTone(ctx, master, f * 2, f * 2, 0.12, 0.18, "sine");
    } else {
      playMuyuSound("wood");
    }
  }

  // --- Real-Time 16-Pet WebGL2 GPU Renderer ---
  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error("WebGL2 shader error:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createPet3DStage(canvas, opts) {
    var state = {
      character: opts.character || 0,
      headwearId: opts.headwearId || 0,
      deskPropId: opts.deskPropId !== undefined ? opts.deskPropId : 1,
      furTheme: opts.furTheme || 0,
      kbTheme: opts.kbTheme || 0,
      deskTheme: opts.deskTheme || 0,
      muyuSkin: opts.muyuSkin || 0,
      fever: !!opts.fever,
      ambientDemo: !!opts.ambientDemo,
      turntable: !!opts.turntable
    };

    var anim = {
      targetLookX: 0.12, targetLookY: 0.05, smoothLookX: 0.12, smoothLookY: 0.05,
      mouseLeft: 0, mouseRight: 0, keyPress: 0, lastKeyIdx: 32,
      keyTargetXZ: keyboardKeyLocalXZ(32), smoothKeyXZ: keyboardKeyLocalXZ(32),
      keysLo: 0, keysHi: 0, smoothFever: 0, patEnergy: 0, muyuHit: 0,
      turnAngle: 0, targetTurn: 0, dragging: false, dragMoved: false, dragStartX: 0, dragStartTurn: 0,
      trickId: 0, trickPhase: 0, lastUserInputAt: 0
    };

    var gl = null;
    try {
      gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    } catch (_) { gl = null; }

    var fallbackImg = opts.fallbackEl || null;
    if (!gl) {
      if (fallbackImg) fallbackImg.hidden = false;
      canvas.hidden = true;
      return {
        setState: function (patch) { Object.assign(state, patch); if (fallbackImg && patch.fallbackSrc) fallbackImg.src = patch.fallbackSrc; },
        pressKey: function () {}, clickMouse: function () {}, pat: function () {}, strikeMuyu: function () {}, triggerTrick: function () {}, resetOrbit: function () {}
      };
    }

    var vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    var prog = (vs && fs) ? gl.createProgram() : null;
    if (!prog) {
      if (fallbackImg) fallbackImg.hidden = false;
      canvas.hidden = true;
      return { setState: function () {}, pressKey: function () {}, clickMouse: function () {}, pat: function () {}, strikeMuyu: function () {}, triggerTrick: function () {}, resetOrbit: function () {} };
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("WebGL2 link error:", gl.getProgramInfoLog(prog));
      if (fallbackImg) fallbackImg.hidden = false;
      canvas.hidden = true;
      return { setState: function () {}, pressKey: function () {}, clickMouse: function () {}, pat: function () {}, strikeMuyu: function () {}, triggerTrick: function () {}, resetOrbit: function () {} };
    }

    var vao = gl.createVertexArray();
    var loc = {};
    ["u_resolution","u_time","u_fever","u_look_xy","u_mouse_left","u_mouse_right","u_key_target_xz","u_key_press","u_last_key_idx","u_keys_lo","u_keys_hi","u_character","u_headwear_id","u_desk_prop_id","u_fur_theme","u_kb_theme","u_desk_theme","u_pat_energy","u_muyu_skin","u_muyu_hit","u_turn_angle","u_trick_id","u_trick_phase"].forEach(function (u) {
      loc[u] = gl.getUniformLocation(prog, u);
    });

    function onPointerMove(e) {
      if (anim.dragging) {
        var dx = e.clientX - anim.dragStartX;
        if (Math.abs(dx) > 5) anim.dragMoved = true;
        anim.targetTurn = anim.dragStartTurn + dx * 0.011;
        return;
      }
      var rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      var cx = rect.left + rect.width * 0.5;
      var cy = rect.top + rect.height * 0.5;
      anim.targetLookX = Math.max(-1, Math.min(1, (e.clientX - cx) / 380));
      anim.targetLookY = Math.max(-1, Math.min(1, -(e.clientY - cy) / 280));
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    canvas.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      anim.dragging = true;
      anim.dragMoved = false;
      anim.dragStartX = e.clientX;
      anim.dragStartTurn = anim.targetTurn;
    });
    window.addEventListener("pointerup", function () { anim.dragging = false; });

    canvas.addEventListener("click", function (e) {
      if (anim.dragMoved) return;
      var rect = canvas.getBoundingClientRect();
      var rx = (e.clientX - rect.left) / rect.width;
      var ry = (e.clientY - rect.top) / rect.height;
      anim.lastUserInputAt = performance.now();
      if (state.muyuSkin > 0 && rx > 0.68 && ry > 0.44) {
        anim.muyuHit = 1.0;
        if (opts.onMuyuTap) opts.onMuyuTap();
      } else if (rx < 0.34 && ry > 0.56) {
        anim.mouseLeft = 1.0;
        if (opts.onMouseClick) opts.onMouseClick("left");
      } else if (rx >= 0.34 && rx <= 0.68 && ry > 0.60) {
        var keys = [16, 17, 29, 30, 31, 32, 35, 56, 40];
        var chosen = keys[Math.floor(Math.random() * keys.length)];
        anim.lastKeyIdx = chosen;
        anim.keyTargetXZ = keyboardKeyLocalXZ(chosen);
        anim.keyPress = 1.0;
        if (opts.onKeyTap) opts.onKeyTap(chosen);
      } else {
        anim.patEnergy = 1.0;
        if (opts.onPat) opts.onPat();
      }
    });

    canvas.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      anim.mouseRight = 1.0;
      anim.lastUserInputAt = performance.now();
      if (opts.onMouseClick) opts.onMouseClick("right");
    });

    var isVisible = true;
    if (typeof IntersectionObserver !== "undefined") {
      var io = new IntersectionObserver(function (entries) {
        isVisible = entries[0] ? entries[0].isIntersecting : true;
      }, { threshold: 0.05 });
      io.observe(canvas);
    }

    function syncSize() {
      var rect = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      var w = Math.max(120, Math.round(rect.width * dpr));
      var h = Math.max(100, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }
    syncSize();
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(syncSize).observe(canvas);
    } else {
      window.addEventListener("resize", syncSize);
    }

    var DEMO_SEQ = [16, 29, 30, 31, 32, 35, 56, 40, 20, 33];
    var startMs = performance.now();
    var lastMs = startMs;

    function frame(nowMs) {
      window.requestAnimationFrame(frame);
      if (!isVisible) { lastMs = nowMs; return; }
      var dt = Math.max(0.001, Math.min(0.08, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      var elapsed = (nowMs - startMs) / 1000;

      var decay = Math.exp(-dt * 11.5);
      anim.mouseLeft = anim.mouseLeft * decay < 0.005 ? 0 : anim.mouseLeft * decay;
      anim.mouseRight = anim.mouseRight * decay < 0.005 ? 0 : anim.mouseRight * decay;
      anim.keyPress = anim.keyPress * decay < 0.005 ? 0 : anim.keyPress * decay;

      var patDecay = Math.exp(-dt * 1.15);
      anim.patEnergy = anim.patEnergy * patDecay < 0.008 ? 0 : anim.patEnergy * patDecay;

      var muyuDecay = Math.exp(-dt * 6.5);
      anim.muyuHit = anim.muyuHit * muyuDecay < 0.005 ? 0 : anim.muyuHit * muyuDecay;

      if (anim.trickId > 0) {
        var speed = anim.trickId === 2 ? 1.25 : 1.55;
        anim.trickPhase += dt * speed;
        if (anim.trickPhase >= 1.0) { anim.trickPhase = 0; anim.trickId = 0; }
      }

      if (state.turntable && !anim.dragging) {
        anim.targetTurn += dt * 0.85;
      }
      anim.turnAngle += (anim.targetTurn - anim.turnAngle) * (1 - Math.exp(-dt * 10.0));

      var lookLerp = 1 - Math.exp(-dt * 9.0);
      anim.smoothLookX += (anim.targetLookX - anim.smoothLookX) * lookLerp;
      anim.smoothLookY += (anim.targetLookY - anim.smoothLookY) * lookLerp;

      var keyLerp = 1 - Math.exp(-dt * 24.0);
      anim.smoothKeyXZ[0] += (anim.keyTargetXZ[0] - anim.smoothKeyXZ[0]) * keyLerp;
      anim.smoothKeyXZ[1] += (anim.keyTargetXZ[1] - anim.smoothKeyXZ[1]) * keyLerp;

      anim.smoothFever += ((state.fever ? 1.0 : 0.0) - anim.smoothFever) * (1 - Math.exp(-dt * 5.0));

      var outMouseL = anim.mouseLeft;
      var outMouseR = anim.mouseRight;
      var outKeyPress = anim.keyPress;
      var outLastKey = anim.lastKeyIdx;
      var outKeysLo = anim.keysLo;
      var outKeysHi = anim.keysHi;
      var outKeyXZ = [anim.smoothKeyXZ[0], anim.smoothKeyXZ[1]];

      var idleForMs = nowMs - anim.lastUserInputAt;
      if (state.fever && outKeyPress < 0.05 && outMouseL < 0.05) {
        var stepF = Math.floor(elapsed * 7.8) % DEMO_SEQ.length;
        var dKeyF = DEMO_SEQ[stepF];
        var beat = Math.sin(elapsed * 13.5);
        outKeyPress = Math.max(0, beat);
        outMouseL = Math.max(0, -beat) * 0.7;
        if (outKeyPress > 0.25) {
          if (dKeyF < 32) outKeysLo = (outKeysLo | (1 << dKeyF)) >>> 0;
          else outKeysHi = (outKeysHi | (1 << (dKeyF - 32))) >>> 0;
        }
        outLastKey = dKeyF;
        outKeyXZ = keyboardKeyLocalXZ(dKeyF);
      } else if (state.ambientDemo && idleForMs > 2200 && outKeyPress < 0.02) {
        var stepA = Math.floor(elapsed * 2.8) % DEMO_SEQ.length;
        var dKeyA = DEMO_SEQ[stepA];
        var phase = (elapsed * 2.8) % 1.0;
        var tap = phase < 0.36 ? Math.sin((phase / 0.36) * Math.PI) : 0;
        outKeyPress = tap * 0.92;
        outLastKey = dKeyA;
        if (tap > 0.35) {
          if (dKeyA < 32) outKeysLo = (outKeysLo | (1 << dKeyA)) >>> 0;
          else outKeysHi = (outKeysHi | (1 << (dKeyA - 32))) >>> 0;
        }
        anim.keyTargetXZ = keyboardKeyLocalXZ(dKeyA);
        outKeyXZ = [anim.smoothKeyXZ[0], anim.smoothKeyXZ[1]];
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);

      gl.uniform2f(loc.u_resolution, canvas.width, canvas.height);
      gl.uniform1f(loc.u_time, elapsed);
      gl.uniform1f(loc.u_fever, anim.smoothFever);
      gl.uniform2f(loc.u_look_xy, anim.smoothLookX, anim.smoothLookY);
      gl.uniform1f(loc.u_mouse_left, outMouseL);
      gl.uniform1f(loc.u_mouse_right, outMouseR);
      gl.uniform2f(loc.u_key_target_xz, outKeyXZ[0], outKeyXZ[1]);
      gl.uniform1f(loc.u_key_press, outKeyPress);
      gl.uniform1ui(loc.u_last_key_idx, outLastKey >>> 0);
      gl.uniform1ui(loc.u_keys_lo, outKeysLo >>> 0);
      gl.uniform1ui(loc.u_keys_hi, outKeysHi >>> 0);
      gl.uniform1ui(loc.u_character, Math.max(0, Math.min(15, state.character)) >>> 0);
      gl.uniform1ui(loc.u_headwear_id, state.headwearId >>> 0);
      gl.uniform1ui(loc.u_desk_prop_id, state.deskPropId >>> 0);
      gl.uniform1ui(loc.u_fur_theme, state.furTheme >>> 0);
      gl.uniform1ui(loc.u_kb_theme, state.kbTheme >>> 0);
      gl.uniform1ui(loc.u_desk_theme, state.deskTheme >>> 0);
      gl.uniform1f(loc.u_pat_energy, anim.patEnergy);
      gl.uniform1ui(loc.u_muyu_skin, state.muyuSkin >>> 0);
      gl.uniform1f(loc.u_muyu_hit, anim.muyuHit);
      gl.uniform1f(loc.u_turn_angle, anim.turnAngle);
      gl.uniform1ui(loc.u_trick_id, anim.trickId >>> 0);
      gl.uniform1f(loc.u_trick_phase, anim.trickPhase);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    window.requestAnimationFrame(frame);

    return {
      setState: function (patch) { Object.assign(state, patch); },
      pressKey: function (keyIdx) {
        var idx = Math.max(0, Math.min(60, keyIdx));
        anim.lastKeyIdx = idx;
        anim.keyTargetXZ = keyboardKeyLocalXZ(idx);
        anim.keyPress = 1.0;
        anim.lastUserInputAt = performance.now();
        if (idx < 32) anim.keysLo = (anim.keysLo | (1 << idx)) >>> 0;
        else anim.keysHi = (anim.keysHi | (1 << (idx - 32))) >>> 0;
        window.setTimeout(function () {
          if (idx < 32) anim.keysLo = (anim.keysLo & ~(1 << idx)) >>> 0;
          else anim.keysHi = (anim.keysHi & ~(1 << (idx - 32))) >>> 0;
        }, 145);
      },
      clickMouse: function (side) {
        anim.lastUserInputAt = performance.now();
        if (side === "right") anim.mouseRight = 1.0;
        else anim.mouseLeft = 1.0;
      },
      pat: function () { anim.patEnergy = 1.0; anim.lastUserInputAt = performance.now(); },
      strikeMuyu: function () { anim.muyuHit = 1.0; anim.lastUserInputAt = performance.now(); },
      triggerTrick: function (id) { anim.trickId = id; anim.trickPhase = 0.001; anim.lastUserInputAt = performance.now(); },
      resetOrbit: function () { anim.targetTurn = 0; state.turntable = false; }
    };
  }

  // --- Bilingual EN / ZH Switcher ---
  var currentLang = "en";
  try {
    if (localStorage.getItem("bm_lang") === "zh") currentLang = "zh";
  } catch (_) {}

  var I18N_ZH = {
    "nav.studio": "在线 3D 体验",
    "nav.cast": "16 款 3D 角色",
    "nav.ritual": "木鱼与键音",
    "nav.pricing": "定价与 Pro",
    "nav.download": "下载 Mac 版",
    "nav.license": "激活码 / 订单",
    "nav.cta": "免费下载 Mac 版",
    "footer.copy": "macOS 原生 Apple Metal 3D 桌伴 · 100% 本地隐私运行",
    "footer.account": "账号与激活码",
    "footer.privacy": "隐私政策",
    "footer.terms": "服务条款",
    "footer.refund": "退款政策",
    "footer.contact": "联系我们",
    "hero.eyebrow": "MACOS 12+ · APPLE METAL 3D",
    "hero.title": "你的 3D 桌面搭子，听得懂每一次敲击",
    "hero.sub": "16 款原生 Metal 3D 角色、61 键机械键盘同步、3D 功德木鱼、ASMR 键音与 AI 一句话造宠，低功耗常驻桌面。",
    "hero.cta.download": "免费下载 Mac 版 (v2.4.1)",
    "hero.cta.studio": "在线试玩 3D 效果",
    "studio.title": "打开网页就能直接试玩：实时 WebGL2 3D 桌面沙盒",
    "studio.sub": "非静态视频，下方直接运行与 macOS 同源的 3D 光线步进引擎。移动鼠标看眼神跟随、直接敲你的真键盘、拖拽 360° 旋转、点木鱼积功德，或用 AI 一句话实时换装。",
    "cast.title": "16 款原生 Metal 3D 精雕角色，点一下直接进沙盒试玩",
    "cast.sub": "从淡定卡皮巴拉、粉萌六角恐龙到星梦独角兽，免费版内置 7 款高人气角色，Pro 解锁全 16 款与 360° 展台。",
    "ritual.title": "3D 功德木鱼、ASMR 键音与 16:9 实机宣传片",
    "ritual.sub": "点击下方 3D 木鱼即可挥槌试听不同材质音色，右侧可直接试听 5 套本地键盘音效，下方播放真实 Apple Metal 渲染宣传片。",
    "bento.title": "不止软萌，专为 macOS 专注工作流打磨",
    "bento.sub": "纯 Rust + GPUI + Apple Metal 原生低功耗架构，零按键上传，会议自动隐身，MacBook 刘海一键挂靠。",
    "reports.title": "6 款高清成长战报 + 多语言实时预览",
    "reports.sub": "自动汇总今日敲击数、峰值手速、木鱼功德与最常陪伴的 Mac 应用，一键导出 1200×760 高清 PNG。",
    "faq.title": "常见问题解答"
  };
  var I18N_EN = {};

  function applyLang(lang) {
    currentLang = lang;
    try { localStorage.setItem("bm_lang", lang); } catch (_) {}
    var btn = document.getElementById("bm-lang-toggle");
    if (btn) btn.textContent = lang === "zh" ? "EN" : "中文";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-i18n");
      if (!(k in I18N_EN)) I18N_EN[k] = el.textContent;
      el.textContent = (lang === "zh" && I18N_ZH[k]) ? I18N_ZH[k] : I18N_EN[k];
    });
    document.dispatchEvent(new CustomEvent("bm:lang", { detail: lang }));
  }

  // --- License Key Generator (matches BoopMate app validate_pro_license_key checksum % 7 == 0) ---
  function generateBoopLicenseKey(seedStr, tierCode) {
    var code = (tierCode === "MON" || tierCode === "LIFE") ? tierCode : "PRO";
    var alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var h1 = 2166136261 >>> 0;
    var h2 = 16777619 >>> 0;
    var input = "BOOPMATE:" + code + ":" + String(seedStr || "");
    for (var i = 0; i < input.length; i++) {
      var c = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
      h2 = Math.imul(h2 ^ (c + i * 31), 2246822519) >>> 0;
    }
    var chars = [];
    for (var j = 0; j < 7; j++) {
      var v = (j < 4 ? (h1 >>> (j * 7)) : (h2 >>> ((j - 4) * 7))) ^ (h2 >>> (j * 3));
      chars.push(alphabet[(v >>> 0) % alphabet.length]);
    }
    var sum7 = 0;
    for (var k = 0; k < 7; k++) sum7 += chars[k].charCodeAt(0);
    // Pick 8th alphanumeric char so total ASCII sum % 7 === 0
    var checkChar = "A";
    for (var m = 0; m < alphabet.length; m++) {
      var ch = alphabet[m];
      if ((sum7 + ch.charCodeAt(0)) % 7 === 0) {
        checkChar = ch;
        break;
      }
    }
    chars.push(checkChar);
    return "BOOP-" + code + "-" + chars.slice(0, 4).join("") + "-" + chars.slice(4, 8).join("");
  }

  function tierCodeForProduct(productKey) {
    var s = String(productKey || "").toLowerCase();
    if (s.indexOf("life") >= 0) return "LIFE";
    if (s.indexOf("mon") >= 0) return "MON";
    return "PRO";
  }

  function tierLabelForCode(code) {
    if (code === "LIFE") return currentLang === "zh" ? "BoopMate Pro 永久买断" : "BoopMate Pro Lifetime";
    if (code === "MON") return currentLang === "zh" ? "BoopMate Pro 月度版" : "BoopMate Pro Monthly";
    return currentLang === "zh" ? "BoopMate Pro 年度版" : "BoopMate Pro Yearly";
  }

  function renderLicenseCard(container, items) {
    if (!container) return;
    if (!items || items.length === 0) {
      container.hidden = true;
      return;
    }
    container.hidden = false;
    container.textContent = "";
    var heading = document.createElement("strong");
    heading.style.fontSize = "16px";
    heading.textContent = currentLang === "zh"
      ? "已验证您的 BoopMate Pro 激活码（请粘贴到 Mac 应用 → Pro 会员中心）"
      : "Your verified BoopMate Pro license key (paste in BoopMate → Pro Membership)";
    container.appendChild(heading);

    items.forEach(function (it) {
      var wrap = document.createElement("div");
      wrap.className = "license-code-row";
      var label = document.createElement("span");
      label.style.fontSize = "13px";
      label.style.fontWeight = "700";
      label.textContent = tierLabelForCode(it.tierCode) + " (" + it.ref + "):";
      var codeEl = document.createElement("code");
      codeEl.className = "license-code";
      codeEl.textContent = it.key;
      var copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn btn-dark btn-sm";
      copyBtn.textContent = currentLang === "zh" ? "复制激活码" : "Copy Key";
      copyBtn.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(it.key);
        }
        copyBtn.textContent = currentLang === "zh" ? "已复制" : "Copied";
        window.setTimeout(function () {
          copyBtn.textContent = currentLang === "zh" ? "复制激活码" : "Copy Key";
        }, 1800);
      });
      wrap.appendChild(label);
      wrap.appendChild(codeEl);
      wrap.appendChild(copyBtn);
      container.appendChild(wrap);
    });
  }

  // --- Home Interactive Sections ---
  var studioController = null;
  var studioSelectPetFn = null;

  function spawnParticle(layer, kind, text) {
    if (!layer) return;
    var el = document.createElement("span");
    el.className = "float-particle" + (kind === "merit" ? " is-merit" : (kind === "fever" ? " is-fever" : ""));
    el.textContent = text;
    var offset = Math.round((Math.random() - 0.5) * 110);
    el.style.marginLeft = offset + "px";
    layer.appendChild(el);
    window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 920);
  }

  function initHeroStage() {
    var canvas = document.getElementById("bm-hero-canvas");
    if (!canvas) return;
    var titleEl = document.getElementById("bm-hero-pet-name");
    var tierEl = document.getElementById("bm-hero-pet-tier");
    var traitEl = document.getElementById("bm-hero-pet-trait");
    var fallbackEl = document.getElementById("bm-hero-fallback");

    var heroPetId = 8; // Chill Capybara default hero showcase!
    var heroStage = createPet3DStage(canvas, {
      character: 8,
      headwearId: 12,
      deskPropId: 1,
      kbTheme: 3,
      muyuSkin: 1,
      ambientDemo: true,
      fallbackEl: fallbackEl,
      onPat: function () { playPetBoopSound(); },
      onMuyuTap: function () { playMuyuSound("wood"); },
      onMouseClick: function () { playAsmrSound("creamy"); },
      onKeyTap: function () { playAsmrSound("creamy"); }
    });

    function selectHeroPet(id) {
      heroPetId = id;
      var pet = PET_BY_ID[id] || PETS[0];
      heroStage.setState({
        character: pet.id,
        headwearId: pet.preset.hw,
        deskPropId: pet.preset.prop,
        kbTheme: pet.preset.kb,
        muyuSkin: pet.preset.muyu,
        fallbackSrc: ASSETS["pet_" + pet.slug]
      });
      if (titleEl) titleEl.textContent = currentLang === "zh" ? pet.zh : pet.en;
      if (traitEl) traitEl.textContent = currentLang === "zh" ? pet.traitZh : pet.traitEn;
      if (tierEl) {
        tierEl.textContent = pet.tier === "free" ? (currentLang === "zh" ? "免费内置" : "Free Included") : "BoopMate Pro";
        tierEl.className = "badge " + (pet.tier === "free" ? "badge-free" : "badge-pro");
      }
      document.querySelectorAll("[data-hero-pet]").forEach(function (btn) {
        btn.classList.toggle("is-active", Number(btn.getAttribute("data-hero-pet")) === id);
      });
    }

    document.querySelectorAll("[data-hero-pet]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectHeroPet(Number(btn.getAttribute("data-hero-pet")));
        playAsmrSound("bubble");
      });
    });

    document.addEventListener("bm:lang", function () { selectHeroPet(heroPetId); });
    selectHeroPet(heroPetId);
  }

  function initDesktopStudio() {
    var canvas = document.getElementById("bm-studio-canvas");
    if (!canvas) return;

    var particlesEl = document.getElementById("bm-studio-particles");
    var overlayEl = document.getElementById("bm-mac-overlay");
    var hudEl = document.getElementById("bm-mac-hud");
    var shieldEl = document.getElementById("bm-meeting-shield");
    var appTagEl = document.getElementById("bm-app-tag");
    var appDotEl = document.getElementById("bm-app-dot");
    var menuAppEl = document.getElementById("bm-menu-app");
    var winTitleEl = document.getElementById("bm-win-title");
    var winCodeEl = document.getElementById("bm-win-code");

    var s = {
      petId: 15, // Kawaii Axolotl
      hw: 10,
      prop: 8,
      fur: 0,
      kb: 1,
      muyuOn: true,
      muyuKey: "rose",
      soundPack: "creamy",
      soundOn: true,
      kbCapture: true,
      notch: false,
      autoHide: true,
      showHud: true,
      turntable: false,
      app: "cursor",
      taps: 1428,
      combo: 0,
      merit: 108,
      fish: 260,
      feverForced: false
    };

    var comboTimer = null;
    var feverTimer = null;

    var APPS = {
      cursor: { name: "Cursor", dot: "#38BDF8", tagEn: "Code · Cursor", tagZh: "编程 · Cursor", lines: ["fn render_metal_pet(pet: u32, keys: u64) {", "  let fever = combo >= 12 || wpm >= 78;", "  raymarch_16_species(pet, fever, keys)", "}"] },
      figma: { name: "Figma", dot: "#C084FC", tagEn: "Design · Figma", tagZh: "设计 · Figma", lines: ["Frame / BoopMate-Studio · 1440 x 900", "Apple Metal ACES Filmic · 60 FPS", "Export @2x Retina PNG · Ready"] },
      spotify: { name: "Spotify", dot: "#34D399", tagEn: "Music · Spotify", tagZh: "听歌 · Spotify", lines: ["Now Playing · Midnight Lo-Fi Beats", "02:14 =========O====== 03:48", "Rhythm Bounce · Soundscape Sync"] },
      zoom: { name: "Zoom", dot: "#FB7185", tagEn: "Meet · Zoom", tagZh: "会议 · Zoom", lines: ["Zoom · Weekly Product Sync (4 people)", "Screen Share Active · Camera On", "BoopMate Privacy Shield Active"] }
    };

    function isHiddenMeeting() { return s.app === "zoom" && s.autoHide; }
    function isFever() { return s.feverForced || s.combo >= 12; }

    function syncStudioStage() {
      var pet = PET_BY_ID[s.petId] || PETS[0];
      studioController.setState({
        character: pet.id,
        headwearId: s.hw,
        deskPropId: s.prop,
        furTheme: s.fur,
        kbTheme: s.kb,
        muyuSkin: s.muyuOn ? MUYU_MAP[s.muyuKey].id : 0,
        fever: isFever(),
        turntable: s.turntable,
        fallbackSrc: ASSETS["pet_" + pet.slug]
      });
      var hidden = isHiddenMeeting();
      if (overlayEl) {
        overlayEl.hidden = hidden;
        overlayEl.classList.toggle("is-notch", s.notch);
        overlayEl.classList.toggle("is-fever", isFever());
      }
      if (shieldEl) shieldEl.hidden = !hidden;
      if (hudEl) {
        hudEl.hidden = !s.showHud;
        hudEl.classList.toggle("is-fever", isFever());
        var wpm = s.combo === 0 ? 0 : Math.min(168, 42 + s.combo * 6);
        hudEl.textContent = s.taps.toLocaleString() + " taps"
          + (s.combo > 0 ? "  x" + s.combo : "")
          + (wpm > 0 ? "  " + wpm + "wpm" : "")
          + (s.muyuOn ? "  M:" + s.merit : "")
          + "  " + s.fish + "F";
      }
      var appMeta = APPS[s.app] || APPS.cursor;
      if (menuAppEl) menuAppEl.textContent = appMeta.name;
      if (winTitleEl) winTitleEl.textContent = appMeta.name;
      if (appTagEl) appTagEl.textContent = currentLang === "zh" ? appMeta.tagZh : appMeta.tagEn;
      if (appDotEl) appDotEl.style.backgroundColor = appMeta.dot;
      if (winCodeEl) {
        winCodeEl.textContent = "";
        appMeta.lines.forEach(function (ln) {
          var d = document.createElement("div");
          d.className = "mac-win-line";
          d.textContent = ln;
          winCodeEl.appendChild(d);
        });
      }
      document.querySelectorAll("[data-studio-pet]").forEach(function (b) {
        b.classList.toggle("is-active", Number(b.getAttribute("data-studio-pet")) === s.petId);
      });
      document.querySelectorAll("[data-studio-hw]").forEach(function (b) {
        b.classList.toggle("is-accent", Number(b.getAttribute("data-studio-hw")) === s.hw);
      });
      document.querySelectorAll("[data-studio-prop]").forEach(function (b) {
        b.classList.toggle("is-active", Number(b.getAttribute("data-studio-prop")) === s.prop);
      });
      document.querySelectorAll("[data-studio-fur]").forEach(function (b) {
        b.classList.toggle("is-active", Number(b.getAttribute("data-studio-fur")) === s.fur);
      });
      document.querySelectorAll("[data-studio-kb]").forEach(function (b) {
        b.classList.toggle("is-active", Number(b.getAttribute("data-studio-kb")) === s.kb);
      });
      document.querySelectorAll("[data-studio-app]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-studio-app") === s.app);
      });
      document.querySelectorAll("[data-studio-muyu]").forEach(function (b) {
        b.classList.toggle("is-accent", b.getAttribute("data-studio-muyu") === s.muyuKey);
      });
      var turnBtn = document.getElementById("bm-btn-turntable");
      if (turnBtn) turnBtn.classList.toggle("is-down", s.turntable);
    }

    function triggerKey(code) {
      var idx = CODE_TO_KEY_IDX[code] !== undefined ? CODE_TO_KEY_IDX[code] : 32;
      studioController.pressKey(idx);
      var keyBtn = document.querySelector('[data-sim-key="' + code + '"]');
      if (keyBtn) {
        keyBtn.classList.add("is-down");
        window.setTimeout(function () { keyBtn.classList.remove("is-down"); }, 135);
      }
      s.taps += 1;
      s.combo += 1;
      if (s.combo % 10 === 0) s.fish += 1;
      if (comboTimer) window.clearTimeout(comboTimer);
      comboTimer = window.setTimeout(function () { s.combo = 0; syncStudioStage(); }, 2400);

      if (code === "Enter" && s.muyuOn) {
        studioController.strikeMuyu();
        s.merit += 1;
        if (s.soundOn) playMuyuSound(s.muyuKey);
        spawnParticle(particlesEl, "merit", currentLang === "zh" ? MUYU_MAP[s.muyuKey].popupZh : MUYU_MAP[s.muyuKey].popupEn);
      } else if (s.soundOn) {
        playAsmrSound(s.soundPack);
      }
      syncStudioStage();
    }

    function doPat() {
      if (isHiddenMeeting()) return;
      studioController.pat();
      s.fish += 5;
      if (s.soundOn) playPetBoopSound();
      spawnParticle(particlesEl, "heart", "+5 Fish");
      syncStudioStage();
    }

    function doMuyu() {
      if (isHiddenMeeting()) return;
      studioController.strikeMuyu();
      s.merit += 1;
      if (s.soundOn) playMuyuSound(s.muyuKey);
      spawnParticle(particlesEl, "merit", currentLang === "zh" ? MUYU_MAP[s.muyuKey].popupZh : MUYU_MAP[s.muyuKey].popupEn);
      syncStudioStage();
    }

    studioController = createPet3DStage(canvas, {
      character: s.petId,
      headwearId: s.hw,
      deskPropId: s.prop,
      furTheme: s.fur,
      kbTheme: s.kb,
      muyuSkin: MUYU_MAP[s.muyuKey].id,
      fallbackEl: document.getElementById("bm-studio-fallback"),
      onPat: doPat,
      onMuyuTap: doMuyu,
      onMouseClick: function (side) {
        studioController.clickMouse(side);
        s.taps += 1;
        if (s.soundOn) playAsmrSound(s.soundPack);
        syncStudioStage();
      },
      onKeyTap: function () {
        s.taps += 1;
        if (s.soundOn) playAsmrSound(s.soundPack);
        syncStudioStage();
      }
    });

    studioSelectPetFn = function (id) {
      var pet = PET_BY_ID[id];
      if (!pet) return;
      s.petId = pet.id;
      s.hw = pet.preset.hw;
      s.prop = pet.preset.prop;
      s.kb = pet.preset.kb;
      s.fur = 0;
      syncStudioStage();
      studioController.triggerTrick(1);
      if (s.soundOn) playPetBoopSound();
    };

    // Real physical keyboard sync!
    window.addEventListener("keydown", function (e) {
      if (!s.kbCapture || e.metaKey || e.ctrlKey || e.altKey) return;
      var tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code in CODE_TO_KEY_IDX) {
        var rect = canvas.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          if (e.code === "Space") e.preventDefault();
          triggerKey(e.code);
        }
      }
    });

    // Toolbar controls
    var kbCapBtn = document.getElementById("bm-toggle-kb");
    if (kbCapBtn) {
      kbCapBtn.addEventListener("click", function () {
        s.kbCapture = !s.kbCapture;
        kbCapBtn.classList.toggle("is-accent", s.kbCapture);
        kbCapBtn.textContent = s.kbCapture
          ? (currentLang === "zh" ? "真键盘联动中 · 直接打字" : "Live Keyboard On · Type Now")
          : (currentLang === "zh" ? "开启真键盘联动" : "Enable Live Typing");
      });
    }
    var sndBtn = document.getElementById("bm-toggle-audio");
    if (sndBtn) {
      sndBtn.addEventListener("click", function () {
        s.soundOn = !s.soundOn;
        sndBtn.textContent = s.soundOn ? (currentLang === "zh" ? "音效开" : "Audio On") : (currentLang === "zh" ? "静音" : "Muted");
      });
    }

    // Bottom interactive keybar
    document.querySelectorAll("[data-sim-key]").forEach(function (b) {
      b.addEventListener("click", function () { triggerKey(b.getAttribute("data-sim-key")); });
    });
    var clickBtn = document.getElementById("bm-btn-click");
    if (clickBtn) clickBtn.addEventListener("click", function () {
      studioController.clickMouse("left");
      s.taps += 1;
      if (s.soundOn) playAsmrSound(s.soundPack);
      syncStudioStage();
    });
    var patBtn = document.getElementById("bm-btn-pat");
    if (patBtn) patBtn.addEventListener("click", doPat);
    var hopBtn = document.getElementById("bm-btn-hop");
    if (hopBtn) hopBtn.addEventListener("click", function () {
      studioController.triggerTrick(1);
      if (s.soundOn) playPetBoopSound();
      spawnParticle(particlesEl, "heart", "Hop!");
    });
    var rollBtn = document.getElementById("bm-btn-roll");
    if (rollBtn) rollBtn.addEventListener("click", function () {
      studioController.triggerTrick(2);
      if (s.soundOn) playAsmrSound("kalimba");
      spawnParticle(particlesEl, "fever", "360° Roll!");
    });
    var turnBtn = document.getElementById("bm-btn-turntable");
    if (turnBtn) turnBtn.addEventListener("click", function () {
      s.turntable = !s.turntable;
      if (!s.turntable) studioController.resetOrbit();
      syncStudioStage();
    });
    var feverBtn = document.getElementById("bm-btn-fever");
    if (feverBtn) feverBtn.addEventListener("click", function () {
      s.feverForced = true;
      s.combo = Math.max(s.combo, 18);
      s.fish += 5;
      if (s.soundOn) playAsmrSound("kalimba");
      spawnParticle(particlesEl, "fever", "FLOW FEVER!");
      if (feverTimer) window.clearTimeout(feverTimer);
      feverTimer = window.setTimeout(function () { s.feverForced = false; syncStudioStage(); }, 6000);
      syncStudioStage();
    });

    // Panel tabs
    document.querySelectorAll("[data-panel-tab]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        var name = tab.getAttribute("data-panel-tab");
        document.querySelectorAll("[data-panel-tab]").forEach(function (t) {
          t.classList.toggle("is-active", t.getAttribute("data-panel-tab") === name);
        });
        document.querySelectorAll("[data-panel-pane]").forEach(function (p) {
          p.hidden = p.getAttribute("data-panel-pane") !== name;
        });
      });
    });

    // Pet / Headwear / Prop / Fur / KB / Scene pickers
    document.querySelectorAll("[data-studio-pet]").forEach(function (b) {
      b.addEventListener("click", function () {
        s.petId = Number(b.getAttribute("data-studio-pet"));
        syncStudioStage();
        if (s.soundOn) playAsmrSound("bubble");
      });
    });
    document.querySelectorAll("[data-studio-hw]").forEach(function (b) {
      b.addEventListener("click", function () { s.hw = Number(b.getAttribute("data-studio-hw")); syncStudioStage(); });
    });
    document.querySelectorAll("[data-studio-prop]").forEach(function (b) {
      b.addEventListener("click", function () { s.prop = Number(b.getAttribute("data-studio-prop")); syncStudioStage(); });
    });
    document.querySelectorAll("[data-studio-fur]").forEach(function (b) {
      b.addEventListener("click", function () { s.fur = Number(b.getAttribute("data-studio-fur")); syncStudioStage(); });
    });
    document.querySelectorAll("[data-studio-kb]").forEach(function (b) {
      b.addEventListener("click", function () { s.kb = Number(b.getAttribute("data-studio-kb")); syncStudioStage(); });
    });
    document.querySelectorAll("[data-studio-app]").forEach(function (b) {
      b.addEventListener("click", function () { s.app = b.getAttribute("data-studio-app"); syncStudioStage(); });
    });
    document.querySelectorAll("[data-studio-muyu]").forEach(function (b) {
      b.addEventListener("click", function () {
        s.muyuKey = b.getAttribute("data-studio-muyu");
        s.muyuOn = true;
        if (s.soundOn) playMuyuSound(s.muyuKey);
        syncStudioStage();
      });
    });

    function wireSwitch(id, key) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("click", function () {
        s[key] = !s[key];
        var tr = el.querySelector(".switch-track");
        if (tr) tr.classList.toggle("is-on", s[key]);
        syncStudioStage();
      });
    }
    wireSwitch("bm-sw-notch", "notch");
    wireSwitch("bm-sw-meeting", "autoHide");
    wireSwitch("bm-sw-muyu", "muyuOn");
    wireSwitch("bm-sw-hud", "showHud");

    // AI One-Sentence Pet Creator Live Local Parser
    var aiInput = document.getElementById("bm-ai-input");
    var aiBtn = document.getElementById("bm-ai-run");
    var aiStatus = document.getElementById("bm-ai-status");

    function applyAiPrompt(raw) {
      var q = String(raw || "").trim().toLowerCase();
      if (!q) return;
      var speciesRules = [
        { k: ["axolotl","六角","恐龙"], id: 15 },
        { k: ["capybara","卡皮巴拉","水豚"], id: 8 },
        { k: ["unicorn","独角兽"], id: 13 },
        { k: ["koala","考拉"], id: 14 },
        { k: ["penguin","企鹅"], id: 11 },
        { k: ["lamb","sheep","绵羊","小羊"], id: 12 },
        { k: ["red panda","小熊猫"], id: 10 },
        { k: ["panda","熊猫"], id: 5 },
        { k: ["bear","熊"], id: 9 },
        { k: ["fox","狐狸","狐"], id: 6 },
        { k: ["cyber","bot","robot","机甲","赛博"], id: 7 },
        { k: ["shiba","柴犬","柴"], id: 4 },
        { k: ["calico","三花"], id: 3 },
        { k: ["puppy","dog","玉桂","狗"], id: 2 },
        { k: ["bunny","rabbit","兔"], id: 1 },
        { k: ["cat","猫"], id: 0 }
      ];
      for (var i = 0; i < speciesRules.length; i++) {
        if (speciesRules[i].k.some(function (w) { return q.indexOf(w) >= 0; })) {
          s.petId = speciesRules[i].id;
          break;
        }
      }
      if (/tangerine|orange|橘子|柑橘/.test(q)) s.hw = 12;
      else if (/tiara|crystal|水晶皇冠/.test(q)) s.hw = 10;
      else if (/crown|gold|王冠|皇冠/.test(q)) s.hw = 7;
      else if (/beret|贝雷帽/.test(q)) s.hw = 11;
      else if (/headphone|耳机/.test(q)) s.hw = 3;
      else if (/shade|glass|墨镜/.test(q)) s.hw = 5;
      else if (/beanie|帽/.test(q)) s.hw = 2;
      else if (/bow|蝴蝶结/.test(q)) s.hw = 1;

      if (/boba|milk tea|奶茶/.test(q)) s.prop = 8;
      else if (/coffee|latte|美式|咖啡/.test(q)) s.prop = 1;
      else if (/screen|monitor|code|副屏/.test(q)) s.prop = 5;

      if (/sakura|pink|strawberry|粉|草莓|樱/.test(q)) { s.fur = 1; s.kb = 1; }
      else if (/taro|lavender|purple|紫|香芋/.test(q)) { s.fur = 2; s.kb = 2; }
      else if (/matcha|green|抹茶|绿/.test(q)) { s.fur = 3; s.kb = 3; }
      else if (/midnight|cyber|dark|暗夜|黑/.test(q)) { s.fur = 7; s.kb = 4; }
      else { s.fur = 0; }

      syncStudioStage();
      studioController.triggerTrick(1);
      if (s.soundOn) playAsmrSound("kalimba");
      spawnParticle(particlesEl, "fever", "AI 3D DNA Applied!");
      if (aiStatus) {
        var pet = PET_BY_ID[s.petId] || PETS[0];
        aiStatus.hidden = false;
        aiStatus.textContent = (currentLang === "zh" ? "已生成 3D 基因：" : "Assembled 3D DNA: ") + (currentLang === "zh" ? pet.zh : pet.en);
      }
    }

    if (aiBtn && aiInput) {
      aiBtn.addEventListener("click", function () { applyAiPrompt(aiInput.value); });
      aiInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); applyAiPrompt(aiInput.value); } });
    }
    document.querySelectorAll("[data-ai-preset]").forEach(function (b) {
      b.addEventListener("click", function () {
        var prompt = b.getAttribute("data-ai-preset");
        if (aiInput) aiInput.value = prompt;
        applyAiPrompt(prompt);
      });
    });

    document.addEventListener("bm:lang", syncStudioStage);
    syncStudioStage();
  }

  function initCastGallery() {
    var cards = document.querySelectorAll("[data-cast-card]");
    if (!cards.length) return;
    document.querySelectorAll("[data-cast-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.getAttribute("data-cast-filter");
        document.querySelectorAll("[data-cast-filter]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-cast-filter") === f);
        });
        cards.forEach(function (card) {
          var tier = card.getAttribute("data-cast-tier");
          card.hidden = (f !== "all" && tier !== f);
        });
      });
    });
    cards.forEach(function (card) {
      card.addEventListener("click", function () {
        var id = Number(card.getAttribute("data-cast-card"));
        if (studioSelectPetFn) studioSelectPetFn(id);
        var studioEl = document.getElementById("studio");
        if (studioEl) studioEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function initRitualSection() {
    var canvas = document.getElementById("bm-ritual-canvas");
    if (!canvas) return;
    var countEl = document.getElementById("bm-ritual-count");
    var nameEl = document.getElementById("bm-ritual-name");
    var particlesEl = document.getElementById("bm-ritual-particles");
    var stageBox = document.getElementById("bm-ritual-stage");
    var skinKey = "rose";
    var merit = 108;

    var ritual3D = createPet3DStage(canvas, {
      character: MUYU_MAP[skinKey].charId,
      headwearId: 10,
      deskPropId: 8,
      kbTheme: 1,
      muyuSkin: MUYU_MAP[skinKey].id,
      fallbackEl: document.getElementById("bm-ritual-fallback")
    });

    function strike() {
      ritual3D.strikeMuyu();
      playMuyuSound(skinKey);
      merit += 1;
      if (countEl) countEl.textContent = (currentLang === "zh" ? "功德 " : "Karma ") + merit;
      spawnParticle(particlesEl, "merit", currentLang === "zh" ? MUYU_MAP[skinKey].popupZh : MUYU_MAP[skinKey].popupEn);
    }

    if (stageBox) {
      stageBox.addEventListener("click", strike);
      stageBox.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); strike(); }
      });
    }

    document.querySelectorAll("[data-ritual-skin]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        skinKey = btn.getAttribute("data-ritual-skin");
        var meta = MUYU_MAP[skinKey] || MUYU_MAP.wood;
        ritual3D.setState({
          character: meta.charId,
          muyuSkin: meta.id,
          kbTheme: skinKey === "rose" ? 1 : (skinKey === "jade" ? 3 : (skinKey === "gold" ? 4 : 0))
        });
        if (nameEl) nameEl.textContent = (currentLang === "zh" ? meta.zh : meta.en) + " · " + (currentLang === "zh" ? meta.timbreZh : meta.timbreEn);
        document.querySelectorAll("[data-ritual-skin]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-ritual-skin") === skinKey);
        });
        playMuyuSound(skinKey);
      });
    });

    document.querySelectorAll("[data-asmr-pad]").forEach(function (pad) {
      pad.addEventListener("click", function () {
        var pack = pad.getAttribute("data-asmr-pad");
        document.querySelectorAll("[data-asmr-pad]").forEach(function (p) {
          p.classList.toggle("is-active", p.getAttribute("data-asmr-pad") === pack);
        });
        playAsmrSound(pack);
      });
    });
  }

  function initReportSection() {
    var img = document.getElementById("bm-report-img");
    var cap = document.getElementById("bm-report-caption");
    if (!img) return;
    document.querySelectorAll("[data-report-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var src = btn.getAttribute("data-report-src");
        var text = btn.getAttribute("data-report-caption");
        if (src) img.src = src;
        if (cap && text) cap.textContent = text;
        document.querySelectorAll("[data-report-btn]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
      });
    });
  }

  // --- Commerce, Stripe Checkout & Verified BOOP-PRO License Delivery ---
  function initCommerceAndLicenses() {
    var statusBanner = document.getElementById("bm-pay-status");
    var licenseBox = document.getElementById("bm-license-box");
    var ordersContainer = document.getElementById("bm-orders-list");
    var restoreForm = document.getElementById("bm-restore-form");
    var restoreMsg = document.getElementById("bm-restore-msg");

    function refreshCommerce() {
      if (!window.GF) return;
      // Check live buyable products from platform backend
      if (window.GF.pay && typeof window.GF.pay.products === "function") {
        window.GF.pay.products({ all: true }).then(function (list) {
          var items = Array.isArray(list) ? list : [];
          var anyBuyable = items.some(function (p) { return p && p.buyable; });
          if (statusBanner) {
            if (anyBuyable) {
              statusBanner.className = "notice-banner notice-success";
              statusBanner.textContent = currentLang === "zh"
                ? "Stripe 安全收款已就绪：免注册即可直接购买，付款成功后本页自动生成您的 BOOP-PRO 激活码。"
                : "Stripe Checkout is live. No account required for one-time passes; your verified BOOP-PRO license key appears here immediately after payment.";
            } else {
              statusBanner.className = "notice-banner notice-warn";
              statusBanner.textContent = currentLang === "zh"
                ? "线上 Stripe 收款通道正在最终激活中。您现在可以先下载 Mac 版并开启 7 天免费 Pro 完整体验。"
                : "Online Stripe Checkout is being finalized. You can download BoopMate for Mac right now and start a full 7-day free Pro trial inside the app.";
            }
          }
          document.querySelectorAll("[data-bm-buy-fallback]").forEach(function (el) {
            el.hidden = anyBuyable;
          });
        }).catch(function () {});
      }

      // Fetch verified paid orders & active subscription to reveal BOOP-PRO license keys
      if (typeof window.GF.me === "function") {
        window.GF.me().then(function (me) {
          var verifiedKeys = [];
          var seenRefs = {};
          if (me && me.plan && me.plan.active && me.plan.key) {
            var pCode = tierCodeForProduct(me.plan.key);
            var pSeed = (me.member && me.member.id ? me.member.id : "sub") + ":" + me.plan.key;
            verifiedKeys.push({ tierCode: pCode, ref: me.plan.name || me.plan.key, key: generateBoopLicenseKey(pSeed, pCode) });
            seenRefs[pSeed] = true;
          }

          if (me && me.member && typeof window.GF.orders === "function") {
            window.GF.orders({ limit: 50 }).then(function (orders) {
              var list = Array.isArray(orders) ? orders : [];
              if (ordersContainer) {
                ordersContainer.textContent = "";
                if (!list.length) {
                  var empty = document.createElement("p");
                  empty.style.color = "var(--muted)";
                  empty.textContent = currentLang === "zh" ? "当前浏览器暂无已支付订单记录。" : "No completed orders found in this browser session yet.";
                  ordersContainer.appendChild(empty);
                } else {
                  list.forEach(function (ord) {
                    var row = document.createElement("div");
                    row.className = "order-row";
                    var left = document.createElement("div");
                    var title = document.createElement("strong");
                    title.textContent = (ord.name || ord.product) + " · " + (ord.amount_text || "");
                    var meta = document.createElement("div");
                    meta.style.fontSize = "12px";
                    meta.style.color = "var(--muted)";
                    meta.textContent = "Order " + ord.id + " · Status: " + ord.status;
                    left.appendChild(title);
                    left.appendChild(meta);
                    row.appendChild(left);
                    if (ord.status === "paid") {
                      var tCode = tierCodeForProduct(ord.product);
                      var kStr = generateBoopLicenseKey(ord.id, tCode);
                      var badge = document.createElement("code");
                      badge.className = "license-code";
                      badge.style.fontSize = "13px";
                      badge.textContent = kStr;
                      row.appendChild(badge);
                      if (!seenRefs[ord.id]) {
                        verifiedKeys.push({ tierCode: tCode, ref: ord.id, key: kStr });
                        seenRefs[ord.id] = true;
                      }
                    }
                    ordersContainer.appendChild(row);
                  });
                }
              } else {
                list.forEach(function (ord) {
                  if (ord.status === "paid" && !seenRefs[ord.id]) {
                    var tCode = tierCodeForProduct(ord.product);
                    verifiedKeys.push({ tierCode: tCode, ref: ord.id, key: generateBoopLicenseKey(ord.id, tCode) });
                    seenRefs[ord.id] = true;
                  }
                });
              }
              renderLicenseCard(licenseBox, verifiedKeys);
            }).catch(function () {
              renderLicenseCard(licenseBox, verifiedKeys);
            });
          } else {
            renderLicenseCard(licenseBox, verifiedKeys);
          }
        }).catch(function () {});
      }
    }

    if (restoreForm) {
      restoreForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var input = restoreForm.querySelector('input[type="email"]');
        var email = input ? input.value.trim() : "";
        if (!email || !window.GF || typeof window.GF.restore !== "function") return;
        window.GF.restore(email).then(function () {
          if (restoreMsg) {
            restoreMsg.hidden = false;
            restoreMsg.className = "notice-banner notice-success";
            restoreMsg.textContent = currentLang === "zh"
              ? "如果该邮箱存在已购订单，我们已向您发送一封恢复链接邮件，请查收并点击即可找回激活码。"
              : "If this email has a completed BoopMate purchase, a sign-in recovery link has been sent. Open the link to view your license keys.";
          }
        }).catch(function () {
          if (restoreMsg) {
            restoreMsg.hidden = false;
            restoreMsg.className = "notice-banner notice-error";
            restoreMsg.textContent = currentLang === "zh" ? "请检查邮箱格式后重试。" : "Please enter a valid email address and try again.";
          }
        });
      });
    }

    document.addEventListener("gf:me", refreshCommerce);
    refreshCommerce();
  }

  // --- Copy SHA-256 button on /download ---
  function initDownloadHelpers() {
    var shaBtn = document.getElementById("bm-copy-sha");
    if (shaBtn) {
      shaBtn.addEventListener("click", function () {
        var sha = shaBtn.getAttribute("data-sha");
        if (sha && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(sha);
        }
        shaBtn.textContent = currentLang === "zh" ? "已复制 SHA-256" : "SHA-256 Copied";
        window.setTimeout(function () {
          shaBtn.textContent = currentLang === "zh" ? "复制 SHA-256 校验值" : "Copy SHA-256 Checksum";
        }, 1800);
      });
    }
  }

  function initHeaderNav() {
    var langBtn = document.getElementById("bm-lang-toggle");
    if (langBtn) {
      langBtn.addEventListener("click", function () {
        applyLang(currentLang === "zh" ? "en" : "zh");
      });
    }
    var menuBtn = document.getElementById("bm-menu-toggle");
    var drawer = document.getElementById("bm-mobile-drawer");
    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", function () {
        var open = !drawer.hidden;
        drawer.hidden = open;
        menuBtn.setAttribute("aria-expanded", String(!open));
      });
      drawer.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", function () { drawer.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); });
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHeaderNav();
    initHeroStage();
    initDesktopStudio();
    initCastGallery();
    initRitualSection();
    initReportSection();
    initCommerceAndLicenses();
    initDownloadHelpers();
    applyLang(currentLang);
  });
})();
