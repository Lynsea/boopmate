#!/usr/bin/env python3
"""Build BoopMate brand website bundle & sync to boopmate.com."""

import json
import pathlib
import subprocess
import sys

SITE = "boopmate.com"
ROOT = pathlib.Path(__file__).resolve().parent.parent
DMG_URL = "https://github.com/Lynsea/boopmate/releases/download/v2.4.1/BoopMate-2.4.1-macOS-arm64.dmg"
RELEASE_URL = "https://github.com/Lynsea/boopmate/releases/tag/v2.4.1"
REPO_URL = "https://github.com/Lynsea/boopmate"
DMG_SHA256 = "f5156d7e6d767d7e46cf2d309ebdc0ad891ac989347cc3388d72f7855d7cd489"
VERSION = "2.4.1"

MANIFEST = json.loads((ROOT / "assets-manifest.json").read_text(encoding="utf-8"))


def asset_url(prefix: str) -> str:
    for k, v in MANIFEST.items():
        if k.startswith(prefix):
            return v["url"]
    raise KeyError(f"Asset missing for prefix: {prefix}")


def mcp_call(name: str, args: dict):
    p = subprocess.Popen(
        ["python3", "/Users/admin/.gemini/config/gefeisites-mcp.py"],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    req = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {"name": name, "arguments": args},
    }
    out, err = p.communicate(json.dumps(req) + "\n", timeout=90)
    for line in out.splitlines():
        d = json.loads(line)
        res = d.get("result", {})
        if res.get("isError"):
            raise RuntimeError(f"MCP error in {name}: {res}")
        txt = res["content"][0]["text"]
        try:
            return json.loads(txt)
        except Exception:
            return txt
    raise RuntimeError(f"No response from {name}: {err}")


def build_script():
    frag_src = (ROOT / "src/shader_gl300.glsl").read_text(encoding="utf-8")
    runtime_src = (ROOT / "src/app_runtime.js").read_text(encoding="utf-8")

    asset_map = {
        "sfx_thock0": asset_url("key-creamythock-0."),
        "sfx_thock1": asset_url("key-creamythock-1."),
        "sfx_kalimba": asset_url("key-kalimba-1."),
        "sfx_muyu_gold": asset_url("muyu-gold."),
        "sfx_purr": asset_url("pet-purr."),
        "sfx_chirp": asset_url("pet-chirp."),
    }
    for slug in [
        "cat", "bunny", "puppy", "calico", "capybara", "bear", "koala",
        "shiba", "panda", "fox", "cyberbot", "redpanda", "penguin", "lamb",
        "unicorn", "axolotl",
    ]:
        asset_map[f"pet_{slug}"] = asset_url(f"pet-{slug}.")

    js = runtime_src.replace("__BM_ASSETS_JSON__", json.dumps(asset_map, ensure_ascii=False))
    js = js.replace("__BM_FRAG_SRC__", json.dumps(frag_src, ensure_ascii=False))

    out_path = ROOT / "theme/script.js"
    out_path.write_text(js, encoding="utf-8")

    # Verify JS syntax with node --check
    chk = subprocess.run(["node", "--check", str(out_path)], capture_output=True, text=True)
    if chk.returncode != 0:
        raise RuntimeError(f"JS syntax check failed:\n{chk.stderr}")
    print(f"Built theme/script.js ({len(js):,} bytes) - syntax OK")


def build_home_markup() -> str:
    pets = [
        (0, "cat", "free", "Cream Cat", "Soft cream coat · toasted tabby stripes"),
        (1, "bunny", "free", "Sakura Bunny", "Asymmetric floppy ear · sweet pastel blush"),
        (2, "puppy", "free", "Cinnamon Puppy", "Bouncy floppy ears · sky-blue eyes"),
        (3, "calico", "free", "Milk-Tea Calico", "Caramel & espresso asymmetric coat patches"),
        (8, "capybara", "free", "Chill Capybara", "Zen boxy snout · unbothered desk king"),
        (9, "bear", "free", "Honey Bear", "Plush round ears · warm honey muzzle"),
        (14, "koala", "free", "Cozy Koala", "Fluffy tufted ears · eucalyptus sprig"),
        (4, "shiba", "pro", "Shiba Inu", "Cheerful smile · warm oak desk partner"),
        (5, "panda", "pro", "Matcha Panda", "Velvet dark ears · matcha mechanical setup"),
        (6, "fox", "pro", "Sakura Fox", "Peach-blossom ear tips · amethyst almond eyes"),
        (7, "cyberbot", "pro", "Dream Bot", "Pearl rounded chassis · glowing visor & antenna"),
        (10, "redpanda", "pro", "Red Panda", "White-rimmed ears · cinnamon cheek stripes"),
        (11, "penguin", "pro", "Snow Penguin", "Heart-shaped snow mask · golden beak"),
        (12, "lamb", "pro", "Cloud Lamb", "Marshmallow wool halo · pastel ears"),
        (13, "unicorn", "pro", "Starlight Unicorn", "Spiral gold horn · cotton-candy mane"),
        (15, "axolotl", "pro", "Kawaii Axolotl", "Feathery coral gills · bubbly wide smile"),
    ]

    cast_cards_html = []
    for pid, slug, tier, name, trait in pets:
        img_u = asset_url(f"pet-{slug}.")
        badge_cls = "badge-free" if tier == "free" else "badge-pro"
        badge_txt = "Free" if tier == "free" else "PRO"
        cast_cards_html.append(
            f'<button type="button" class="pet-card" data-cast-card="{pid}" data-cast-tier="{tier}">'
            f'<div class="pet-thumb">'
            f'<img src="{img_u}" width="560" height="340" alt="{name} Apple Metal 3D companion" loading="lazy">'
            f'<span class="badge {badge_cls}">{badge_txt}</span>'
            f'</div>'
            f'<h3>{name}</h3>'
            f'<p>{trait}</p>'
            f'</button>'
        )

    studio_pet_btns = "".join(
        f'<button type="button" class="ctrl-chip{" is-active" if pid == 15 else ""}" data-studio-pet="{pid}">{short}</button>'
        for pid, short in [
            (8, "Capybara"), (15, "Axolotl"), (1, "Bunny"), (13, "Unicorn"),
            (0, "Cat"), (2, "Puppy"), (3, "Calico"), (9, "Bear"),
            (14, "Koala"), (4, "Shiba"), (5, "Panda"), (6, "Fox"),
            (7, "Bot"), (10, "Red Panda"), (11, "Penguin"), (12, "Lamb"),
        ]
    )

    video_u = asset_url("boopmate-launch-720p.")
    poster_u = asset_url("boopmate-launch-poster.")
    hero_fallback = asset_url("pet-capybara.")
    studio_fallback = asset_url("pet-axolotl.")
    muyu_fallback = asset_url("muyu-rose.")
    bento_fox = asset_url("pet-fox.")
    rep_sakura = asset_url("report-sakura.")
    rep_midnight = asset_url("report-midnight.")
    rep_cloud = asset_url("report-cloud.")
    rep_matcha = asset_url("report-matcha.")
    rep_lavender = asset_url("report-lavender.")
    rep_gold = asset_url("report-gold.")
    rep_ja = asset_url("report-lang-ja.")
    rep_ko = asset_url("report-lang-ko.")

    return f"""
<section class="hero-section">
  <div class="container hero-grid">
    <div class="hero-copy">
      <span class="eyebrow" data-i18n="hero.eyebrow">MACOS 12+ · APPLE METAL 3D</span>
      <h1 data-i18n="hero.title">Your 3D desktop pet for macOS that types with you</h1>
      <p class="hero-sub" data-i18n="hero.sub">Sixteen sculpted Apple Metal 3D desktop pets, live 61-key mechanical sync, 3D Wooden Fish, ASMR key packs, and AI Pet Creator in one native Mac app.</p>
      <div class="hero-cta-row">
        <a href="{DMG_URL}" class="btn btn-primary" data-i18n="hero.cta.download">Download for Mac (v{VERSION})</a>
        <a href="#studio" class="btn btn-secondary" data-i18n="hero.cta.studio">Try Live 3D Studio</a>
      </div>
    </div>

    <div class="hero-stage-card">
      <div class="stage-top-bar">
        <span class="stage-pet-title">
          <span class="status-dot"></span>
          <span id="bm-hero-pet-name">Chill Capybara</span>
        </span>
        <span id="bm-hero-pet-tier" class="badge badge-free">Free Included</span>
      </div>
      <div class="hero-canvas-wrap">
        <canvas id="bm-hero-canvas" class="pet3d-canvas" aria-label="Interactive real-time 3D BoopMate desktop pet"></canvas>
        <img id="bm-hero-fallback" src="{hero_fallback}" width="560" height="340" alt="BoopMate Chill Capybara 3D pet" hidden style="width:100%;height:100%;object-fit:contain;">
        <span class="stage-hint-chip">Live 3D · Drag to orbit · Click head to boop</span>
      </div>
      <div class="hero-stage-footer">
        <p id="bm-hero-pet-trait" class="hero-pet-trait">Zen boxy snout · unbothered king</p>
        <div class="pill-strip">
          <button type="button" class="pill-btn is-active" data-hero-pet="8">Capybara</button>
          <button type="button" class="pill-btn" data-hero-pet="15">Axolotl</button>
          <button type="button" class="pill-btn" data-hero-pet="1">Bunny</button>
          <button type="button" class="pill-btn" data-hero-pet="13">Unicorn</button>
          <button type="button" class="pill-btn" data-hero-pet="14">Koala</button>
          <button type="button" class="pill-btn" data-hero-pet="0">Cat</button>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="studio" class="section section-tint">
  <div class="container">
    <div class="section-head-row">
      <div class="section-head">
        <h2 data-i18n="studio.title">Experience BoopMate live right in your browser</h2>
        <p class="lead" data-i18n="studio.sub">This is a real WebGL2 port of our Apple Metal 3D figurine engine running live on your GPU. Type on your physical keyboard, drag to orbit 360°, boop your pet, tap the 3D Wooden Fish, or style a companion with a single AI sentence.</p>
      </div>
      <div class="studio-toolbar">
        <button type="button" id="bm-toggle-kb" class="pill-btn is-accent">Live Keyboard On · Type Now</button>
        <button type="button" id="bm-toggle-audio" class="pill-btn">Audio On</button>
      </div>
    </div>

    <div class="studio-grid">
      <div class="mac-stage">
        <div class="mac-menubar">
          <div class="mac-menubar-left">
            <span id="bm-menu-app">Cursor</span>
            <span class="mac-menubar-muted">File</span>
            <span class="mac-menubar-muted">Edit</span>
            <span class="mac-menubar-muted">View</span>
          </div>
          <div class="mac-notch" aria-hidden="true"><span class="mac-notch-cam"></span></div>
          <div class="mac-menubar-right">
            <span>WebGL2 3D · 60 FPS</span>
            <span>94%</span>
          </div>
        </div>

        <div class="mac-workspace">
          <div class="mac-bg-window">
            <div class="mac-win-bar">
              <span class="mac-dots">
                <span class="mac-dot mac-dot-r"></span>
                <span class="mac-dot mac-dot-y"></span>
                <span class="mac-dot mac-dot-g"></span>
              </span>
              <span id="bm-win-title">Cursor</span>
              <span></span>
            </div>
            <div id="bm-win-code" class="mac-win-code">
              <div class="mac-win-line">fn render_metal_pet(pet: u32, keys: u64) &#123;</div>
              <div class="mac-win-line">  let fever = combo &gt;= 12 || wpm &gt;= 78;</div>
              <div class="mac-win-line">  raymarch_16_species(pet, fever, keys)</div>
              <div class="mac-win-line">&#125;</div>
            </div>
          </div>

          <div id="bm-meeting-shield" class="meeting-shield" hidden>
            <strong>Zoom Meeting Detected · Pet Auto-Hidden</strong>
            <span>Your companion disappears cleanly during calls and screen sharing, then returns the moment the meeting ends.</span>
          </div>

          <div id="bm-mac-overlay" class="mac-pet-overlay">
            <div class="mac-pet-top">
              <span class="mac-app-pill">
                <span id="bm-app-dot" style="width:8px;height:8px;border-radius:50%;background:#38BDF8;display:inline-block;"></span>
                <span id="bm-app-tag">Code · Cursor</span>
              </span>
            </div>
            <div class="studio-canvas-box">
              <canvas id="bm-studio-canvas" class="pet3d-canvas" aria-label="BoopMate live interactive macOS 3D studio canvas"></canvas>
              <img id="bm-studio-fallback" src="{studio_fallback}" width="560" height="340" alt="BoopMate interactive 3D studio preview" hidden style="width:100%;height:100%;object-fit:contain;">
              <div id="bm-studio-particles" class="particle-layer"></div>
            </div>
            <div id="bm-mac-hud" class="mac-hud-pill">1,428 taps  M:108  260F</div>
          </div>
        </div>

        <div class="mac-keybar">
          <div class="key-group">
            <button type="button" class="sim-key" data-sim-key="KeyQ">Q</button>
            <button type="button" class="sim-key" data-sim-key="KeyW">W</button>
            <button type="button" class="sim-key" data-sim-key="KeyE">E</button>
            <button type="button" class="sim-key" data-sim-key="KeyA">A</button>
            <button type="button" class="sim-key" data-sim-key="KeyS">S</button>
            <button type="button" class="sim-key" data-sim-key="KeyD">D</button>
            <button type="button" class="sim-key" data-sim-key="Space">Space</button>
            <button type="button" class="sim-key sim-key-enter" data-sim-key="Enter">Enter</button>
            <button type="button" id="bm-btn-click" class="sim-key">Click</button>
          </div>
          <div class="key-group">
            <button type="button" id="bm-btn-pat" class="sim-key">Boop</button>
            <button type="button" id="bm-btn-hop" class="sim-key">Hop</button>
            <button type="button" id="bm-btn-roll" class="sim-key">360° Roll</button>
            <button type="button" id="bm-btn-turntable" class="sim-key">Turntable</button>
            <button type="button" id="bm-btn-fever" class="sim-key sim-key-fever">Fever</button>
          </div>
        </div>
      </div>

      <div class="studio-panel">
        <div class="panel-tabs" role="tablist">
          <button type="button" class="panel-tab is-active" data-panel-tab="pets">16 Pets</button>
          <button type="button" class="panel-tab" data-panel-tab="diy">3D DIY</button>
          <button type="button" class="panel-tab" data-panel-tab="ai">AI Creator</button>
          <button type="button" class="panel-tab" data-panel-tab="scene">Mac Scene</button>
        </div>

        <div class="panel-body" data-panel-pane="pets">
          <div>
            <p class="ctrl-label">Switch all 16 live WebGL2 companions (drag stage to orbit 360°)</p>
            <div class="pet-mini-grid">{studio_pet_btns}</div>
          </div>
          <div>
            <p class="ctrl-label">Quick 3D Wooden Fish skin</p>
            <div class="ctrl-grid-2">
              <button type="button" class="ctrl-chip" data-studio-muyu="wood">Sandwood</button>
              <button type="button" class="ctrl-chip is-accent" data-studio-muyu="rose">Rose Quartz</button>
              <button type="button" class="ctrl-chip" data-studio-muyu="jade">Imperial Jade</button>
              <button type="button" class="ctrl-chip" data-studio-muyu="gold">24K Gold</button>
            </div>
          </div>
        </div>

        <div class="panel-body" data-panel-pane="diy" hidden>
          <div>
            <p class="ctrl-label">3D Headwear (including Capybara Lucky Tangerine)</p>
            <div class="ctrl-grid-3">
              <button type="button" class="ctrl-chip" data-studio-hw="0">None</button>
              <button type="button" class="ctrl-chip" data-studio-hw="12">Tangerine</button>
              <button type="button" class="ctrl-chip is-accent" data-studio-hw="10">Tiara</button>
              <button type="button" class="ctrl-chip" data-studio-hw="11">Beret</button>
              <button type="button" class="ctrl-chip" data-studio-hw="1">Bow</button>
              <button type="button" class="ctrl-chip" data-studio-hw="2">Beanie</button>
              <button type="button" class="ctrl-chip" data-studio-hw="3">Headphones</button>
              <button type="button" class="ctrl-chip" data-studio-hw="5">Shades</button>
              <button type="button" class="ctrl-chip" data-studio-hw="7">Gold Crown</button>
            </div>
          </div>
          <div>
            <p class="ctrl-label">Desk Prop</p>
            <div class="ctrl-grid-2">
              <button type="button" class="ctrl-chip is-active" data-studio-prop="8">Boba Tea</button>
              <button type="button" class="ctrl-chip" data-studio-prop="1">Iced Coffee</button>
              <button type="button" class="ctrl-chip" data-studio-prop="5">Mini Monitor</button>
              <button type="button" class="ctrl-chip" data-studio-prop="0">Clear Desk</button>
            </div>
          </div>
          <div class="ctrl-grid-2">
            <div>
              <p class="ctrl-label">Fur Tint</p>
              <div class="swatch-row">
                <button type="button" class="swatch-btn is-active" data-studio-fur="0" style="background:#F5EFE8" aria-label="Original fur"></button>
                <button type="button" class="swatch-btn" data-studio-fur="1" style="background:#FFD4E2" aria-label="Sakura pink fur"></button>
                <button type="button" class="swatch-btn" data-studio-fur="2" style="background:#DEC9FF" aria-label="Taro lavender fur"></button>
                <button type="button" class="swatch-btn" data-studio-fur="3" style="background:#CBE8C6" aria-label="Matcha cream fur"></button>
                <button type="button" class="swatch-btn" data-studio-fur="7" style="background:#2B2F45" aria-label="Midnight fur"></button>
              </div>
            </div>
            <div>
              <p class="ctrl-label">Keyboard Colorway</p>
              <div class="swatch-row">
                <button type="button" class="swatch-btn" data-studio-kb="0" style="background:#E2E8F0" aria-label="Cream keyboard"></button>
                <button type="button" class="swatch-btn is-active" data-studio-kb="1" style="background:#FF9EC0" aria-label="Sakura keyboard"></button>
                <button type="button" class="swatch-btn" data-studio-kb="2" style="background:#A88BFF" aria-label="Taro keyboard"></button>
                <button type="button" class="swatch-btn" data-studio-kb="3" style="background:#7EC28E" aria-label="Matcha keyboard"></button>
                <button type="button" class="swatch-btn" data-studio-kb="4" style="background:#1E293B" aria-label="Cyber dark keyboard"></button>
              </div>
            </div>
          </div>
        </div>

        <div class="panel-body" data-panel-pane="ai" hidden>
          <div class="ai-prompt-box">
            <label for="bm-ai-input" class="ctrl-label">Describe your dream 3D desktop pet (EN or 中文)</label>
            <input id="bm-ai-input" class="text-input" type="text" placeholder="e.g. Chill Capybara with lucky tangerine and matcha desk">
            <button type="button" id="bm-ai-run" class="btn btn-primary btn-sm">Assemble Live 3D Pet</button>
            <div id="bm-ai-status" class="ai-status" hidden></div>
          </div>
          <div>
            <p class="ctrl-label">Instant Prompt Presets</p>
            <div class="toggle-list">
              <button type="button" class="ctrl-chip" style="text-align:left;padding:8px 12px;" data-ai-preset="Chill Capybara wearing a lucky tangerine with matcha keyboard">Chill Capybara + Lucky Tangerine + Matcha</button>
              <button type="button" class="ctrl-chip" style="text-align:left;padding:8px 12px;" data-ai-preset="Sakura pink Axolotl with crystal tiara and boba tea">Sakura Axolotl + Crystal Tiara + Boba Tea</button>
              <button type="button" class="ctrl-chip" style="text-align:left;padding:8px 12px;" data-ai-preset="Starlight Unicorn with lavender keyboard and boba tea">Starlight Unicorn + Taro Keys + Boba Tea</button>
              <button type="button" class="ctrl-chip" style="text-align:left;padding:8px 12px;" data-ai-preset="Midnight Cyber Bot with headphones and mini code monitor">Midnight Cyber Bot + Headphones + Code Screen</button>
            </div>
          </div>
        </div>

        <div class="panel-body" data-panel-pane="scene" hidden>
          <div>
            <p class="ctrl-label">Simulated Foreground Mac App</p>
            <div class="ctrl-grid-2">
              <button type="button" class="ctrl-chip is-active" data-studio-app="cursor">Cursor</button>
              <button type="button" class="ctrl-chip" data-studio-app="figma">Figma</button>
              <button type="button" class="ctrl-chip" data-studio-app="spotify">Spotify</button>
              <button type="button" class="ctrl-chip" data-studio-app="zoom">Zoom (Auto-Hide)</button>
            </div>
          </div>
          <div class="toggle-list">
            <button type="button" id="bm-sw-notch" class="toggle-row">
              <span>MacBook Notch Dock</span>
              <span class="switch-track"><span class="switch-thumb"></span></span>
            </button>
            <button type="button" id="bm-sw-meeting" class="toggle-row">
              <span>Auto-Hide in Zoom Meetings</span>
              <span class="switch-track is-on"><span class="switch-thumb"></span></span>
            </button>
            <button type="button" id="bm-sw-muyu" class="toggle-row">
              <span>3D Wooden Fish (Press Enter)</span>
              <span class="switch-track is-on"><span class="switch-thumb"></span></span>
            </button>
            <button type="button" id="bm-sw-hud" class="toggle-row">
              <span>Bottom Glass HUD Pill</span>
              <span class="switch-track is-on"><span class="switch-thumb"></span></span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="cast" class="section section-surface">
  <div class="container">
    <div class="section-head-row">
      <div class="section-head">
        <h2 data-i18n="cast.title">Sixteen sculpted Apple Metal 3D companions</h2>
        <p class="lead" data-i18n="cast.sub">Zero flat 2D sprites. Every character is rendered in real-time 3D on Apple Silicon. Seven favorites ship free in BoopMate; Pro unlocks all sixteen plus 360° Turntable and 36,000+ DIY gene combos. Click any pet to test it live above.</p>
      </div>
      <div class="pill-strip">
        <button type="button" class="pill-btn is-active" data-cast-filter="all">All 16</button>
        <button type="button" class="pill-btn" data-cast-filter="free">Free (7)</button>
        <button type="button" class="pill-btn" data-cast-filter="pro">Pro (9)</button>
      </div>
    </div>

    <div class="cast-grid">
      {"".join(cast_cards_html)}
    </div>
  </div>
</section>

<section id="ritual" class="section section-tint">
  <div class="container">
    <div class="section-head">
      <h2 data-i18n="ritual.title">3D Wooden Fish, ASMR key sounds &amp; launch film</h2>
      <p class="lead" data-i18n="ritual.sub">Tap the 3D Wooden Fish to swing the mallet and collect karma, audition all five local ASMR key sound packs, and watch real Apple Metal footage captured straight from BoopMate v{VERSION}.</p>
    </div>

    <div class="ritual-grid">
      <div class="card">
        <div class="stage-top-bar">
          <span id="bm-ritual-name" class="stage-pet-title">Rose Quartz · Airy crystal chime</span>
          <span id="bm-ritual-count" class="badge badge-free" style="font-family:var(--font-mono);">Karma 108</span>
        </div>
        <div id="bm-ritual-stage" class="muyu-stage" role="button" tabindex="0" aria-label="Click to strike the 3D Wooden Fish">
          <canvas id="bm-ritual-canvas" class="pet3d-canvas"></canvas>
          <img id="bm-ritual-fallback" src="{muyu_fallback}" width="560" height="340" alt="BoopMate 3D Wooden Fish" hidden style="width:100%;height:100%;object-fit:contain;">
          <div id="bm-ritual-particles" class="particle-layer"></div>
          <span class="muyu-caption">Click anywhere to swing the 3D mallet</span>
        </div>
        <div class="muyu-skins">
          <button type="button" class="skin-pill" data-ritual-skin="wood"><span class="skin-dot" style="background:#8F4D2A;"></span><span>Sandwood</span></button>
          <button type="button" class="skin-pill is-active" data-ritual-skin="rose"><span class="skin-dot" style="background:#F472B6;"></span><span>Rose Quartz</span></button>
          <button type="button" class="skin-pill" data-ritual-skin="jade"><span class="skin-dot" style="background:#10B981;"></span><span>Jade</span></button>
          <button type="button" class="skin-pill" data-ritual-skin="gold"><span class="skin-dot" style="background:#F59E0B;"></span><span>24K Gold</span></button>
        </div>
      </div>

      <div class="card">
        <h3>Five offline ASMR key sound packs</h3>
        <p style="margin-top:8px;font-size:14px;color:var(--muted);">Synthesized and sampled locally with zero input lag. Click any sound card to hear real BoopMate audio.</p>
        <div class="asmr-list">
          <button type="button" class="asmr-pad is-active" data-asmr-pad="creamy">
            <div><strong>Creamy Thock</strong><span>Deep damped PBT switch thock (Free)</span></div>
            <span class="badge badge-free">Play</span>
          </button>
          <button type="button" class="asmr-pad" data-asmr-pad="bubble">
            <div><strong>Bubble Pop</strong><span>Playful cozy water-drop pop (Pro)</span></div>
            <span class="badge badge-pro">Play</span>
          </button>
          <button type="button" class="asmr-pad" data-asmr-pad="typewriter">
            <div><strong>Vintage Typewriter</strong><span>Crisp mechanical keybar click (Pro)</span></div>
            <span class="badge badge-pro">Play</span>
          </button>
          <button type="button" class="asmr-pad" data-asmr-pad="kalimba">
            <div><strong>Starlight Kalimba</strong><span>C-major pentatonic musical typing (Pro)</span></div>
            <span class="badge badge-pro">Play</span>
          </button>
          <button type="button" class="asmr-pad" data-asmr-pad="zen">
            <div><strong>Zen Woodblock</strong><span>Wooden Fish strike synced to keys (Pro)</span></div>
            <span class="badge badge-pro">Play</span>
          </button>
        </div>
      </div>
    </div>

    <div class="video-frame">
      <video class="video-player" src="{video_u}" poster="{poster_u}" controls preload="metadata" playsinline></video>
      <div class="video-meta">
        <span><strong>BoopMate v{VERSION} Official Launch Film</strong> · Captured 100% from real Apple Metal 3D rendering on macOS</span>
        <a href="/download" style="color:var(--accent);font-weight:700;">Download macOS Installer (16.7 MB) &rarr;</a>
      </div>
    </div>
  </div>
</section>

<section class="section section-surface">
  <div class="container">
    <div class="section-head">
      <h2 data-i18n="bento.title">Crafted for deep work on macOS</h2>
      <p class="lead" data-i18n="bento.sub">Pure Rust, GPUI, and native Apple Metal shaders with adaptive idle frame pacing. Zero Electron bloat, zero keystroke uploads, and automatic privacy shielding during video calls.</p>
    </div>

    <div class="bento-grid">
      <article class="bento-cell bento-rose">
        <div>
          <h3>AI One-Sentence Pet Creator &amp; 36,000+ DNA Combos</h3>
          <p style="margin-top:10px;font-size:15px;color:var(--muted);">Describe any desktop pet in plain words and watch Apple Metal assemble ears, markings, eyes, keyboard, and props live. Works offline with the local parser or BYOK via OpenAI, DeepSeek, OpenRouter, and local Ollama.</p>
        </div>
        <div class="tag-row">
          <span class="mono-tag">Offline Local AI</span>
          <span class="mono-tag">OpenAI</span>
          <span class="mono-tag">DeepSeek</span>
          <span class="mono-tag">OpenRouter</span>
          <span class="mono-tag">Ollama</span>
        </div>
      </article>

      <article class="bento-cell bento-obsidian">
        <div>
          <h3>Adaptive Apple Metal Engine</h3>
          <p style="margin-top:10px;font-size:15px;">Zero proprietary Live2D bloat and zero Electron RAM overhead. Automatically steps down to low-power idle pacing when you pause and snaps straight back to 60 FPS on the first keystroke.</p>
        </div>
        <div class="bento-stats">
          <div>
            <div class="stat-num">60 / 24</div>
            <div class="stat-label">Active / Idle Adaptive FPS</div>
          </div>
          <div>
            <div class="stat-num">100%</div>
            <div class="stat-label">Local Private · Zero Keylogs</div>
          </div>
        </div>
      </article>

      <article class="bento-cell bento-mist">
        <div>
          <h3>Pomodoro, Daily Tarot &amp; Wellness</h3>
          <p style="margin-top:10px;font-size:15px;color:var(--muted);">Study-With-Me focus timer, four offline stereo soundscapes (Rain, Fireplace, Ocean, Lo-Fi), twelve positive Daily Tarot cards with 1-click lucky desk styling, and 20-20-20 eye-care reminders.</p>
        </div>
        <p style="font-size:13px;font-weight:700;color:var(--ink);">Auto-hides in Zoom / Meet / fullscreen video · Snaps neatly under the MacBook Notch</p>
      </article>

      <article class="bento-cell bento-visual">
        <div>
          <h3>24 Sculpted 3D Accessories &amp; Blind-Box Wardrobe</h3>
          <p style="margin-top:10px;font-size:15px;color:var(--muted);">Earn Fish Coins as you type to unbox Crystal Tiara, Lucky Tangerine, Strawberry Beret, Boba Tea, Mini Code Monitor, and Cyber Shades fitted cleanly in real 3D space.</p>
        </div>
        <div class="pet-thumb" style="height:190px;background:var(--bg);border:1px solid var(--border);">
          <img src="{bento_fox}" width="560" height="340" alt="BoopMate Sakura Fox wearing sculpted 3D accessories" loading="lazy">
        </div>
      </article>
    </div>
  </div>
</section>

<section id="reports" class="section section-tint">
  <div class="container">
    <div class="section-head">
      <h2 data-i18n="reports.title">Six retina Daily Report Card themes</h2>
      <p class="lead" data-i18n="reports.sub">Turn your daily typing rhythm, peak WPM, Wooden Fish karma, Tarot card, and top Mac apps into a 1200×760 PNG card in English, Chinese, Japanese, or Korean.</p>
    </div>

    <div class="pill-strip" style="margin-top:20px;">
      <button type="button" class="pill-btn is-active" data-report-btn data-report-src="{rep_sakura}" data-report-caption="Sakura Cream · Pastel cream editorial card (1200x760 PNG)">Sakura Cream</button>
      <button type="button" class="pill-btn" data-report-btn data-report-src="{rep_midnight}" data-report-caption="Midnight Star · Included free in BoopMate (1200x760 PNG)">Midnight Star (Free)</button>
      <button type="button" class="pill-btn" data-report-btn data-report-src="{rep_cloud}" data-report-caption="Minimal Cloud · Clean studio monochrome card (1200x760 PNG)">Minimal Cloud</button>
      <button type="button" class="pill-btn" data-report-btn data-report-src="{rep_matcha}" data-report-caption="Matcha Zen · Botanical sage desk poster (1200x760 PNG)">Matcha Zen</button>
      <button type="button" class="pill-btn" data-report-btn data-report-src="{rep_lavender}" data-report-caption="Lavender Mist · Soft lilac starlight palette (1200x760 PNG)">Lavender Mist</button>
      <button type="button" class="pill-btn" data-report-btn data-report-src="{rep_gold}" data-report-caption="24K Gold · Velvet black with gold foil accents (1200x760 PNG)">24K Gold</button>
      <button type="button" class="pill-btn" data-report-btn data-report-src="{rep_ja}" data-report-caption="Japanese UI · Native localization for Japan creators">日本語</button>
      <button type="button" class="pill-btn" data-report-btn data-report-src="{rep_ko}" data-report-caption="Korean UI · Native localization for Korea creators">한국어</button>
    </div>

    <div class="report-stage">
      <div class="report-img-wrap">
        <img id="bm-report-img" src="{rep_sakura}" width="1200" height="760" alt="BoopMate Daily Report Card retina preview" loading="lazy">
      </div>
      <div class="report-caption-bar">
        <span id="bm-report-caption" style="font-weight:700;color:var(--ink);">Sakura Cream · Pastel cream editorial card (1200x760 PNG)</span>
        <span>1-click save &amp; clipboard copy inside BoopMate</span>
      </div>
    </div>
  </div>
</section>

<section class="section section-surface">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">MACOS DESKTOP PET GUIDES</span>
      <h2>Explore desktop pets for Mac</h2>
      <p class="lead">Compare native Apple Metal 3D desktop pets against browser widgets, learn how real-time keystroke sync works privately, or install your first Mac desktop pet in two minutes.</p>
    </div>

    <div class="compare-grid">
      <a href="/best-desktop-pets-for-mac" class="guide-card">
        <div>
          <h3>Best Desktop Pets for Mac (2026)</h3>
          <p style="margin-top:8px;">Native Apple Metal 3D vs browser overlays, Shimeji, and notch pets compared on CPU overhead, privacy, and live keyboard sync.</p>
        </div>
        <span class="guide-link">Read comparison &rarr;</span>
      </a>
      <a href="/boopmate-vs-bongo-cat" class="guide-card">
        <div>
          <h3>BoopMate vs Bongo Cat vs Shimeji</h3>
          <p style="margin-top:8px;">Direct head-to-head comparison with Steam/GitHub Bongo Cat, Shimejiko, OpenPets, and Paw-Paw on macOS.</p>
        </div>
        <span class="guide-link">Compare side by side &rarr;</span>
      </a>
      <a href="/desktop-pet-that-types-with-you" class="guide-card">
        <div>
          <h3>Desktop Pet That Types With You</h3>
          <p style="margin-top:8px;">How real-time 61-key ANSI sync, Flow Fever, ASMR switch audio, and local macOS Input Monitoring work with zero keylogging.</p>
        </div>
        <span class="guide-link">See how typing sync works &rarr;</span>
      </a>
      <a href="/how-to-get-a-desktop-pet-on-mac" class="guide-card">
        <div>
          <h3>How to Get a Desktop Pet on Mac</h3>
          <p style="margin-top:8px;">Step-by-step free setup for Apple Silicon Macs: live WebGL2 preview, DMG install, Gatekeeper approval, and Notch docking.</p>
        </div>
        <span class="guide-link">Open setup guide &rarr;</span>
      </a>
      <a href="/is-boopmate-safe" class="guide-card">
        <div>
          <h3>Is BoopMate Safe on Mac?</h3>
          <p style="margin-top:8px;">Transparent breakdown of macOS Input Monitoring, password Secure Input, Gatekeeper, SHA-256 verification, and local privacy boundaries.</p>
        </div>
        <span class="guide-link">Read safety breakdown &rarr;</span>
      </a>
    </div>

    <div class="section-head-row" style="margin-top:56px;padding-top:40px;border-top:1px solid var(--border);">
      <div class="section-head">
        <span class="eyebrow">FREE TO START · PRO LICENSE</span>
        <h2>Start free on Mac, upgrade to Pro anytime</h2>
        <p class="lead">Download BoopMate v{VERSION} free — a native 3D desktop pet for macOS with 7 sculpted companions and a full 7-day no-card Pro trial inside the app. Ready to keep everything? Unlock Pro with Monthly, Yearly, or one-time Lifetime licensing.</p>
      </div>
      <div class="hero-cta-row">
        <a href="{DMG_URL}" class="btn btn-primary">Download Mac DMG (Free)</a>
        <a href="/pricing" class="btn btn-secondary">View Pro Plans &amp; Buy</a>
      </div>
    </div>
  </div>
</section>
"""


def build_pricing_markup() -> str:
    return f"""
<section class="page-hero">
  <div class="container">
    <span class="eyebrow">BOOPMATE PRO LICENSING</span>
    <h1 style="margin-top:10px;">BoopMate Pricing — Desktop Pet for macOS</h1>
    <p class="lead" style="margin-top:12px;">Download BoopMate free with 7 sculpted 3D desktop pets and a 7-day in-app Pro trial. Purchase a Pro license below to receive your instant BOOP-PRO activation key.</p>

    <div data-gf-if-paid hidden class="notice-banner notice-success">
      <strong>Payment confirmed!</strong> Your verified BoopMate Pro license key is ready below. Copy and paste it into BoopMate → Pro Membership → Activate.
    </div>
    <div data-gf-if-pending hidden class="notice-banner notice-warn">
      <strong>Payment is being confirmed.</strong> Your license key will appear automatically once Stripe finalizes your order. Refresh in a few seconds or check <a href="/account" style="text-decoration:underline;font-weight:700;">Account &amp; License Keys</a>.
    </div>
    <div data-gf-if-failed hidden class="notice-banner notice-error">
      <strong>Payment was not completed.</strong> No charge was made. You can try another payment method below.
    </div>

    <div id="bm-license-box" class="license-card" hidden></div>
    <div id="bm-pay-status" class="notice-banner" role="status">Checking live Stripe checkout status...</div>
  </div>
</section>

<section class="section" style="padding-top:12px;">
  <div class="container">
    <h2 style="font-size:24px;">Choose your BoopMate Pro license</h2>
    <div class="pricing-grid">
      <article class="plan-card">
        <div>
          <div class="stage-top-bar" style="margin-bottom:0;">
            <h3>Monthly Pass</h3>
            <span class="badge badge-free">Flexible</span>
          </div>
          <div class="plan-price-row">
            <span class="plan-price" data-gf-price="pro-monthly-pass">$3.99</span>
            <span class="plan-unit">/ 30 days</span>
          </div>
          <p style="margin-top:6px;font-size:13px;color:var(--muted);">One-time 30-day Pro pass via Stripe. No auto-renewal surprise; instant BOOP-MON key delivery.</p>
          <ul class="check-list">
            <li><span class="check-mark">&#10003;</span><span>All 16 sculpted Apple Metal 3D companions</span></li>
            <li><span class="check-mark">&#10003;</span><span>24 3D accessories, 8 fur tints &amp; 6 keyboards</span></li>
            <li><span class="check-mark">&#10003;</span><span>6 Wooden Fish skins + 5 ASMR sound packs</span></li>
            <li><span class="check-mark">&#10003;</span><span>AI Pet Creator (24 slots + BYOK LLM APIs)</span></li>
            <li><span class="check-mark">&#10003;</span><span>6 watermark-free 1200x760 Daily Report themes</span></li>
          </ul>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button type="button" class="btn btn-secondary" data-gf-buy="pro-monthly-pass" data-gf-provider="stripe">Buy Monthly Pass</button>
          <a href="{DMG_URL}" class="btn btn-ghost" data-bm-buy-fallback hidden>Download &amp; Start 7-Day Free Trial</a>
        </div>
      </article>

      <article class="plan-card is-featured">
        <div>
          <div class="stage-top-bar" style="margin-bottom:0;">
            <h3>Yearly Pro</h3>
            <span class="badge badge-pro">Best Value · Save 48%</span>
          </div>
          <div class="plan-price-row">
            <span class="plan-price" data-gf-price="pro-yearly-pass">$24.99</span>
            <span class="plan-orig" data-gf-original-price="pro-yearly-pass">$47.88</span>
            <span class="plan-unit">/ year</span>
          </div>
          <p style="margin-top:6px;font-size:13px;color:var(--muted);">Full year of BoopMate Pro via Stripe Checkout. Instant BOOP-PRO license key right after payment.</p>
          <ul class="check-list">
            <li><span class="check-mark">&#10003;</span><span>Everything in Monthly Pass for 12 full months</span></li>
            <li><span class="check-mark">&#10003;</span><span>360° Turntable studio &amp; full trick animations</span></li>
            <li><span class="check-mark">&#10003;</span><span>4 offline stereo ambient soundscapes</span></li>
            <li><span class="check-mark">&#10003;</span><span>12 Daily Tarot cards + 1-click lucky desk sync</span></li>
            <li><span class="check-mark">&#10003;</span><span>Priority macOS feature updates throughout the year</span></li>
          </ul>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button type="button" class="btn btn-primary" data-gf-buy="pro-yearly-pass" data-gf-provider="stripe">Buy Yearly Pro</button>
          <a href="{DMG_URL}" class="btn btn-primary" data-bm-buy-fallback hidden>Download &amp; Start 7-Day Free Trial</a>
        </div>
      </article>

      <article class="plan-card">
        <div>
          <div class="stage-top-bar" style="margin-bottom:0;">
            <h3>Lifetime Pro</h3>
            <span class="badge badge-emerald">Pay Once Forever</span>
          </div>
          <div class="plan-price-row">
            <span class="plan-price" data-gf-price="pro-lifetime">$49.99</span>
            <span class="plan-orig" data-gf-original-price="pro-lifetime">$79.00</span>
            <span class="plan-unit">one-time</span>
          </div>
          <p style="margin-top:6px;font-size:13px;color:var(--muted);">Own BoopMate Pro permanently with a single payment. Instant BOOP-LIFE license key delivered on screen and via email receipt.</p>
          <ul class="check-list">
            <li><span class="check-mark">&#10003;</span><span>Permanent offline BOOP-LIFE activation key</span></li>
            <li><span class="check-mark">&#10003;</span><span>All 16 current 3D companions &amp; future 2.x additions</span></li>
            <li><span class="check-mark">&#10003;</span><span>All 3D wardrobe packs, Wooden Fish skins &amp; ASMR packs</span></li>
            <li><span class="check-mark">&#10003;</span><span>Lifetime access to AI Pet Creator &amp; Report Studio</span></li>
            <li><span class="check-mark">&#10003;</span><span>Zero recurring bills ever</span></li>
          </ul>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button type="button" class="btn btn-dark" data-gf-buy="pro-lifetime" data-gf-provider="stripe">Buy Lifetime License</button>
          <a href="{DMG_URL}" class="btn btn-secondary" data-bm-buy-fallback hidden>Download &amp; Start 7-Day Free Trial</a>
        </div>
      </article>
    </div>

    <div class="section-head" style="margin-top:56px;">
      <h2>Free vs BoopMate Pro comparison</h2>
      <p class="lead">Every download of BoopMate includes core native Metal 3D companionship free forever. Pro unlocks the complete creative studio.</p>
    </div>

    <div class="compare-grid">
      <div class="compare-card">
        <h3>3D Sculpted Companions</h3>
        <p class="compare-line"><strong>Free:</strong> 7 starter companions (Cat, Bunny, Puppy, Calico, Capybara, Bear, Koala)</p>
        <p class="compare-line compare-line-pro"><strong>Pro:</strong> All 16 companions + 360° Turntable showcase</p>
      </div>
      <div class="compare-card">
        <h3>3D Wardrobe &amp; Desk Themes</h3>
        <p class="compare-line"><strong>Free:</strong> 12 starter 3D items + classic desk &amp; keyboard themes</p>
        <p class="compare-line compare-line-pro"><strong>Pro:</strong> 24 sculpted accessories + 8 pastel fur tints + 6 keyboards</p>
      </div>
      <div class="compare-card">
        <h3>3D Wooden Fish &amp; ASMR</h3>
        <p class="compare-line"><strong>Free:</strong> Classic Sandwood Wooden Fish + Creamy Thock sound</p>
        <p class="compare-line compare-line-pro"><strong>Pro:</strong> 6 Wooden Fish skins + Auto-Zen + all 5 ASMR sound packs</p>
      </div>
      <div class="compare-card">
        <h3>AI Pet Creator</h3>
        <p class="compare-line"><strong>Free:</strong> 3 saved slots with local offline generation</p>
        <p class="compare-line compare-line-pro"><strong>Pro:</strong> 24 saved slots + BYOK OpenAI, DeepSeek, OpenRouter &amp; Ollama</p>
      </div>
      <div class="compare-card">
        <h3>Daily Report Cards &amp; Tarot</h3>
        <p class="compare-line"><strong>Free:</strong> 3 starter report themes + daily Tarot preview</p>
        <p class="compare-line compare-line-pro"><strong>Pro:</strong> 6 watermark-free 1200x760 PNG themes + 1-click Lucky Desk sync</p>
      </div>
      <div class="compare-card">
        <h3>Checkout, Billing &amp; Refunds</h3>
        <p class="compare-line"><strong>Checkout:</strong> Processed securely by Stripe. Applicable taxes are shown at checkout.</p>
        <p class="compare-line"><strong>Support:</strong> Read our <a href="/refund" style="color:var(--accent);text-decoration:underline;font-weight:700;">Refund Policy</a> or recover keys on <a href="/account" style="color:var(--accent);text-decoration:underline;font-weight:700;">Account</a>.</p>
      </div>
    </div>
  </div>
</section>
"""


def build_download_markup() -> str:
    return f"""
<section class="page-hero">
  <div class="container">
    <span class="eyebrow">MACOS RELEASE · V{VERSION}</span>
    <h1 style="margin-top:10px;">Download BoopMate for macOS</h1>
    <p class="lead" style="margin-top:12px;">Native Rust, GPUI, and Apple Metal binary compiled for Apple Silicon Macs. Includes 7 free 3D companions and a 7-day free Pro trial with zero account required.</p>
  </div>
</section>

<section class="section" style="padding-top:16px;">
  <div class="container download-hero-grid">
    <div class="card">
      <div class="stage-top-bar">
        <h2>BoopMate v{VERSION} (Apple Silicon)</h2>
        <span class="badge badge-emerald">macOS 12+ · arm64</span>
      </div>
      <p style="margin-top:10px;font-size:15px;color:var(--muted);">Standalone signed macOS disk image (`BoopMate-{VERSION}-macOS-arm64.dmg`, 16.7 MB). Drag BoopMate.app into Applications and launch in seconds.</p>
      <div class="hero-cta-row" style="margin-top:20px;">
        <a href="{DMG_URL}" class="btn btn-primary">Download DMG Installer (16.7 MB)</a>
        <a href="{RELEASE_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">GitHub Release Notes</a>
      </div>

      <div style="margin-top:24px;padding-top:20px;border-top:1px solid var(--border);">
        <p class="ctrl-label">SHA-256 Verification Checksum</p>
        <div class="code-block">{DMG_SHA256}</div>
        <button type="button" id="bm-copy-sha" data-sha="{DMG_SHA256}" class="btn btn-ghost btn-sm" style="margin-top:10px;">Copy SHA-256 Checksum</button>
      </div>

      <div style="margin-top:28px;padding-top:20px;border-top:1px solid var(--border);">
        <h3>3-Step macOS Setup</h3>
        <ol style="margin-top:12px;padding-left:20px;display:flex;flex-direction:column;gap:10px;font-size:14px;color:var(--muted);">
          <li><strong style="color:var(--ink);">Install:</strong> Open <code style="font-family:var(--font-mono);">BoopMate-{VERSION}-macOS-arm64.dmg</code> and drag <strong>BoopMate</strong> into your <strong>Applications</strong> folder.</li>
          <li><strong style="color:var(--ink);">Grant Input Monitoring:</strong> On first launch, follow the guided permission prompt in System Settings → Privacy &amp; Security → Input Monitoring so your pet reacts to real keystrokes locally.</li>
          <li><strong style="color:var(--ink);">Try Pro or Activate Key:</strong> Open the BoopMate Studio window → <strong>Pro Membership</strong> to start a 7-day free trial or paste your <code style="font-family:var(--font-mono);">BOOP-PRO</code> key from <a href="/pricing" style="color:var(--accent);text-decoration:underline;">boopmate.com/pricing</a>.</li>
        </ol>
      </div>
    </div>

    <div class="card">
      <h3>What is new in v{VERSION}</h3>
      <ul class="check-list">
        <li><span class="check-mark">&#10003;</span><span>16 sculpted Apple Metal 3D companions including Chill Capybara, Kawaii Axolotl, Starlight Unicorn, Cozy Koala, Snow Penguin, and Cloud Lamb</span></li>
        <li><span class="check-mark">&#10003;</span><span>Zero proprietary Live2D runtime symbols, 100% pure Metal SDF rendering</span></li>
        <li><span class="check-mark">&#10003;</span><span>61-key ANSI mechanical keyboard sync with 5 local ASMR sound packs</span></li>
        <li><span class="check-mark">&#10003;</span><span>Sculpted 3D Wooden Fish with articulated mallet &amp; karma popups</span></li>
        <li><span class="check-mark">&#10003;</span><span>Guided macOS Input Monitoring flow &amp; Zoom/fullscreen auto-hide</span></li>
        <li><span class="check-mark">&#10003;</span><span>6 retina 1200x760 Daily Report themes in 10 app languages</span></li>
      </ul>
      <div style="margin-top:24px;padding-top:20px;border-top:1px solid var(--border);">
        <h3>Want to try before downloading?</h3>
        <p style="margin-top:8px;font-size:14px;color:var(--muted);">Test all 16 sculpted 3D desktop pets, keyboard sync, Wooden Fish, and AI Pet Creator directly in your browser.</p>
        <a href="/#studio" class="btn btn-secondary" style="margin-top:14px;width:100%;">Open Live WebGL2 3D Studio</a>
      </div>
    </div>
  </div>
</section>

<section class="section section-tint">
  <div class="container">
    <div class="download-hero-grid">
      <div class="card">
        <h2>macOS System Requirements</h2>
        <p style="margin-top:8px;font-size:14px;color:var(--muted);">BoopMate is compiled directly to native Apple Silicon machine code with Rust, GPUI, and Apple Metal shaders so your desktop pet feels effortless even beside Xcode, Cursor, or Figma.</p>
        <div class="table-scroll">
          <table class="spec-table">
            <thead>
              <tr>
                <th>Requirement</th>
                <th>Specification</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Mac Hardware</strong></td>
                <td>Apple Silicon Mac (M1, M2, M3, M4 series — arm64 native)</td>
              </tr>
              <tr>
                <td><strong>macOS Version</strong></td>
                <td>macOS 12.0 Monterey, macOS 13 Ventura, macOS 14 Sonoma, or macOS 15 Sequoia</td>
              </tr>
              <tr>
                <td><strong>Installer Size</strong></td>
                <td>16.7 MB DMG (17,527,977 bytes); ~42 MB installed in /Applications</td>
              </tr>
              <tr>
                <td><strong>Graphics Engine</strong></td>
                <td>Native Apple Metal SDF raymarching (adaptive 60 FPS active / 24 FPS idle)</td>
              </tr>
              <tr>
                <td><strong>Permissions</strong></td>
                <td>Optional Input Monitoring for global 61-key typing sync across apps (100% local memory)</td>
              </tr>
              <tr>
                <td><strong>Network &amp; Privacy</strong></td>
                <td>Works completely offline; zero keystrokes or text ever uploaded</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h3 style="margin-top:26px;">macOS Gatekeeper &amp; First-Launch Unlock</h3>
        <p style="margin-top:8px;font-size:14px;color:var(--muted);">If macOS shows a Gatekeeper notice when opening an indie DMG downloaded outside the Mac App Store, you can approve BoopMate safely in four quick steps:</p>
        <ol style="margin-top:10px;padding-left:20px;display:flex;flex-direction:column;gap:8px;font-size:14px;color:var(--muted);">
          <li><strong style="color:var(--ink);">Verify checksum (optional):</strong> Run <code style="font-family:var(--font-mono);">shasum -a 256 ~/Downloads/BoopMate-{VERSION}-macOS-arm64.dmg</code> in Terminal and confirm it matches the SHA-256 checksum above.</li>
          <li><strong style="color:var(--ink);">Move to Applications first:</strong> Drag <strong>BoopMate.app</strong> out of the mounted DMG into <code style="font-family:var(--font-mono);">/Applications</code> before launching.</li>
          <li><strong style="color:var(--ink);">Approve in Privacy &amp; Security:</strong> If macOS blocks the first open, click <strong>Done</strong>, open <strong>System Settings → Privacy &amp; Security</strong>, scroll down to the BoopMate notice, and click <strong>Open Anyway</strong>.</li>
          <li><strong style="color:var(--ink);">Enable Input Monitoring:</strong> Inside BoopMate's guided onboarding card, toggle <strong>BoopMate</strong> on under <strong>Privacy &amp; Security → Input Monitoring</strong> so your 3D desktop pet types live with every app.</li>
        </ol>
      </div>

      <div class="card">
        <h2>Native Mac App vs Browser WebGL2 Demo</h2>
        <p style="margin-top:8px;font-size:14px;color:var(--muted);">The interactive WebGL2 sandbox on <a href="/#studio" style="color:var(--accent-deep);font-weight:700;text-decoration:underline;">boopmate.com</a> runs the same 3D companion shaders, while the native macOS desktop pet app adds full OS-level integration:</p>
        <div class="table-scroll">
          <table class="spec-table">
            <thead>
              <tr>
                <th>Capability</th>
                <th>Browser Demo</th>
                <th>macOS App</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>16 Sculpted 3D Pets</strong></td>
                <td>All 16 previewable</td>
                <td>7 Free + 9 Pro</td>
              </tr>
              <tr>
                <td><strong>Global Typing Sync</strong></td>
                <td>Inside browser tab</td>
                <td>Every Mac app</td>
              </tr>
              <tr>
                <td><strong>MacBook Notch Dock</strong></td>
                <td>Simulated preview</td>
                <td>Native floating overlay</td>
              </tr>
              <tr>
                <td><strong>Zoom / Fullscreen Hide</strong></td>
                <td>Simulated toggle</td>
                <td>Automatic OS detection</td>
              </tr>
              <tr>
                <td><strong>Daily PNG Reports</strong></td>
                <td>Sample gallery</td>
                <td>Real local daily stats</td>
              </tr>
              <tr>
                <td><strong>Offline License Key</strong></td>
                <td>Web checkout</td>
                <td>Offline BOOP-PRO activation</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h3 style="margin-top:26px;">Updating &amp; Clean Uninstall</h3>
        <p style="margin-top:8px;font-size:14px;color:var(--muted);"><strong style="color:var(--ink);">Upgrading from an older version:</strong> Quit BoopMate from the menu bar, mount the new DMG, and drag <strong>BoopMate.app</strong> into <code style="font-family:var(--font-mono);">/Applications</code> choosing <strong>Replace</strong>. Your Fish Coins, unlocked accessories, custom AI pets, and active <code style="font-family:var(--font-mono);">BOOP-PRO</code> license are stored locally in your user profile and carry over automatically.</p>
        <p style="margin-top:10px;font-size:14px;color:var(--muted);"><strong style="color:var(--ink);">Clean uninstall:</strong> Quit BoopMate, move <code style="font-family:var(--font-mono);">/Applications/BoopMate.app</code> to Trash, remove BoopMate from <strong>System Settings → Privacy &amp; Security → Input Monitoring</strong>, and optionally delete <code style="font-family:var(--font-mono);">~/Library/Application Support/BoopMate</code>.</p>

        <div style="margin-top:22px;padding-top:18px;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;gap:10px;">
          <a href="/how-to-get-a-desktop-pet-on-mac" class="btn btn-ghost btn-sm">Full Mac Setup Guide</a>
          <a href="/desktop-pet-that-types-with-you" class="btn btn-ghost btn-sm">How Typing Sync Works</a>
          <a href="/best-desktop-pets-for-mac" class="btn btn-ghost btn-sm">Compare Mac Desktop Pets</a>
        </div>
      </div>
    </div>
  </div>
</section>
"""


def build_account_markup() -> str:
    return """
<section class="page-hero">
  <div class="container">
    <span class="eyebrow">ORDERS &amp; ACTIVATION</span>
    <h1 style="margin-top:10px;">Account &amp; BoopMate Pro License Keys</h1>
    <p class="lead" style="margin-top:12px;">Access your verified BOOP-PRO activation keys, review completed Stripe orders, or restore a guest purchase on a new Mac using your payment email.</p>

    <div data-gf-if-paid hidden class="notice-banner notice-success">
      <strong>Order verified!</strong> Your BoopMate Pro activation key is displayed below.
    </div>
    <div id="bm-license-box" class="license-card" hidden></div>
  </div>
</section>

<section class="section" style="padding-top:16px;">
  <div class="container download-hero-grid">
    <div class="card">
      <div class="stage-top-bar">
        <h2>Your Orders &amp; Keys</h2>
        <div class="pill-strip">
          <button type="button" class="btn btn-primary btn-sm" data-gf-login data-gf-if-guest>Sign in</button>
          <button type="button" class="btn btn-secondary btn-sm" data-gf-manage data-gf-if-subscribed hidden>Manage Billing</button>
          <button type="button" class="btn btn-ghost btn-sm" data-gf-logout data-gf-if-member hidden>Sign out</button>
        </div>
      </div>

      <div data-gf-if-member hidden style="margin-top:12px;padding:12px 14px;border-radius:10px;background:var(--bg);border:1px solid var(--border);font-size:13px;">
        Signed in as <strong data-gf-member-name>Member</strong> (<span data-gf-member-email></span>)
      </div>

      <div id="bm-orders-list" style="margin-top:16px;display:flex;flex-direction:column;gap:12px;">
        <p style="font-size:14px;color:var(--muted);">Checking your browser session for verified orders...</p>
      </div>

      <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;gap:10px;">
        <a href="/pricing" class="btn btn-primary btn-sm">Purchase Pro License</a>
        <a href="/download" class="btn btn-secondary btn-sm">Download Mac App</a>
      </div>
    </div>

    <div class="card">
      <h2>Recover License Key by Email</h2>
      <p style="margin-top:8px;font-size:14px;color:var(--muted);">Switched browsers or moved to a new Mac? Enter the email address used during Stripe Checkout and we will send a one-click recovery link to restore your verified license keys.</p>
      <form id="bm-restore-form" style="margin-top:16px;display:flex;flex-direction:column;gap:12px;">
        <label for="bm-restore-email" class="ctrl-label" style="margin-bottom:0;">Checkout Email Address</label>
        <input id="bm-restore-email" type="email" required class="text-input" placeholder="you@example.com">
        <button type="submit" class="btn btn-dark">Send Recovery Link</button>
      </form>
      <div id="bm-restore-msg" class="notice-banner" hidden></div>

      <div style="margin-top:24px;padding-top:18px;border-top:1px solid var(--border);">
        <h3>Need help with an order?</h3>
        <p style="margin-top:6px;font-size:14px;color:var(--muted);">Email <a href="mailto:contact@boopmate.com" style="color:var(--accent);font-weight:700;text-decoration:underline;">contact@boopmate.com</a> with your order reference ID and checkout email.</p>
      </div>
    </div>
  </div>
</section>
"""


def build_pages_data():
    pages = [
        {
            "path": "/",
            "kind": "page",
            "title": "BoopMate — Real-Time Apple Metal 3D Desktop Pets for macOS",
            "description": "Try 16 sculpted 3D desktop pets live in WebGL2 or download BoopMate for macOS with 61-key sync, 3D Wooden Fish, ASMR sounds, and AI Pet Creator.",
            "status": "ready",
            "content": {
                "markup": build_home_markup(),
                "faq": [
                    {
                        "q": "Does BoopMate record or upload what I type?",
                        "a": "No. BoopMate processes keyboard and mouse events strictly in local macOS memory to animate paws and count aggregate daily taps. Zero keystrokes or text ever leave your Mac."
                    },
                    {
                        "q": "Which Macs and macOS versions are supported?",
                        "a": "BoopMate v2.4.1 runs natively on Apple Silicon Macs (M1, M2, M3, M4) running macOS 12.0 Monterey or newer, powered directly by Apple Metal."
                    },
                    {
                        "q": "How do I activate BoopMate Pro after purchasing?",
                        "a": "After Stripe Checkout completes on boopmate.com/pricing, your verified BOOP-PRO license key appears immediately on screen and in your Account page. Paste it inside BoopMate under Pro Membership to unlock all features offline."
                    },
                    {
                        "q": "Can I test BoopMate before buying?",
                        "a": "Yes. You can test all 16 3D companions live in the browser WebGL2 studio on boopmate.com and download the free macOS app which includes 7 starter companions plus a 7-day no-card Pro trial."
                    },
                    {
                        "q": "Will BoopMate get in the way during video calls?",
                        "a": "No. BoopMate automatically hides during Zoom and fullscreen video playback, and can dock neatly under the MacBook Notch."
                    },
                    {
                        "q": "What is the difference between Yearly Pro and Lifetime Pro?",
                        "a": "Both unlock all 16 3D companions, 24 accessories, 6 Wooden Fish skins, 5 ASMR sound packs, 24 AI Creator slots, and 6 watermark-free report themes. Lifetime ($49.99 once) never renews."
                    },
                    {
                        "q": "Does BoopMate support older Intel Macs or only Apple Silicon?",
                        "a": "BoopMate v2.4.1 is built natively for Apple Silicon Macs (M1, M2, M3, M4 series, arm64) on macOS 12.0 or newer. Intel (x86_64) Macs are not supported in the v2.4.1 DMG, though Intel Mac users can still try the live WebGL2 3D studio in any browser."
                    },
                    {
                        "q": "Is BoopMate safe to install and how does privacy work between the app and website?",
                        "a": "The native macOS app runs 100% locally with zero keylogging and publishes a verifiable SHA-256 DMG checksum. Website visits use minimal privacy-minded analytics and Stripe for order processing, while optional BYOK AI prompts only go to the provider you choose. Read the full breakdown at boopmate.com/is-boopmate-safe."
                    },
                    {
                        "q": "Does BoopMate support multiple displays, click-through mode, and personal multi-Mac use?",
                        "a": "Yes. You can position BoopMate freely across connected displays, toggle Notch Dock or click-through overlay controls from the menu bar, and use your personal BOOP-PRO license key across Apple Silicon Macs you personally own."
                    }
                ]
            },
            "body": ""
        },
        {
            "path": "/pricing",
            "kind": "page",
            "title": "BoopMate Pricing — Free, Yearly Pro & Lifetime License",
            "description": "Compare BoopMate Free vs Pro. Unlock all 16 Metal 3D companions, 3D Wooden Fish skins, ASMR key packs, and AI Creator with instant BOOP-PRO keys.",
            "status": "ready",
            "content": {
                "markup": build_pricing_markup(),
                "faq": [
                    {
                        "q": "Do I need an account to purchase a BoopMate Pro pass?",
                        "a": "No. Monthly Pass, Yearly Pro, and Lifetime Pro all support guest checkout via Stripe. Your verified license key appears immediately upon redirect and can be recovered anytime via your checkout email."
                    },
                    {
                        "q": "How are refunds handled?",
                        "a": "All purchases are backed by our clear Refund Policy at boopmate.com/refund. Contact contact@boopmate.com with your order ID for prompt assistance."
                    }
                ]
            },
            "body": ""
        },
        {
            "path": "/download",
            "kind": "page",
            "title": "Download BoopMate v2.4.1 for macOS (Apple Silicon DMG)",
            "description": "Download the official BoopMate v2.4.1 macOS DMG installer (16.7 MB, Apple Silicon, macOS 12+) with SHA-256 verification and 3-step Input Monitoring setup guide.",
            "status": "ready",
            "content": {
                "markup": build_download_markup(),
                "faq": [
                    {
                        "q": "How large is the BoopMate macOS installer?",
                        "a": "BoopMate-2.4.1-macOS-arm64.dmg is 16.7 MB (17,527,977 bytes) and contains zero Electron or proprietary Live2D frameworks."
                    },
                    {
                        "q": "Why does BoopMate ask for macOS Input Monitoring permission?",
                        "a": "macOS requires Input Monitoring permission so desktop pets can react to keystrokes across apps. BoopMate uses this strictly in local memory and never logs or transmits typed text."
                    },
                    {
                        "q": "What if macOS Gatekeeper asks to confirm opening BoopMate?",
                        "a": "Move BoopMate.app into Applications first, then open System Settings -> Privacy & Security and click Open Anyway next to the BoopMate notice. You can also verify the DMG with the SHA-256 checksum on this page."
                    },
                    {
                        "q": "Will updating to v2.4.1 erase my Fish Coins or Pro license?",
                        "a": "No. Replacing BoopMate.app in /Applications preserves your local user settings, Fish Coins, unlocked 3D gear, AI Creator slots, and activated BOOP-PRO license key."
                    }
                ]
            },
            "body": ""
        },
        {
            "path": "/best-desktop-pets-for-mac",
            "kind": "page",
            "title": "Best Desktop Pets for Mac (2026): Native 3D vs Web Apps",
            "description": "Compare the best desktop pets for Mac in 2026: native Apple Metal 3D companions vs Shimeji, Notchy, and browser pets by CPU usage, privacy, and typing sync.",
            "status": "ready",
            "content": {
                "faq": [
                    {
                        "q": "What is the best desktop pet for Mac with real keyboard typing animation?",
                        "a": "BoopMate is purpose-built for Apple Silicon Macs using Rust and Apple Metal 3D shaders, mapping all 61 ANSI mechanical keys in real time rather than looping a generic two-frame sprite."
                    },
                    {
                        "q": "Are desktop pets safe to run on macOS?",
                        "a": "Look for native apps that process Input Monitoring strictly in local memory with zero cloud keystroke upload. BoopMate runs 100% locally and includes SHA-256 verified DMG releases."
                    },
                    {
                        "q": "Do Mac desktop pets drain MacBook battery?",
                        "a": "Browser-wrapped or Electron desktop pets often keep a full Chromium renderer awake. Native Apple Metal apps like BoopMate step down to 24 FPS idle pacing automatically to protect battery life."
                    },
                    {
                        "q": "Can I try a 3D Mac desktop pet before installing anything?",
                        "a": "Yes. You can test all 16 sculpted 3D companions live in WebGL2 on boopmate.com/#studio with your real keyboard before downloading the free macOS DMG."
                    }
                ]
            },
            "body": """Choosing the best **desktop pet for Mac** in 2026 comes down to three practical questions: does it stay responsive while you work, does it respect your battery and privacy, and does it feel alive beyond a looping GIF? Over the past year, macOS desktop pets have split into four distinct categories: native Apple Metal 3D companions, MacBook Notch mini-pets, classic 2D Shimeji walkers, and browser-based overlays.

Below is an honest breakdown of how each style performs on Apple Silicon Macs (M1, M2, M3, and M4), so you can pick the right companion for coding, writing, or studying.

## Side-by-Side Comparison of Mac Desktop Pet Styles

| Option / Category | Rendering Engine | Real 61-Key Typing Sync | Offline Privacy | MacBook Notch & Zoom Hide | Pricing Model |
| --- | --- | --- | --- | --- | --- |
| **BoopMate** (Native 3D) | Rust + GPUI + Apple Metal SDF | Yes — full 61-key ANSI + mouse | 100% local memory, zero keylogs | Native Notch dock + auto-hide | Free (7 pets) / Pro from $3.99 |
| **Notch-Only Mini Pets** | SwiftUI / 2D SpriteKit | Limited or none | Usually local | Lives inside Notch only | Free or $4–$10 one-time |
| **Classic 2D Shimeji** | Java / Electron ports | No (walks & climbs windows) | Varies by port | Manual pause required | Free / community packs |
| **Browser / Web Tab Pets** | HTML Canvas inside Chrome/Safari | Only inside the browser tab | Depends on site | Cannot float over VS Code or Slack | Free / ad-supported |
| **2D Bongo Cat Clones** | Electron or Live2D runtime | Basic left/right paw swap | Check network calls | Rarely detects Zoom meetings | Free or paid DLC |

## Why Native Apple Metal Matters on macOS

Many desktop pet apps look charming for five minutes until Activity Monitor reveals 400 MB of Electron RAM or constant GPU wakeups that drain a MacBook Air during a coffee-shop session.

**BoopMate** was engineered specifically to solve that tradeoff. Instead of embedding Chromium or heavy third-party skeletal runtimes, BoopMate compiles to a **16.7 MB native Apple Silicon binary** (`BoopMate-2.4.1-macOS-arm64.dmg`) powered directly by **Apple Metal** signed-distance-field (SDF) 3D rendering.

- **Adaptive frame pacing:** Runs smoothly at **60 FPS** while you type, click, or boop your companion, then steps down gracefully to **24 FPS idle pacing** when your hands leave the keyboard.
- **Sixteen sculpted 3D species:** Includes 7 free permanent companions (Cream Cat, Sakura Bunny, Cinnamon Puppy, Milk-Tea Calico, Chill Capybara, Honey Bear, Cozy Koala) and 9 Pro companions (Shiba Inu, Matcha Panda, Sakura Fox, Dream Bot, Red Panda, Snow Penguin, Cloud Lamb, Starlight Unicorn, Kawaii Axolotl).
- **Meeting-aware focus:** Automatically hides when you enter Zoom calls or fullscreen video playback, and docks neatly beneath the MacBook Notch whenever you want maximum screen space.

## What to Look for Before Installing Any Mac Desktop Pet

### 1. Real Input Synchronization vs Fake Loops
Classic desktop walkers wander across windows independently of what you are doing, which can quickly become distracting during deep work. A **typing desktop pet** mirrors your real cadence—tapping the exact key zone you press, triggering celebratory Flow Fever streaks when your WPM climbs, and sitting calmly when you pause to think. Learn more in our deep dive on [how a desktop pet that types with you works](/desktop-pet-that-types-with-you).

### 2. Verifiable Local Privacy
Any macOS desktop pet that animates across Cursor, Xcode, Notion, or Slack requires macOS **Input Monitoring** permission. Never grant that permission to closed cloud-synced apps with vague privacy policies. BoopMate handles every key event strictly in volatile local memory to drive 3D paws and aggregate daily tap counts—zero typed characters or passwords ever leave your Mac. See the full [BoopMate Privacy Policy](/privacy).

### 3. Rituals That Actually Help You Focus
The best desktop companions combine delight with gentle focus habits. BoopMate pairs its 3D figurine with an articulated **3D Wooden Fish** (tapping for `+1 Karma` or `Bug -1`), five local **ASMR mechanical switch sound packs** (Creamy Thock, Bubble Pop, Vintage Typewriter, Starlight Kalimba, and Zen Woodblock), a Study-With-Me Pomodoro timer, four offline ambient soundscapes, and shareable 1200×760 Daily Report Cards.

## Try Live in Your Browser Before Installing

You do not need to guess how a 3D desktop pet feels on your screen. Open the [live WebGL2 3D studio on boopmate.com](/#studio) right now—it runs a real GPU shader port of all 16 BoopMate characters, live physical keyboard sync, 360-degree drag-to-orbit, 3D Wooden Fish, and the AI One-Sentence Pet Creator with zero download required.

Ready to put a real native companion on your Mac? Follow our 2-minute [How to Get a Desktop Pet on Mac guide](/how-to-get-a-desktop-pet-on-mac), grab the free [macOS Apple Silicon DMG installer](/download), or compare Free vs Pro licenses on [BoopMate Pricing](/pricing).
"""
        },
        {
            "path": "/desktop-pet-that-types-with-you",
            "kind": "page",
            "title": "Desktop Pet That Types With You on Mac — 3D Bongo Cat",
            "description": "Meet BoopMate, a 3D desktop pet that types with you on macOS. Real-time 61-key sync, Apple Metal graphics, ASMR key sounds, and local-only privacy.",
            "status": "ready",
            "content": {
                "faq": [
                    {
                        "q": "How is BoopMate different from classic 2D Bongo Cat?",
                        "a": "Instead of alternating two flat left/right paw images, BoopMate renders a live 3D Apple Metal figurine with a full 61-key ANSI mechanical keyboard, mouse hand tracking, 360-degree orbit, accessories, and Flow Fever effects."
                    },
                    {
                        "q": "Does a desktop pet that types with you record my passwords?",
                        "a": "BoopMate never logs, saves, or uploads typed characters. macOS Input Monitoring events are converted strictly in volatile local RAM into 3D paw target coordinates and aggregate daily tap counters."
                    },
                    {
                        "q": "Does typing sync work in VS Code, Cursor, Notion, and Safari?",
                        "a": "Yes. Once you grant macOS Input Monitoring permission inside the native BoopMate app, your 3D pet reacts smoothly across every macOS application—and automatically hides during Zoom meetings."
                    },
                    {
                        "q": "Can I mute the ASMR mechanical keyboard sounds while keeping visual typing sync?",
                        "a": "Yes. Audio is completely independent from 3D paw animation. You can mute key sounds anytime or switch between Creamy Thock, Bubble Pop, Vintage Typewriter, Starlight Kalimba, and Zen Woodblock packs."
                    }
                ]
            },
            "body": """If you fell in love with the original **Bongo Cat** meme while coding, writing essays, or streaming, you already know the magic of a **desktop pet that types with you**. Every keystroke gets a tiny, joyful physical response in the corner of your screen—turning long solo work sessions into something rhythmic and oddly calming.

**BoopMate** takes that concept from a flat 2-frame 2D GIF into a real-time **Apple Metal 3D desktop pet for macOS**, complete with a 61-key ANSI mechanical keyboard, wireless mouse sync, tactile ASMR sound packs, and an optional 3D Wooden Fish focus ritual.

## How Real-Time 61-Key Sync Works in BoopMate

Most Bongo Cat clones map every single key on your keyboard to just two static frames: left paw down or right paw down. BoopMate builds a true miniature 3D desk scene inside its GPU shader:

1. **Exact ANSI key mapping:** Every key from `Esc` and `1–0` across `QWERTY`, `ASDF`, `ZXCV`, and `Space` maps to its physical 3D keycap coordinate on your companion's desk keyboard.
2. **Smooth inverse-style paw targeting:** Left-hand keys animate your pet's left paw directly toward that keycap while the corresponding 3D key physically depresses and glows. Right-hand keys animate the right paw—or smoothly shift to the wireless mouse whenever you move and click.
3. **Combo & Flow Fever momentum:** Hit a rapid typing streak (`12+` combo or `78+` WPM) and your companion enters **Flow Fever**—lighting up its eyes, accelerating its upbeat head bob, and rewarding your focus with Fish Coins you can spend in the blind-box 3D wardrobe.
4. **Eye tracking & head boops:** Move your cursor across your workspace and your pet's glossy eyes follow naturally. Click its head anytime for a gentle pat, happy bounce, purr, or 360-degree barrel roll trick.

## Five Local ASMR Mechanical Key Sound Packs

Even if you type on a quiet MacBook butterfly or scissor keyboard, BoopMate's low-latency local audio engine can pair every real keystroke with studio-crafted acoustic feedback:

- **Creamy Thock (Free):** Deep, cushioned linear mechanical switch thock tuned for long coding sessions.
- **Bubble Pop (Pro):** Light, playful water-drop pops ideal for journaling and chat.
- **Vintage Typewriter (Pro):** Classic mechanical keybar clicks without waking the whole room.
- **Starlight Kalimba (Pro):** C-major pentatonic thumb-piano notes that turn typing bursts into gentle melodies.
- **Zen Woodblock (Pro):** Crisp Wooden Fish percussive clicks synced directly to your keystrokes.

Prefer total silence in an office or library? Toggle audio off with one click—your 3D companion keeps typing silently at 60 FPS.

## Privacy Architecture: Why Local-Only Input Monitoring Matters

To let a **desktop pet type with you** inside Cursor, Xcode, Obsidian, Google Docs, or Terminal, macOS requires **Input Monitoring** permission. That permission is powerful, which is why BoopMate enforces a strict local-only architecture:

- **Volatile memory only:** Key press events are translated immediately into a 61-key visual coordinate bitmask and an aggregate daily count (for example, `4,820 taps today`).
- **Zero text buffers, zero network sync:** BoopMate does not reconstruct words, does not inspect clipboard contents, and never transmits keystroke telemetry to any server.
- **Native Rust + Apple Metal binary:** No hidden browser telemetry scripts or third-party ad SDKs.

## Pairing Typing Sync With the 3D Wooden Fish & Daily Reports

When a tricky bug stalls your momentum, tap the sculpted **3D Wooden Fish** right beside your pet's keyboard (available in Classic Sandwood, Rose Quartz, Imperial Jade, and 24K Cyber Gold) to swing the articulated 3D mallet and pop floating `+1 Karma` or `Bug -1` badges. At the end of the day, BoopMate compiles your total taps, peak WPM, Wooden Fish karma, and top active Mac apps into a crisp **1200×760 Daily Report PNG** you can save or share.

## Test Live Keyboard Sync Right Now

Want to feel the 61-key sync before installing? Jump into the [live WebGL2 3D studio on boopmate.com](/#studio), make sure **Live Keyboard On** is active, and type a sentence on your physical keyboard—watch Chill Capybara, Kawaii Axolotl, or Starlight Unicorn mirror every key live on your GPU.

When you are ready for system-wide macOS typing sync across all your apps, grab the free [BoopMate v2.4.1 macOS DMG](/download), read our [2-minute Mac setup guide](/how-to-get-a-desktop-pet-on-mac), or explore how BoopMate stacks up in our [Best Desktop Pets for Mac (2026) comparison](/best-desktop-pets-for-mac).
"""
        },
        {
            "path": "/how-to-get-a-desktop-pet-on-mac",
            "kind": "page",
            "title": "How to Get a Desktop Pet on Mac (Free Native Guide)",
            "description": "Learn how to get a desktop pet on Mac in under 2 minutes. Free browser preview, native Apple Silicon DMG install, Input Monitoring, and MacBook Notch setup.",
            "status": "ready",
            "content": {
                "faq": [
                    {
                        "q": "Is BoopMate free to install on macOS?",
                        "a": "Yes. The free macOS DMG includes 7 sculpted 3D companions permanently, 12 starter accessories, Classic Sandwood Wooden Fish, Creamy Thock audio, and a 7-day no-card Pro trial."
                    },
                    {
                        "q": "Which Macs support BoopMate v2.4.1?",
                        "a": "BoopMate v2.4.1 is compiled natively for Apple Silicon Macs (M1, M2, M3, and M4) running macOS 12.0 Monterey or newer."
                    },
                    {
                        "q": "How do I put a desktop pet on my MacBook Notch?",
                        "a": "Open BoopMate's quick overlay menu or Studio settings and select Notch Dock mode. Your 3D companion snaps neatly beneath the MacBook camera housing without covering app toolbars."
                    },
                    {
                        "q": "What if my pet does not react when I type in other apps?",
                        "a": "Open System Settings -> Privacy & Security -> Input Monitoring, make sure BoopMate is toggled on, and restart BoopMate once so macOS applies the permission."
                    }
                ]
            },
            "body": """Wondering **how to get a desktop pet on Mac** without bogging down your MacBook or messing with shady unsigned extensions? You can put a live, real-time 3D Apple Metal companion on your macOS desktop in under two minutes—for free, with zero account required.

Below is the complete step-by-step walkthrough, from testing companions directly in your browser to installing the native Apple Silicon app and docking it neatly under your MacBook Notch.

## Step 1: Try All 16 3D Desktop Pets Live in Your Browser (Optional, 10 Seconds)

Before downloading anything, you can audition every companion directly in Safari or Chrome on [boopmate.com/#studio](/#studio):

- Switch freely across all 16 sculpted 3D species—including **Chill Capybara**, **Sakura Bunny**, **Kawaii Axolotl**, **Starlight Unicorn**, and **Cozy Koala**.
- Type on your physical keyboard to watch live 61-key paw sync in real time.
- Drag the 3D stage to spin 360 degrees, click the pet's head to boop, tap the 3D Wooden Fish, or test the **AI One-Sentence Pet Creator**.

## Step 2: Download the Free Native macOS Installer

1. Visit the official [BoopMate macOS Download page](/download).
2. Click **Download DMG Installer** to get `BoopMate-2.4.1-macOS-arm64.dmg` (`16.7 MB`, built natively for Apple Silicon M1/M2/M3/M4 on macOS 12.0+).
3. *(Optional integrity check)* Run `shasum -a 256 ~/Downloads/BoopMate-2.4.1-macOS-arm64.dmg` in Terminal and confirm it matches the published SHA-256 checksum on `/download`.
4. Double-click the downloaded `.dmg` file and drag **BoopMate.app** into your **Applications** folder.

## Step 3: First Launch & macOS Gatekeeper Approval

Because BoopMate is distributed directly as a standalone indie macOS release, macOS Gatekeeper may ask you to confirm launching it the first time:

1. Open **BoopMate** from your **Applications** folder (not directly from inside the mounted DMG).
2. If macOS displays a verification prompt, click **Done**.
3. Open **System Settings → Privacy & Security**, scroll to the Security section, and click **Open Anyway** next to BoopMate.
4. Confirm with Touch ID or your Mac password—macOS remembers your choice permanently.

## Step 4: Enable Live Typing Sync (Local Input Monitoring)

On first launch, BoopMate opens a clean guided setup card so your companion can react to keystrokes across Cursor, VS Code, Notion, Slack, and Safari:

1. Click **Open Input Monitoring Settings** inside BoopMate (or navigate manually to **System Settings → Privacy & Security → Input Monitoring**).
2. Toggle the switch beside **BoopMate** to **On**.
3. If macOS prompts to quit and reopen BoopMate, click **Quit & Reopen**.

Once enabled, every key press animates your pet's matching 3D keycap locally in RAM—zero typed text is ever logged or uploaded. Read more about [how real-time typing sync works](/desktop-pet-that-types-with-you).

## Step 5: Customize Position, Notch Docking & Meeting Privacy

Now make your desktop pet fit your exact Mac workflow:

- **Corner Anchor or MacBook Notch Dock:** Place your companion in the bottom-right corner beside your editor, or toggle **Notch Dock** so it perches cleanly beneath the MacBook camera housing.
- **Zoom & Fullscreen Auto-Hide:** Keep **Meeting Auto-Hide** enabled so your companion disappears automatically during Zoom calls, screen shares, and fullscreen movies.
- **Pick Your Starter Companion & Sound:** Start with any of the 7 free permanent pets (Cream Cat, Sakura Bunny, Cinnamon Puppy, Milk-Tea Calico, Chill Capybara, Honey Bear, Cozy Koala), pair Creamy Thock ASMR audio, and unlock accessories by earning Fish Coins as you type.
- **Try Pro Free for 7 Days:** Open BoopMate Studio → **Pro Membership** to start an in-app 7-day Pro trial (no credit card required), or view permanent Monthly, Yearly, and Lifetime options on [BoopMate Pricing](/pricing).

Still deciding between native 3D companions, Shimeji, and browser overlays? Check our side-by-side [Best Desktop Pets for Mac (2026) guide](/best-desktop-pets-for-mac).
"""
        },
        {
            "path": "/boopmate-vs-bongo-cat",
            "kind": "page",
            "title": "BoopMate vs Bongo Cat vs Shimeji for Mac (2026)",
            "description": "Compare BoopMate, Bongo Cat (Steam & GitHub), Shimejiko, OpenPets, and Paw-Paw for Mac on 3D graphics, typing sync, privacy, Notch support, and pricing.",
            "status": "ready",
            "content": {
                "faq": [
                    {
                        "q": "Is BoopMate better than Bongo Cat on Mac?",
                        "a": "If you want a 100% free open-source 2D cat that runs on Intel and Apple Silicon Macs, GitHub Bongo Cat is a great starter. If you want native Apple Metal 3D characters, 61-key ANSI sync, MacBook Notch docking, Zoom auto-hide, ASMR packs, and a 3D Wooden Fish, BoopMate is built specifically for modern Apple Silicon Macs."
                    },
                    {
                        "q": "How does BoopMate compare to Shimeji or Shimejiko on macOS?",
                        "a": "Shimeji and Shimejiko excel at anime sprites that climb and walk across your screen. BoopMate focuses on a calm, distraction-free typing desk companion that stays anchored in your corner or MacBook Notch and reacts directly to your keyboard rhythm."
                    },
                    {
                        "q": "Does BoopMate require Steam to run like Steam Bongo Cat?",
                        "a": "No. BoopMate is a standalone 16.7 MB native macOS DMG download with no Steam launcher, no Electron wrapper, and no background store client."
                    },
                    {
                        "q": "Can I use BoopMate free like OpenPets or Paw-Paw?",
                        "a": "Yes. BoopMate Free includes 7 permanent sculpted 3D companions, 12 starter accessories, Creamy Thock audio, and Classic Sandwood Wooden Fish forever, plus a 7-day no-card Pro trial."
                    }
                ]
            },
            "body": """Searching for a **Bongo Cat alternative for Mac** or trying to decide between **BoopMate, Bongo Cat, Shimejiko, OpenPets, and Paw-Paw**? Each app solves a slightly different Mac desktop pet itch. Rather than hyping a single pick for everyone, here is an objective feature-by-feature breakdown so you can choose the companion that fits your Mac hardware and daily workflow.

## Head-to-Head Comparison: BoopMate vs Bongo Cat vs Shimejiko vs OpenPets

| Feature | BoopMate (v2.4.1) | Bongo Cat (GitHub / Steam) | Shimejiko (macOS Shimeji) | OpenPets / Paw-Paw |
| --- | --- | --- | --- | --- |
| **Visual Style** | Real-time **Apple Metal 3D** SDF figurines (16 species) | Classic **2D** illustrated cat sprite | **2D** animated walking/climbing sprites | 2D / stylized cartoon sprites |
| **Keyboard Reaction** | **Full 61-key ANSI** mechanical keycap + mouse sync | Left/right paw tap toggle | Trackpad & click interactions | Basic typing tap / ambient reactions |
| **Standalone App?** | Yes (`16.7 MB` native Rust + Metal DMG) | GitHub standalone or Steam client required | Standalone Mac app | Standalone / web-inspired apps |
| **Apple Silicon & Intel** | **Apple Silicon only** (M1/M2/M3/M4, macOS 12+) | Apple Silicon + Intel (varies by fork) | Apple Silicon + Intel | Varies by app |
| **MacBook Notch Dock** | Native Notch docking + corner anchor | Window overlay | Walks on top of Notch & windows | Corner or Notch mode |
| **Zoom & Fullscreen Hide** | **Automatic** meeting & fullscreen auto-hide | Manual hide/quit | Manual pause | Manual or partial |
| **Built-in Focus Tools** | 3D Wooden Fish, 5 ASMR packs, Pomodoro, Tarot, PNG reports | Tap counter / Steam hats | Desktop playground | Companion care / cosmetic unlocks |
| **Browser Live Try-Out** | Yes — full WebGL2 3D port on `boopmate.com` | No native WebGL2 3D preview | Screenshots / video | Limited preview |
| **Pricing** | Free (7 pets) · Pro `$3.99` / `$24.99 yr` / `$49.99` lifetime | Free (open-source or Steam + item drops) | Free + `$5.99` one-time Pro | Free + optional upgrades |

## When BoopMate Is the Best Choice

Choose **BoopMate** if you use an **Apple Silicon Mac (M1–M4)** and want a desktop companion built for deep coding, writing, or study sessions rather than chaotic screen-wandering sprites:

- **True 3D depth instead of flat 2D loops:** All 16 companions (from Chill Capybara with a Lucky Tangerine to Kawaii Axolotl and Starlight Unicorn) are rendered live in Apple Metal with 360-degree drag-to-orbit, dynamic shadows, and adaptive 60/24 FPS pacing.
- **Exact 61-key typing feedback:** Watch paws strike the exact region of the miniature mechanical keyboard matching your physical typing, paired with optional Creamy Thock, Bubble Pop, Vintage Typewriter, Starlight Kalimba, or Zen Woodblock ASMR packs.
- **Professional call safety:** You never have to panic-quit your desktop pet before sharing your screen on Zoom or presenting slides—BoopMate hides automatically during meetings and fullscreen video.
- **No Steam or Electron overhead:** Direct `16.7 MB` DMG download with verified SHA-256 checksum and zero subscription lock-in (one-time Lifetime Pass available).

## When Bongo Cat, Shimejiko, or OpenPets Might Fit Better

- **Pick Open-Source GitHub Bongo Cat** if you are on an **older Intel Mac (x86_64)** or strictly require an open-source client binary you can compile yourself.
- **Pick Shimejiko** if you specifically love anime mascots climbing window borders, falling with gravity, and multiplying across your desktop.
- **Pick Steam Bongo Cat** if you enjoy Steam inventory drops and already keep Steam running in the background while gaming.

## Try BoopMate Live Before Deciding

You can test BoopMate's real-time 3D engine against your own keyboard right now in the [browser WebGL2 studio](/#studio), inspect our full privacy and signing details on [Is BoopMate Safe on Mac?](/is-boopmate-safe), or download the free [macOS Apple Silicon installer](/download).
"""
        },
        {
            "path": "/is-boopmate-safe",
            "kind": "page",
            "title": "Is BoopMate Safe on Mac? Privacy, Signing & Permissions",
            "description": "Is BoopMate safe to install on macOS? Clear facts on Input Monitoring privacy, password safety, Gatekeeper, SHA-256 verification, and open-repo scope.",
            "status": "ready",
            "content": {
                "faq": [
                    {
                        "q": "Does BoopMate log or upload my keystrokes or passwords?",
                        "a": "No. Keyboard events from macOS Input Monitoring are processed solely in volatile local memory to compute which 3D keycap to press and increment aggregate daily tap counts. Zero characters, words, or clipboard data are stored or transmitted."
                    },
                    {
                        "q": "What happens when I type into a password field on macOS?",
                        "a": "macOS automatically enables Secure Event Input in password fields (such as Keychain, Terminal sudo, 1Password, and browser password inputs), preventing third-party Input Monitoring apps from receiving those keystrokes at the OS level."
                    },
                    {
                        "q": "Is the entire BoopMate macOS app open source on GitHub?",
                        "a": "To be completely transparent: github.com/Lynsea/boopmate publicly hosts the boopmate.com website, the WebGL2 3D browser studio, and official signed macOS DMG release artifacts with SHA-256 checksums. The native Rust macOS client source code itself is proprietary."
                    },
                    {
                        "q": "How do I revoke BoopMate permissions and uninstall cleanly?",
                        "a": "Quit BoopMate from the menu bar, toggle off and remove BoopMate under System Settings -> Privacy & Security -> Input Monitoring, delete /Applications/BoopMate.app, and optionally remove ~/Library/Application Support/BoopMate."
                    }
                ]
            },
            "body": """Any time a macOS desktop pet asks for **Input Monitoring** permission—or triggers a **macOS Gatekeeper** dialog on first launch—you should verify exactly how it handles your keyboard, your privacy, and your Mac's security. This page gives straight, verifiable answers so you can evaluate **whether BoopMate is safe to install on macOS**.

## 1. Clear Privacy Boundaries: Native Mac App vs Website vs Optional AI

We keep three completely separate privacy boundaries so there is zero confusion:

| Surface | What Runs / Is Collected | Network Activity |
| --- | --- | --- |
| **BoopMate Native macOS App (Default)** | 3D Metal rendering, 61-key paw sync in volatile RAM, local Fish Coins & daily tap totals | **Zero keystroke or text upload** — works 100% offline |
| **Optional BYOK AI Pet Creator** | Only runs if you enter your own OpenAI, DeepSeek, OpenRouter, or local Ollama key | Sends **only** the short pet-style prompt you submit to your chosen provider (local parser sends zero network requests) |
| **boopmate.com Website & Checkout** | Privacy-minded aggregate page analytics, basic browser script error diagnostics, and Stripe order metadata (`order ID`, `product`, `checkout email`) for license key delivery | Standard HTTPS website + Stripe payment processing; card details never touch our servers |

Full legal details are always available in our [Privacy Policy](/privacy) and [Refund Policy](/refund).

## 2. How macOS Input Monitoring & Password Protection Work

macOS requires **Input Monitoring** for any app to animate alongside keystrokes inside Cursor, VS Code, Notion, Slack, or Safari.

- **No text reconstruction:** BoopMate maps key-down events solely to an in-memory 61-key ANSI coordinate bitmask (for 3D paw positioning) and an aggregate daily counter. It never records sentences, window titles of private documents, or clipboard contents.
- **OS-enforced Secure Input for passwords:** Whenever you focus a password field in Safari, Chrome, 1Password, Keychain, or Terminal `sudo`, macOS activates **Secure Event Input**, which blocks third-party Input Monitoring taps automatically at the operating system level.
- **Completely optional:** If you prefer never to grant Input Monitoring, BoopMate still launches and runs as a 3D interactive desktop companion—you can orbit, head-boop, tap the 3D Wooden Fish, use Pomodoro timers, and play ambient soundscapes without enabling global keyboard access.

## 3. Installer Integrity, Gatekeeper & Open-Repo Transparency

Before running any indie macOS DMG downloaded outside the Mac App Store, follow standard Mac hygiene:

1. **Download only from official URLs:** Use [boopmate.com/download](/download) or the official GitHub Release at `github.com/Lynsea/boopmate/releases/tag/v2.4.1`.
2. **Verify the exact SHA-256 hash:** Run `shasum -a 256 ~/Downloads/BoopMate-2.4.1-macOS-arm64.dmg` in Terminal and confirm it equals `f5156d7e6d767d7e46cf2d309ebdc0ad891ac989347cc3388d72f7855d7cd489` (`17,527,977` bytes).
3. **Never disable Gatekeeper or SIP:** If macOS asks for confirmation on an independent release, drag `BoopMate.app` to `/Applications`, then approve just that app via **System Settings → Privacy & Security → Open Anyway**. Never run `spctl --master-disable` for any desktop app.
4. **Honest GitHub repository scope:** Our public repository at `github.com/Lynsea/boopmate` contains the official website source, the WebGL2 3D browser studio shaders, and official DMG release downloads—it does **not** claim that the native Rust macOS client binary is open-source or third-party security audited.

## 4. Compatibility, Multi-Monitor & Clean Uninstall

- **Supported Macs:** Apple Silicon Macs (`M1`, `M2`, `M3`, `M4` series, `arm64`) running **macOS 12.0 Monterey through macOS 15 Sequoia**. Older **Intel (x86_64) Macs are not supported** by the v2.4.1 DMG, though Intel users can freely use the [live WebGL2 browser studio](/#studio).
- **Multi-monitor & Menu Bar Controls:** Drag your companion freely across displays, dock beneath the MacBook Notch, toggle click-through or Launch at Login from the menu bar, and rely on automatic hiding during Zoom calls and fullscreen video.
- **Clean 30-Second Uninstall:** Quit BoopMate, move `/Applications/BoopMate.app` to Trash, remove BoopMate from **Input Monitoring**, and optionally delete `~/Library/Application Support/BoopMate`.

Want to compare BoopMate with open-source Bongo Cat and Shimejiko? Read [BoopMate vs Bongo Cat vs Shimeji](/boopmate-vs-bongo-cat), or follow the [2-minute Mac installation guide](/how-to-get-a-desktop-pet-on-mac).
"""
        },
        {
            "path": "/account",
            "kind": "page",
            "title": "BoopMate Account — Orders & Pro License Key Recovery",
            "description": "View your verified BoopMate Pro orders, copy BOOP-PRO activation keys for macOS, or recover a guest purchase by email.",
            "status": "ready",
            "noindex": True,
            "content": {
                "markup": build_account_markup()
            },
            "body": ""
        },
        {
            "path": "/privacy",
            "kind": "legal",
            "title": "BoopMate Privacy Policy — Local Mac App & Website",
            "description": "How BoopMate protects your privacy inside the native macOS desktop pet app and across boopmate.com website visits and Stripe purchases.",
            "status": "ready",
            "content": {},
            "body": """## 1. BoopMate macOS App Privacy (100% Local)

BoopMate for macOS is engineered from the ground up to run locally on your Mac:

- **Zero keylogging or text upload:** Keyboard and mouse events observed via macOS Input Monitoring are used strictly in volatile local memory to drive 3D paw animations, WPM counters, and local ASMR sounds. Your typed characters and passwords are never logged, stored, or sent over any network.
- **Local storage:** Companion preferences, Fish Coins, unlocked 3D gear, and daily statistics remain in your local macOS user directory.
- **Optional BYOK AI Creator:** If you configure an optional external LLM API key (such as OpenAI, DeepSeek, or OpenRouter) inside AI Pet Creator, only the pet description prompt you explicitly submit is sent to your chosen provider. Local offline mode sends zero network requests.

## 2. Website Data & Cookies on boopmate.com

When you browse boopmate.com, purchase a BoopMate Pro license, or use your account portal:

- **Essential session & sign-in cookies:** First-party cookies maintain login state, guest checkout recovery, and anti-abuse protection.
- **Analytics & attribution:** We collect privacy-minded aggregated traffic statistics and first-party referral attribution to understand how visitors discover BoopMate and verify product downloads.
- **Client error diagnostics:** To keep the WebGL2 3D studio reliable, this site may report minimal browser script error summaries (error message, file path, line number, and broad browser family) without attaching cookies, typed inputs, or IP addresses.
- **Payments via Stripe:** Payment card details are processed directly by Stripe and never touch our servers. We store only order metadata (order ID, product key, status, amount, and checkout email provided by Stripe) so you can view and recover your BoopMate Pro license keys.

## 3. Data Retention & Deletion

You may request deletion of your website account and associated order history, or contact us with any privacy inquiry, by emailing [contact@boopmate.com](mailto:contact@boopmate.com).
"""
        },
        {
            "path": "/terms",
            "kind": "legal",
            "title": "BoopMate Terms of Service & Software License",
            "description": "Terms governing use of boopmate.com, the BoopMate macOS desktop application, and BoopMate Pro license keys.",
            "status": "ready",
            "content": {},
            "body": """## 1. Acceptance of Terms

By downloading BoopMate for macOS or using boopmate.com, you agree to these Terms of Service. If you do not agree, do not install the application or purchase a license.

## 2. Software License Grant

- **Free Edition:** BoopMate Studio grants you a personal, non-exclusive, revocable license to install and use the free features of BoopMate on Apple Silicon Macs you own or control.
- **BoopMate Pro License Keys:** Purchasing Monthly Pass, Yearly Pro, or Lifetime Pro grants you a personal license to activate Pro features in BoopMate using your issued `BOOP-MON`, `BOOP-PRO`, or `BOOP-LIFE` key. You may not resell, publicly redistribute, or reverse-engineer license keys.

## 3. Pricing, Billing & Taxes

Prices shown on [boopmate.com/pricing](/pricing) are listed in USD. All checkout transactions are handled by Stripe. Applicable sales tax or VAT, if any, is calculated and displayed before payment confirmation.

## 4. Refunds

Refund eligibility and procedures are described in full in our [Refund Policy](/refund).

## 5. Third-Party Notices & Disclaimer

BoopMate includes open-source components documented in `THIRD_PARTY_NOTICES.txt` distributed inside the macOS application bundle and DMG. The software is provided "as is" without warranties beyond those required by applicable consumer law.

## 6. Contact

Questions regarding these terms may be sent to [contact@boopmate.com](mailto:contact@boopmate.com).
"""
        },
        {
            "path": "/refund",
            "kind": "legal",
            "title": "BoopMate Refund Policy — Pro Licenses & Billing",
            "description": "Clear and fair refund terms for BoopMate Pro Monthly Pass, Yearly Pro, and Lifetime macOS licenses purchased through Stripe.",
            "status": "ready",
            "content": {},
            "body": """## 1. Try Free Before You Buy

BoopMate offers a live WebGL2 3D interactive studio directly on [boopmate.com](/#studio), 7 free permanent companions inside the macOS app, and an in-app **7-day free Pro trial** with no credit card required so you can verify full compatibility on your Mac before purchasing.

## 2. 14-Day Refund Window for Technical or Compatibility Issues

If BoopMate Pro fails to run properly on a supported Apple Silicon Mac (macOS 12.0+) or you experience a technical issue we cannot resolve, contact us within **14 days of purchase** for a full refund.

## 3. Duplicate Charges & Billing Errors

If you were charged twice in error or did not receive your `BOOP-PRO` activation key after a completed Stripe checkout, email us right away with your order ID (starting with `o`) and checkout email. We will either deliver your license key immediately or refund any duplicate charge in full.

## 4. How to Request a Refund

Send your request to [contact@boopmate.com](mailto:contact@boopmate.com) with:

1. Your checkout email address
2. Your BoopMate order ID (visible on [Account & License Keys](/account))
3. A brief note describing the issue

Do not include full card numbers or CVC codes. Approved refunds are returned to your original payment method via Stripe; processing typically takes 5 to 10 business days depending on your bank. Statutory consumer rights in your jurisdiction remain unaffected.
"""
        },
        {
            "path": "/contact",
            "kind": "page",
            "title": "Contact BoopMate — Support, Orders & Bug Reports",
            "description": "Get in touch with BoopMate Studio for macOS installation help, BOOP-PRO license recovery, billing questions, or bug reports.",
            "status": "ready",
            "content": {},
            "body": """## Customer Support & Licensing

Need help activating a `BOOP-PRO` license key, recovering a guest purchase, or troubleshooting macOS Input Monitoring permissions?

- **Email:** [contact@boopmate.com](mailto:contact@boopmate.com)
- **License Self-Service:** [Account & License Key Recovery](/account)
- **Latest macOS Installer:** [Download BoopMate v2.4.1](/download)
- **GitHub Releases & Issues:** [github.com/Lynsea/boopmate](https://github.com/Lynsea/boopmate)

## What to Include for Faster Help

- Your macOS version (for example, macOS 15 on Apple M3) and BoopMate version (`v2.4.1`)
- For billing or activation inquiries: your checkout email and order reference ID from `/account` (never send card numbers)

We typically reply within 1 to 2 business days.
"""
        },
    ]

    pages_dir = ROOT / "pages"
    pages_dir.mkdir(exist_ok=True)
    for pg in pages:
        slug = "home" if pg["path"] == "/" else pg["path"].lstrip("/")
        (pages_dir / f"{slug}.json").write_text(
            json.dumps(pg, indent=2, ensure_ascii=False), encoding="utf-8"
        )
    return pages


def sync_all():
    build_script()
    pages = build_pages_data()

    # 1. Update site settings (products, plans, accounts, pwa, llms_txt_extra)
    llms_extra = (
        "## Key Facts & Official Links (Updated December 2026)\n"
        "- Product: BoopMate (https://boopmate.com) — native Apple Metal 3D desktop pet companion for macOS.\n"
        f"- Latest Release: v{VERSION} (Apple Silicon arm64, macOS 12.0+), 16.7 MB signed DMG.\n"
        f"- Direct Installer Download: {DMG_URL}\n"
        f"- Official GitHub Repository & Releases: {REPO_URL}\n"
        "- Live Browser Experience: Full WebGL2 GPU raymarching port of all 16 sculpted 3D companions, live 61-key keyboard sync, 360-degree turntable, 3D Wooden Fish, ASMR key packs, and AI One-Sentence Pet Creator right on https://boopmate.com/#studio.\n"
        "- 16 Sculpted 3D Companions:\n"
        "  - 7 Free Starter Pets: Cream Cat, Sakura Bunny, Cinnamon Puppy, Milk-Tea Calico, Chill Capybara, Honey Bear, Cozy Koala.\n"
        "  - 9 Pro Pets: Shiba Inu, Matcha Panda, Sakura Fox, Dream Bot, Red Panda, Snow Penguin, Cloud Lamb, Starlight Unicorn, Kawaii Axolotl.\n"
        "- Pricing (USD, Stripe Checkout on https://boopmate.com/pricing):\n"
        "  - Free Edition: $0 forever (7 pets, 12 starter accessories, Classic Sandwood Wooden Fish, Creamy Thock sound, 7-day free Pro trial in-app).\n"
        "  - Monthly Pass: $3.99 (30-day Pro license key BOOP-MON-XXXX-XXXX).\n"
        "  - Yearly Pro: $24.99 / year (save 48%, BOOP-PRO-XXXX-XXXX).\n"
        "  - Lifetime Pro: $49.99 one-time payment forever (BOOP-LIFE-XXXX-XXXX).\n"
        "- Privacy: Native Rust + GPUI + Apple Metal app runs 100% locally with zero keystrokes uploaded; auto-hides in Zoom meetings and fullscreen video.\n"
        "- Support Contact: contact@boopmate.com (https://boopmate.com/contact).\n"
        "- Guides & Comparisons:\n"
        "  - Best Desktop Pets for Mac (2026): https://boopmate.com/best-desktop-pets-for-mac\n"
        "  - BoopMate vs Bongo Cat vs Shimeji: https://boopmate.com/boopmate-vs-bongo-cat\n"
        "  - Desktop Pet That Types With You on Mac: https://boopmate.com/desktop-pet-that-types-with-you\n"
        "  - How to Get a Desktop Pet on Mac: https://boopmate.com/how-to-get-a-desktop-pet-on-mac\n"
        "  - Is BoopMate Safe on Mac (Privacy, Signing & Permissions): https://boopmate.com/is-boopmate-safe\n"
    )

    site_settings = {
        "accounts": True,
        "payments": ["stripe"],
        "statement_suffix": "BOOPMATE",
        "stripe_locale": "auto",
        "products": [
            {
                "key": "pro-monthly-pass",
                "name": "BoopMate Pro (1-Month License)",
                "price": 399,
                "currency": "usd",
                "credits": 10,
                "guest": True,
                "expire_days": 30,
            },
            {
                "key": "pro-yearly-pass",
                "name": "BoopMate Pro (1-Year License)",
                "price": 2499,
                "original_price": 4788,
                "currency": "usd",
                "credits": 50,
                "guest": True,
                "expire_days": 365,
            },
            {
                "key": "pro-lifetime",
                "name": "BoopMate Pro Lifetime License",
                "price": 4999,
                "original_price": 7900,
                "currency": "usd",
                "credits": 100,
                "guest": True,
                "expire_days": 0,
            },
        ],
        "plans": [
            {
                "key": "pro-monthly",
                "name": "BoopMate Pro Monthly",
                "interval": "month",
                "price": 399,
                "currency": "usd",
                "credits": 10,
                "level": 1,
                "features": ["all_16_pets", "ai_creator", "asmr_packs", "report_studio"],
            },
            {
                "key": "pro-yearly",
                "name": "BoopMate Pro Yearly",
                "interval": "year",
                "price": 2499,
                "original_price": 4788,
                "currency": "usd",
                "credits": 120,
                "credits_every": "month",
                "level": 2,
                "features": ["all_16_pets", "ai_creator", "asmr_packs", "report_studio"],
            },
        ],
        "inline_css": "auto",
        "comments": "off",
        "llms_txt_dates": True,
        "llms_txt_extra": llms_extra,
        "not_found_description": "Page not found on BoopMate. Explore the live 3D desktop pet studio or download BoopMate for macOS.",
        "pwa": {
            "name": "BoopMate",
            "short_name": "BoopMate",
            "description": "Real-time Apple Metal 3D desktop pets for macOS with 16 sculpted companions, 61-key sync, 3D Wooden Fish, and AI Pet Creator.",
            "start_url": "/",
            "display": "standalone",
            "theme_color": "#D91664",
            "background_color": "#FAFAFC",
        },
        "data": {
            "version": VERSION,
            "dmg_url": DMG_URL,
            "dmg_sha256": DMG_SHA256,
            "repo_url": REPO_URL,
            "contact_email": "contact@boopmate.com",
        },
    }

    res_site = mcp_call("update_site", {"site": SITE, "settings": site_settings})
    print("update_site OK:", res_site.get("domain") if isinstance(res_site, dict) else "ok")

    # 2. Push theme files
    for fname in ["layout.html", "page.html", "404.html", "style.css", "script.js"]:
        fpath = ROOT / "theme" / fname
        content = fpath.read_text(encoding="utf-8")
        r = mcp_call("theme_put", {"site": SITE, "path": fname, "content": content})
        print(f"theme_put {fname} OK ({len(content):,} chars)")

    # 3. Upsert all 8 pages
    for pg in pages:
        args = {
            "site": SITE,
            "path": pg["path"],
            "kind": pg["kind"],
            "title": pg["title"],
            "description": pg["description"],
            "status": pg["status"],
            "content": pg["content"],
            "body": pg["body"],
        }
        if pg.get("noindex"):
            args["noindex"] = True
        mcp_call("page_upsert", args)
        print(f"page_upsert {pg['path']} OK")


if __name__ == "__main__":
    sync_all()
