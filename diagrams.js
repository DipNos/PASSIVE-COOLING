(function (global) {
  "use strict";

  // Shared SVG geometry constants (Scale: 9 px/cm for elevations, 7.2 px/cm for top-down roof)
  // Plywood base: 45 x 35 cm | House footprint: 30 x 20 cm | Wall height: 18 cm
  var FRONT_X = 115; // 30 cm = 270 px -> 115..385
  var FRONT_W = 270;
  var SIDE_X = 160;  // 20 cm = 180 px -> 160..340
  var SIDE_W = 180;
  var WALL_TOP = 78; // 18 cm = 162 px -> 78..240
  var WALL_H = 162;
  var WALL_BOT = 240;

  // Front & Back aligned window X-positions (ensures exact parallel alignment on House B)
  var WIN_LEFT_X = 139;
  var WIN_RIGHT_X = 305;
  var WIN_W = 56;
  var WIN_Y = 128;
  var WIN_H = 46;

  function defsBlock(uid) {
    return (
      "<defs>" +
      '<linearGradient id="sky-' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#111419"/><stop offset="100%" stop-color="#171B22"/>' +
      "</linearGradient>" +
      '<pattern id="grid-' + uid + '" width="20" height="20" patternUnits="userSpaceOnUse">' +
      '<path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="0.7"/>' +
      "</pattern>" +
      '<pattern id="brick-' + uid + '" width="24" height="12" patternUnits="userSpaceOnUse">' +
      '<rect width="24" height="12" fill="#7B2D22"/>' +
      '<rect x="0.8" y="0.8" width="10.6" height="4.8" fill="#A13E2F"/>' +
      '<rect x="12.8" y="0.8" width="10.4" height="4.8" fill="#923528"/>' +
      '<rect x="-5.2" y="6.8" width="10.6" height="4.4" fill="#923528"/>' +
      '<rect x="6.8" y="6.8" width="10.6" height="4.4" fill="#AA4535"/>' +
      '<rect x="18.8" y="6.8" width="10.6" height="4.4" fill="#923528"/>' +
      "</pattern>" +
      '<pattern id="greenRoof-' + uid + '" width="12" height="12" patternUnits="userSpaceOnUse">' +
      '<rect width="12" height="12" fill="#1F5E38"/>' +
      '<circle cx="4" cy="4" r="2.2" fill="#2FA36B"/>' +
      '<circle cx="9" cy="8" r="2.4" fill="#22C55E" opacity="0.75"/>' +
      "</pattern>" +
      "</defs>" +
      '<rect width="500" height="288" rx="8" fill="url(#sky-' + uid + ')"/>' +
      '<rect width="500" height="288" rx="8" fill="url(#grid-' + uid + ')"/>'
    );
  }

  function plywoodBaseElevation(widthCm, xStart, widthPx) {
    return (
      '<rect x="' + xStart + '" y="' + WALL_BOT + '" width="' + widthPx + '" height="11" rx="2" fill="#8C6B48" stroke="#C09A6B" stroke-width="1"/>' +
      '<text x="250" y="268" text-anchor="middle" font-size="9.5" fill="#9CA3AF" font-family="monospace">PLYWOOD BASE: ' + widthCm + ' cm (45 x 35 cm total) // WALL H: 18 cm</text>'
    );
  }

  function dimLineH(x1, x2, y, label) {
    return (
      '<g stroke="#6B7280" stroke-width="1" fill="#D1D5DB" font-size="9.5" font-family="monospace">' +
      '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '"/>' +
      '<line x1="' + x1 + '" y1="' + (y - 4) + '" x2="' + x1 + '" y2="' + (y + 4) + '"/>' +
      '<line x1="' + x2 + '" y1="' + (y - 4) + '" x2="' + x2 + '" y2="' + (y + 4) + '"/>' +
      '<rect x="' + ((x1 + x2) / 2 - 24) + '" y="' + (y - 7) + '" width="48" height="13" fill="#14181E"/>' +
      '<text x="' + ((x1 + x2) / 2) + '" y="' + (y + 3) + '" text-anchor="middle" stroke="none">' + label + "</text>" +
      "</g>"
    );
  }

  function dimLineV(x, y1, y2, label) {
    var mid = (y1 + y2) / 2;
    return (
      '<g stroke="#6B7280" stroke-width="1" fill="#D1D5DB" font-size="9.5" font-family="monospace">' +
      '<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 + '"/>' +
      '<line x1="' + (x - 4) + '" y1="' + y1 + '" x2="' + (x + 4) + '" y2="' + y1 + '"/>' +
      '<line x1="' + (x - 4) + '" y1="' + y2 + '" x2="' + (x + 4) + '" y2="' + y2 + '"/>' +
      '<text x="' + (x - 6) + '" y="' + (mid + 3) + '" text-anchor="end" stroke="none">' + label + "</text>" +
      "</g>"
    );
  }

  // House A: Black-framed window with horizontal grills
  function windowHouseA(x, y, w, h) {
    var bars = "";
    for (var row = 1; row <= 3; row++) {
      var gy = y + (h * row) / 4;
      bars += '<line x1="' + (x + 2) + '" y1="' + gy + '" x2="' + (x + w - 2) + '" y2="' + gy + '" stroke="#111827" stroke-width="2"/>';
    }
    return (
      '<g>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#1E293B" stroke="#0B0F14" stroke-width="3.5"/>' +
      '<line x1="' + (x + w / 2) + '" y1="' + y + '" x2="' + (x + w / 2) + '" y2="' + (y + h) + '" stroke="#0B0F14" stroke-width="2.5"/>' +
      bars +
      "</g>"
    );
  }

  // House B: Window with horizontal shading louvers
  function windowHouseB(x, y, w, h) {
    var louvers = "";
    for (var l = 1; l <= 4; l++) {
      var ly = y + (h * l) / 5;
      louvers +=
        '<line x1="' + (x - 2) + '" y1="' + ly + '" x2="' + (x + w + 2) + '" y2="' + ly + '" stroke="#64748B" stroke-width="2.4"/>' +
        '<line x1="' + (x - 2) + '" y1="' + (ly - 1) + '" x2="' + (x + w + 2) + '" y2="' + (ly - 1) + '" stroke="#E2E8F0" stroke-width="0.9"/>';
    }
    return (
      '<g>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#0F172A" stroke="#475569" stroke-width="2.2"/>' +
      '<rect x="' + (x - 3) + '" y="' + (y - 4) + '" width="' + (w + 6) + '" height="4" fill="#CBD5E1"/>' +
      louvers +
      "</g>"
    );
  }

  // House B: Perforated breeze-block grid with ACTUAL open spaces
  function breezeBlockGrid(x, y, w, h) {
    var cols = 4;
    var rows = 4;
    var pad = 4;
    var cellW = (w - pad * (cols + 1)) / cols;
    var cellH = (h - pad * (rows + 1)) / rows;
    var holes = "";
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var hx = x + pad + c * (cellW + pad);
        var hy = y + pad + r * (cellH + pad);
        holes +=
          '<rect x="' + hx + '" y="' + hy + '" width="' + cellW + '" height="' + cellH + '" rx="1.5" fill="#07090C" stroke="#60A5FA" stroke-width="0.8"/>';
      }
    }
    return (
      '<g>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#CBD5E1" stroke="#475569" stroke-width="2"/>' +
      holes +
      "</g>"
    );
  }

  // House B: Louvered Ventilation Vent (clearly an air vent, NOT a skylight or window)
  function airVentOpening(x, y, w, h, borderColor) {
    var slats = "";
    var count = 3;
    for (var s = 1; s <= count; s++) {
      var sy = y + (h * s) / (count + 1);
      slats += '<line x1="' + (x + 3) + '" y1="' + sy + '" x2="' + (x + w - 3) + '" y2="' + (sy + 2) + '" stroke="' + borderColor + '" stroke-width="1.8"/>';
    }
    return (
      '<g>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#090D12" stroke="' + borderColor + '" stroke-width="1.8"/>' +
      slats +
      "</g>"
    );
  }

  // =========================================================================
  // HOUSE A: CONVENTIONAL HOUSE VIEWS (5 Exterior + Cutaway)
  // =========================================================================
  function renderHouseAView(view) {
    var uid = "ha-" + view;
    var svg = defsBlock(uid);

    if (view === "front") {
      svg += plywoodBaseElevation(45, 47.5, 405);
      // Exposed red-brick wall
      svg += '<rect x="' + FRONT_X + '" y="' + WALL_TOP + '" width="' + FRONT_W + '" height="' + WALL_H + '" fill="url(#brick-' + uid + ')" stroke="#3D1A14" stroke-width="2"/>';
      // Dark grey RCC-style flat roof (NO skylight, NO solar chimney)
      svg += '<rect x="' + (FRONT_X - 6) + '" y="' + (WALL_TOP - 13) + '" width="' + (FRONT_W + 12) + '" height="13" fill="#4B5563" stroke="#1F2937" stroke-width="1.8"/>';
      // Exactly 2 front windows with horizontal grills
      svg += windowHouseA(WIN_LEFT_X, WIN_Y, WIN_W, WIN_H);
      svg += windowHouseA(WIN_RIGHT_X, WIN_Y, WIN_W, WIN_H);
      // Central brown wooden double door + projecting entrance canopy
      svg += '<rect x="225" y="138" width="50" height="102" fill="#5C341D" stroke="#2D160B" stroke-width="2"/>';
      svg += '<line x1="250" y1="138" x2="250" y2="240" stroke="#2D160B" stroke-width="2"/>';
      svg += '<rect x="231" y="148" width="14" height="36" fill="#6F4024" stroke="#3B1E10" stroke-width="1"/>';
      svg += '<rect x="255" y="148" width="14" height="36" fill="#6F4024" stroke="#3B1E10" stroke-width="1"/>';
      svg += '<circle cx="245" cy="192" r="2" fill="#D1D5DB"/><circle cx="255" cy="192" r="2" fill="#D1D5DB"/>';
      // Projecting entrance canopy
      svg += '<polygon points="213,132 287,132 293,138 207,138" fill="#6B7280" stroke="#1F2937" stroke-width="1.5"/>';
      svg += dimLineH(FRONT_X, FRONT_X + FRONT_W, 42, "30 cm");
      svg += dimLineV(FRONT_X - 18, WALL_TOP, WALL_BOT, "18 cm");
      svg += '<text x="250" y="22" text-anchor="middle" font-size="10.5" font-weight="700" fill="#F87171" font-family="monospace">HOUSE A FRONT: 2 WINDOWS + CENTRAL DOOR + CANOPY (NO ROOF VENT)</text>';
    } else if (view === "back") {
      svg += plywoodBaseElevation(45, 47.5, 405);
      // Plain red-brick wall, 0 windows
      svg += '<rect x="' + FRONT_X + '" y="' + WALL_TOP + '" width="' + FRONT_W + '" height="' + WALL_H + '" fill="url(#brick-' + uid + ')" stroke="#3D1A14" stroke-width="2"/>';
      svg += '<rect x="' + (FRONT_X - 6) + '" y="' + (WALL_TOP - 13) + '" width="' + (FRONT_W + 12) + '" height="13" fill="#4B5563" stroke="#1F2937" stroke-width="1.8"/>';
      svg += dimLineH(FRONT_X, FRONT_X + FRONT_W, 42, "30 cm");
      svg += dimLineV(FRONT_X - 18, WALL_TOP, WALL_BOT, "18 cm");
      svg += '<text x="250" y="162" text-anchor="middle" font-size="11" font-weight="700" fill="#FDE68A" font-family="monospace">PLAIN RED-BRICK WALL (0 WINDOWS)</text>';
      svg += '<text x="250" y="22" text-anchor="middle" font-size="10.5" font-weight="700" fill="#F87171" font-family="monospace">HOUSE A BACK: PLAIN RED-BRICK ELEVATION // NO OPENINGS</text>';
    } else if (view === "left") {
      svg += plywoodBaseElevation(35, 92.5, 315);
      svg += '<rect x="' + SIDE_X + '" y="' + WALL_TOP + '" width="' + SIDE_W + '" height="' + WALL_H + '" fill="url(#brick-' + uid + ')" stroke="#3D1A14" stroke-width="2"/>';
      svg += '<rect x="' + (SIDE_X - 6) + '" y="' + (WALL_TOP - 13) + '" width="' + (SIDE_W + 12) + '" height="13" fill="#4B5563" stroke="#1F2937" stroke-width="1.8"/>';
      // Exactly 1 window, NO breeze-block grid, NO skylight/vent
      svg += windowHouseA(222, WIN_Y, WIN_W, WIN_H);
      svg += dimLineH(SIDE_X, SIDE_X + SIDE_W, 42, "20 cm");
      svg += dimLineV(SIDE_X - 18, WALL_TOP, WALL_BOT, "18 cm");
      svg += '<text x="250" y="22" text-anchor="middle" font-size="10.5" font-weight="700" fill="#F87171" font-family="monospace">HOUSE A LEFT: 1 WINDOW // NO BREEZE BLOCK OR VENT</text>';
    } else if (view === "right") {
      svg += plywoodBaseElevation(35, 92.5, 315);
      svg += '<rect x="' + SIDE_X + '" y="' + WALL_TOP + '" width="' + SIDE_W + '" height="' + WALL_H + '" fill="url(#brick-' + uid + ')" stroke="#3D1A14" stroke-width="2"/>';
      svg += '<rect x="' + (SIDE_X - 6) + '" y="' + (WALL_TOP - 13) + '" width="' + (SIDE_W + 12) + '" height="13" fill="#4B5563" stroke="#1F2937" stroke-width="1.8"/>';
      // Exactly 1 window, NO additional vents
      svg += windowHouseA(222, WIN_Y, WIN_W, WIN_H);
      svg += dimLineH(SIDE_X, SIDE_X + SIDE_W, 42, "20 cm");
      svg += dimLineV(SIDE_X - 18, WALL_TOP, WALL_BOT, "18 cm");
      svg += '<text x="250" y="22" text-anchor="middle" font-size="10.5" font-weight="700" fill="#F87171" font-family="monospace">HOUSE A RIGHT: 1 WINDOW // NO ADDITIONAL VENTS</text>';
    } else if (view === "roof") {
      // Top-down plan: Plywood 45 x 35 cm (337.5 x 262.5 px at 7.5 px/cm)
      // House footprint: 30 x 20 cm (225 x 150 px)
      svg += '<rect x="81.25" y="28" width="337.5" height="238" rx="4" fill="#6F5438" stroke="#B68F62" stroke-width="1.5"/>';
      svg += '<text x="250" y="254" text-anchor="middle" font-size="9.5" fill="#F3E8D8" font-family="monospace">PLYWOOD BASE: 45 x 35 cm</text>';
      // Dark grey RCC flat roof — NO chimney, NO green roof, NO vents
      svg += '<rect x="137.5" y="72" width="225" height="150" fill="#4B5563" stroke="#1F2937" stroke-width="3"/>';
      svg += '<rect x="145" y="79.5" width="210" height="135" fill="#55606E" stroke="#374151" stroke-width="1.5"/>';
      svg += '<text x="250" y="143" text-anchor="middle" font-size="11" font-weight="700" fill="#F9FAFB" font-family="monospace">DARK GREY RCC-STYLE FLAT ROOF</text>';
      svg += '<text x="250" y="160" text-anchor="middle" font-size="9.5" fill="#D1D5DB" font-family="monospace">NO CHIMNEY &bull; NO GREEN ROOF &bull; NO VENTS</text>';
      svg += dimLineH(137.5, 362.5, 52, "30 cm");
      svg += dimLineV(124, 72, 222, "20 cm");
      svg += '<text x="250" y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="#F87171" font-family="monospace">HOUSE A ROOF PLAN: PLAIN CONVENTIONAL RCC SLAB</text>';
    }

    return '<svg viewBox="0 0 500 288" class="elev-svg" role="img" aria-label="House A ' + view + ' view">' + svg + "</svg>";
  }

  // =========================================================================
  // HOUSE B: PASSIVE VENTILATION HOUSE VIEWS (5 Exterior)
  // =========================================================================
  function renderHouseBView(view) {
    var uid = "hb-" + view;
    var svg = defsBlock(uid);

    if (view === "front") {
      svg += plywoodBaseElevation(45, 47.5, 405);
      // Raised solar chimney visible above roof on right side
      svg += '<rect x="312" y="34" width="38" height="34" fill="#E5E7EB" stroke="#94A3B8" stroke-width="1.5"/>';
      svg += '<rect x="308" y="30" width="46" height="6" fill="#0F766E" stroke="#34D399" stroke-width="1"/>';
      // Small green roof section visible along left top parapet
      svg += '<rect x="115" y="57" width="84" height="10" fill="url(#greenRoof-' + uid + ')" stroke="#22C55E" stroke-width="1"/>';
      // Modern white exterior wall
      svg += '<rect x="' + FRONT_X + '" y="' + WALL_TOP + '" width="' + FRONT_W + '" height="' + WALL_H + '" fill="#F1F5F9" stroke="#64748B" stroke-width="2"/>';
      // White reflective flat roof + insulation/air gap band
      svg += '<rect x="' + (FRONT_X - 6) + '" y="' + (WALL_TOP - 13) + '" width="' + (FRONT_W + 12) + '" height="13" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.6"/>';
      svg += '<line x1="' + FRONT_X + '" y1="' + (WALL_TOP - 4) + '" x2="' + (FRONT_X + FRONT_W) + '" y2="' + (WALL_TOP - 4) + '" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="4 3"/>';
      // Exactly 2 front windows with horizontal shading louvers
      svg += windowHouseB(WIN_LEFT_X, WIN_Y, WIN_W, WIN_H);
      svg += windowHouseB(WIN_RIGHT_X, WIN_Y, WIN_W, WIN_H);
      // 1 central main entrance door
      svg += '<rect x="227" y="138" width="46" height="102" fill="#334155" stroke="#0F172A" stroke-width="2"/>';
      svg += '<rect x="234" y="148" width="12" height="72" fill="#475569"/>';
      svg += '<rect x="254" y="148" width="12" height="72" fill="#475569"/>';
      svg += '<circle cx="247" cy="192" r="2" fill="#F8FAFC"/>';
      svg += dimLineH(FRONT_X, FRONT_X + FRONT_W, 42, "30 cm");
      svg += dimLineV(FRONT_X - 18, WALL_TOP, WALL_BOT, "18 cm");
      svg += '<text x="250" y="20" text-anchor="middle" font-size="10.5" font-weight="700" fill="#60A5FA" font-family="monospace">HOUSE B FRONT: 2 LOUVERED WINDOWS + CENTRAL DOOR + SOLAR CHIMNEY</text>';
    } else if (view === "back") {
      svg += plywoodBaseElevation(45, 47.5, 405);
      // Solar chimney above roof
      svg += '<rect x="150" y="34" width="38" height="34" fill="#E5E7EB" stroke="#94A3B8" stroke-width="1.5"/>';
      svg += '<rect x="146" y="30" width="46" height="6" fill="#0F766E" stroke="#34D399" stroke-width="1"/>';
      // Modern white exterior wall
      svg += '<rect x="' + FRONT_X + '" y="' + WALL_TOP + '" width="' + FRONT_W + '" height="' + WALL_H + '" fill="#F1F5F9" stroke="#64748B" stroke-width="2"/>';
      svg += '<rect x="' + (FRONT_X - 6) + '" y="' + (WALL_TOP - 13) + '" width="' + (FRONT_W + 12) + '" height="13" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.6"/>';
      // Exactly 2 windows PARALLEL & ALIGNED with front windows (exact same X & Y!)
      svg += windowHouseB(WIN_LEFT_X, WIN_Y, WIN_W, WIN_H);
      svg += windowHouseB(WIN_RIGHT_X, WIN_Y, WIN_W, WIN_H);
      // Alignment guides showing parallel alignment with front elevation
      svg += '<line x1="' + WIN_LEFT_X + '" y1="90" x2="' + WIN_LEFT_X + '" y2="210" stroke="#3B82F6" stroke-width="1" stroke-dasharray="3 3"/>';
      svg += '<line x1="' + (WIN_RIGHT_X + WIN_W) + '" y1="90" x2="' + (WIN_RIGHT_X + WIN_W) + '" y2="210" stroke="#3B82F6" stroke-width="1" stroke-dasharray="3 3"/>';
      svg += '<text x="250" y="216" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1D4ED8" font-family="monospace">ALIGNED PARALLEL TO FRONT WINDOWS (CROSS-FLOW AXIS)</text>';
      svg += dimLineH(FRONT_X, FRONT_X + FRONT_W, 42, "30 cm");
      svg += dimLineV(FRONT_X - 18, WALL_TOP, WALL_BOT, "18 cm");
      svg += '<text x="250" y="20" text-anchor="middle" font-size="10.5" font-weight="700" fill="#60A5FA" font-family="monospace">HOUSE B BACK: 2 PARALLEL ALIGNED WINDOWS</text>';
    } else if (view === "left") {
      svg += plywoodBaseElevation(35, 92.5, 315);
      // Solar chimney above roof
      svg += '<rect x="242" y="34" width="38" height="34" fill="#E5E7EB" stroke="#94A3B8" stroke-width="1.5"/>';
      svg += '<rect x="238" y="30" width="46" height="6" fill="#0F766E" stroke="#34D399" stroke-width="1"/>';
      // Modern white exterior wall
      svg += '<rect x="' + SIDE_X + '" y="' + WALL_TOP + '" width="' + SIDE_W + '" height="' + WALL_H + '" fill="#F1F5F9" stroke="#64748B" stroke-width="2"/>';
      svg += '<rect x="' + (SIDE_X - 6) + '" y="' + (WALL_TOP - 13) + '" width="' + (SIDE_W + 12) + '" height="13" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.6"/>';
      // ONE perforated breeze-block ventilation grid (with actual open dark spaces)
      svg += breezeBlockGrid(182, 134, 72, 72);
      svg += '<text x="218" y="220" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1E3A8A" font-family="monospace">BREEZE-BLOCK GRID</text>';
      // ONE small high-level ventilation opening near the top (air vent, NOT skylight)
      svg += airVentOpening(274, 88, 48, 20, "#F97316");
      svg += '<text x="298" y="122" text-anchor="middle" font-size="8.5" font-weight="700" fill="#C2410C" font-family="monospace">HIGH VENT</text>';
      svg += dimLineH(SIDE_X, SIDE_X + SIDE_W, 42, "20 cm");
      svg += dimLineV(SIDE_X - 18, WALL_TOP, WALL_BOT, "18 cm");
      svg += '<text x="250" y="20" text-anchor="middle" font-size="10.5" font-weight="700" fill="#60A5FA" font-family="monospace">HOUSE B LEFT: PERFORATED BREEZE-BLOCK GRID + HIGH-LEVEL VENT</text>';
    } else if (view === "right") {
      svg += plywoodBaseElevation(35, 92.5, 315);
      // Solar chimney above roof
      svg += '<rect x="220" y="34" width="38" height="34" fill="#E5E7EB" stroke="#94A3B8" stroke-width="1.5"/>';
      svg += '<rect x="216" y="30" width="46" height="6" fill="#0F766E" stroke="#34D399" stroke-width="1"/>';
      // Modern white exterior wall
      svg += '<rect x="' + SIDE_X + '" y="' + WALL_TOP + '" width="' + SIDE_W + '" height="' + WALL_H + '" fill="#F1F5F9" stroke="#64748B" stroke-width="2"/>';
      svg += '<rect x="' + (SIDE_X - 6) + '" y="' + (WALL_TOP - 13) + '" width="' + (SIDE_W + 12) + '" height="13" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.6"/>';
      // Exactly 2 windows
      svg += windowHouseB(178, 114, 58, 46);
      svg += windowHouseB(264, 114, 58, 46);
      // ONE small low-level ventilation opening BELOW the two windows (clearly an air vent)
      svg += airVentOpening(214, 196, 72, 24, "#2563EB");
      svg += '<text x="250" y="233" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1D4ED8" font-family="monospace">LOW-LEVEL AIR INLET VENT</text>';
      svg += dimLineH(SIDE_X, SIDE_X + SIDE_W, 42, "20 cm");
      svg += dimLineV(SIDE_X - 18, WALL_TOP, WALL_BOT, "18 cm");
      svg += '<text x="250" y="20" text-anchor="middle" font-size="10.5" font-weight="700" fill="#60A5FA" font-family="monospace">HOUSE B RIGHT: 2 WINDOWS + LOW-LEVEL AIR INLET VENT BELOW</text>';
    } else if (view === "roof") {
      // Top-down plan: Plywood 45 x 35 cm, House 30 x 20 cm
      svg += '<rect x="81.25" y="28" width="337.5" height="238" rx="4" fill="#6F5438" stroke="#B68F62" stroke-width="1.5"/>';
      svg += '<text x="250" y="254" text-anchor="middle" font-size="9.5" fill="#F3E8D8" font-family="monospace">PLYWOOD BASE: 45 x 35 cm</text>';
      // White reflective roof slab
      svg += '<rect x="137.5" y="72" width="225" height="150" fill="#F8FAFC" stroke="#64748B" stroke-width="3"/>';
      // Roof insulation & air gap perimeter indicator
      svg += '<rect x="143" y="77.5" width="214" height="139" fill="none" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="5 3"/>';
      // Small green roof section
      svg += '<rect x="145" y="80" width="66" height="134" fill="url(#greenRoof-' + uid + ')" stroke="#16A34A" stroke-width="1.8"/>';
      svg += '<text x="178" y="148" text-anchor="middle" font-size="9" font-weight="700" fill="#ECFDF5" font-family="monospace">GREEN ROOF</text>';
      // White reflective label
      svg += '<text x="260" y="128" text-anchor="middle" font-size="10" font-weight="700" fill="#0F172A" font-family="monospace">WHITE REFLECTIVE</text>';
      svg += '<text x="260" y="144" text-anchor="middle" font-size="9" fill="#334155" font-family="monospace">ROOF + INSULATED</text>';
      svg += '<text x="260" y="158" text-anchor="middle" font-size="9" fill="#0369A1" font-family="monospace">AIR GAP CAVITY</text>';
      // Raised solar chimney exhausting warm air
      svg += '<rect x="312" y="108" width="38" height="72" fill="#0F766E" stroke="#064E3B" stroke-width="2"/>';
      svg += '<rect x="318" y="114" width="26" height="60" fill="#1E293B" stroke="#F97316" stroke-width="1.2"/>';
      svg += '<text x="331" y="141" text-anchor="middle" font-size="8" font-weight="700" fill="#FB923C" font-family="monospace">SOLAR</text>';
      svg += '<text x="331" y="152" text-anchor="middle" font-size="8" font-weight="700" fill="#FB923C" font-family="monospace">CHIMNEY</text>';
      svg += dimLineH(137.5, 362.5, 52, "30 cm");
      svg += dimLineV(124, 72, 222, "20 cm");
      svg += '<text x="250" y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="#60A5FA" font-family="monospace">HOUSE B ROOF: WHITE REFLECTIVE + GREEN SECTION + SOLAR CHIMNEY</text>';
    }

    return '<svg viewBox="0 0 500 288" class="elev-svg" role="img" aria-label="House B ' + view + ' view">' + svg + "</svg>";
  }

  // =========================================================================
  // INTERACTIVE CUTAWAY AIRFLOW DIAGRAMS (HOUSE B vs HOUSE A)
  // =========================================================================
  function renderCutawayComparison(params) {
    var container = document.getElementById("cutaway-container");
    if (!container) return;

    var env = params.env;
    var playing = params.airflowPlaying !== false;
    var fanSpeed = env.fanSpeed || 0;
    var wind = env.wind || 0;
    var effectiveFlow = Math.max(wind, fanSpeed * 0.45);
    var animClass = playing ? "is-animating" : "is-paused";
    var speedSec = playing ? Math.max(0.9, 2.8 - effectiveFlow / 24).toFixed(2) + "s" : "0s";

    // House B Cutaway (shows 4 numbered steps: Blue incoming -> across -> Red/Orange rising -> Solar chimney exhaust)
    var houseBCutaway =
      '<div class="cutaway-card cutaway-b">' +
      '<div class="cutaway-head">' +
      '<div><span class="badge-blue">HOUSE B // CUTAWAY AIRFLOW</span><h4>Passive Ventilation &amp; Solar Chimney Path</h4></div>' +
      '<span class="temp-pill-blue">' + (typeof params.tempB === "number" ? params.tempB.toFixed(1) + "°C" : "--.-°C") + "</span>" +
      "</div>" +
      '<svg viewBox="0 0 540 280" class="cutaway-svg ' + animClass + '" style="--flow-speed:' + speedSec + '" role="img" aria-label="House B interactive cutaway airflow diagram">' +
      '<rect width="540" height="280" rx="8" fill="#0F1318"/>' +
      // Plywood base 45x35
      '<rect x="55" y="236" width="430" height="11" fill="#8C6B48" stroke="#C09A6B" stroke-width="1"/>' +
      // Interior volume
      '<rect x="105" y="96" width="320" height="140" fill="#161D26" stroke="#CBD5E1" stroke-width="2.2"/>' +
      // White reflective roof + insulation + air gap
      '<rect x="100" y="70" width="276" height="10" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>' +
      '<rect x="105" y="80" width="270" height="9" fill="#0F293A" stroke="#38BDF8" stroke-width="1" stroke-dasharray="4 2"/>' +
      '<rect x="105" y="89" width="270" height="7" fill="#1E4E3B"/>' +
      // Small green roof section on left
      '<rect x="100" y="59" width="76" height="11" fill="#1F5E38" stroke="#22C55E" stroke-width="1.2"/>' +
      '<text x="138" y="53" text-anchor="middle" font-size="8.5" font-weight="700" fill="#4ADE80" font-family="monospace">GREEN ROOF</text>' +
      '<text x="264" y="64" text-anchor="middle" font-size="8.5" font-weight="700" fill="#E2E8F0" font-family="monospace">WHITE ROOF + INSULATION &amp; AIR GAP</text>' +
      // Raised solar chimney on right
      '<rect x="375" y="28" width="46" height="72" fill="#1E293B" stroke="#F97316" stroke-width="2"/>' +
      '<rect x="381" y="34" width="34" height="66" fill="#0F172A"/>' +
      // Low-level air inlet (left/lower) + breeze-block screen
      '<rect x="101" y="196" width="8" height="32" fill="#091524" stroke="#3B82F6" stroke-width="2"/>' +
      // High-level exhaust opening leading into chimney
      '<rect x="373" y="106" width="6" height="28" fill="#1F120D" stroke="#F97316" stroke-width="1.6"/>' +
      // 1. BLUE incoming cool air arrows (Step 1 & 2)
      '<g class="flow-arrows-in" stroke="#3B82F6" stroke-width="2.8" fill="none" stroke-linecap="round">' +
      '<path d="M22 212h115"/>' +
      '<path d="M129 207l9 5-9 5"/>' +
      '<path d="M150 212c56 0 92-12 142-34"/>' +
      '<path d="M284 175l10 2-6 8"/>' +
      "</g>" +
      // 3 & 4. ORANGE/RED rising warm air & escaping through solar chimney
      '<g class="flow-arrows-out" stroke="#F97316" stroke-width="2.8" fill="none" stroke-linecap="round">' +
      '<path d="M300 172c46-22 78-44 98-76"/>' +
      '<path d="M391 98l8-4-1 9"/>' +
      '<path d="M398 90V16" stroke="#EF4444"/>' +
      '<path d="M392 24l6-9 6 9" stroke="#EF4444"/>' +
      "</g>" +
      // Step markers 1..4
      '<circle cx="48" cy="192" r="9" fill="#1D4ED8"/><text x="48" y="195" text-anchor="middle" font-size="10" font-weight="800" fill="#FFF">1</text>' +
      '<circle cx="212" cy="190" r="9" fill="#2563EB"/><text x="212" y="193" text-anchor="middle" font-size="10" font-weight="800" fill="#FFF">2</text>' +
      '<circle cx="348" cy="126" r="9" fill="#EA580C"/><text x="348" y="129" text-anchor="middle" font-size="10" font-weight="800" fill="#FFF">3</text>' +
      '<circle cx="436" cy="48" r="9" fill="#DC2626"/><text x="436" y="51" text-anchor="middle" font-size="10" font-weight="800" fill="#FFF">4</text>' +
      '<text x="58" y="229" font-size="8.5" fill="#60A5FA" font-family="monospace">1. LOW INLET</text>' +
      '<text x="212" y="229" text-anchor="middle" font-size="8.5" fill="#93C5FD" font-family="monospace">2. INTERIOR CROSS-FLOW</text>' +
      '<text x="330" y="156" text-anchor="middle" font-size="8.5" fill="#FB923C" font-family="monospace">3. HIGH EXHAUST</text>' +
      '<text x="448" y="72" font-size="8.5" fill="#F87171" font-family="monospace">4. CHIMNEY EXIT</text>' +
      '<text x="270" y="266" text-anchor="middle" font-size="9" fill="#9CA3AF" font-family="monospace">30 x 20 cm FOOTPRINT // 18 cm WALL // 45 x 35 cm BASE</text>' +
      "</svg>" +
      "</div>";

    // House A Cutaway Comparison (Stagnant heat under uninsulated dark grey RCC flat roof)
    var houseACutaway =
      '<div class="cutaway-card cutaway-a">' +
      '<div class="cutaway-head">' +
      '<div><span class="badge-red">HOUSE A // CONVENTIONAL PATH</span><h4>Uninsulated RCC Roof &amp; Limited Airflow</h4></div>' +
      '<span class="temp-pill-red">' + (typeof params.tempA === "number" ? params.tempA.toFixed(1) + "°C" : "--.-°C") + "</span>" +
      "</div>" +
      '<svg viewBox="0 0 540 280" class="cutaway-svg ' + animClass + '" style="--flow-speed:' + speedSec + '" role="img" aria-label="House A conventional cutaway comparison">' +
      '<rect width="540" height="280" rx="8" fill="#0F1318"/>' +
      '<rect x="55" y="236" width="430" height="11" fill="#8C6B48" stroke="#C09A6B" stroke-width="1"/>' +
      // Red brick walls + warm interior
      '<rect x="105" y="96" width="320" height="140" fill="#1E1717" stroke="#A13E2F" stroke-width="2.5"/>' +
      '<rect x="111" y="102" width="308" height="128" fill="rgba(239,68,68,0.12)"/>' +
      // Dark grey RCC flat roof — NO insulation, NO air gap, NO solar chimney
      '<rect x="98" y="82" width="334" height="14" fill="#4B5563" stroke="#1F2937" stroke-width="2"/>' +
      '<text x="265" y="72" text-anchor="middle" font-size="9" font-weight="700" fill="#D1D5DB" font-family="monospace">DARK GREY RCC ROOF (NO INSULATION / NO CHIMNEY)</text>' +
      // Downward heat conduction arrows
      '<g class="flow-arrows-out" stroke="#EF4444" stroke-width="2.2" fill="none" stroke-linecap="round">' +
      '<path d="M180 102v28m0 0l-4-5m4 5l4-5"/>' +
      '<path d="M265 102v32m0 0l-4-5m4 5l4-5"/>' +
      '<path d="M350 102v28m0 0l-4-5m4 5l4-5"/>' +
      "</g>" +
      // Standard window opening (weak / trapped airflow)
      '<rect x="102" y="140" width="6" height="36" fill="#1E293B" stroke="#9CA3AF" stroke-width="1.2"/>' +
      '<g stroke="#60A5FA" stroke-width="1.8" stroke-dasharray="4 4" fill="none">' +
      '<path d="M34 158h60"/>' +
      '<path d="M88 154l7 4-7 4" stroke-dasharray="none"/>' +
      "</g>" +
      '<text x="265" y="194" text-anchor="middle" font-size="10" font-weight="700" fill="#FCA5A5" font-family="monospace">HEAT TRAPPED UNDER RCC SLAB // NO UPPER EXHAUST</text>' +
      '<text x="270" y="266" text-anchor="middle" font-size="9" fill="#9CA3AF" font-family="monospace">30 x 20 cm FOOTPRINT // 18 cm WALL // 45 x 35 cm BASE</text>' +
      "</svg>" +
      "</div>";

    container.innerHTML = houseBCutaway + houseACutaway;
  }

  function renderElevationComparison(params) {
    var view = params.activeView || "front";
    var houseSelection = params.houseSelection || "both";
    var grid = document.getElementById("elevations-grid");
    if (!grid) return;

    if (view === "all") {
      var views = [
        { key: "front", label: "Front Elevation (30 x 18 cm)" },
        { key: "back", label: "Back Elevation (30 x 18 cm)" },
        { key: "left", label: "Left Elevation (20 x 18 cm)" },
        { key: "right", label: "Right Elevation (20 x 18 cm)" },
        { key: "roof", label: "Roof Plan View (30 x 20 cm)" }
      ];
      var html = "";
      for (var i = 0; i < views.length; i++) {
        var v = views[i];
        html += '<div class="all-views-row">';
        if (houseSelection !== "B") {
          html +=
            '<div class="elev-card card-a"><div class="elev-card-title"><span class="dot-red"></span>House A &mdash; ' +
            v.label +
            "</div>" +
            renderHouseAView(v.key) +
            "</div>";
        }
        if (houseSelection !== "A") {
          html +=
            '<div class="elev-card card-b"><div class="elev-card-title"><span class="dot-blue"></span>House B &mdash; ' +
            v.label +
            "</div>" +
            renderHouseBView(v.key) +
            "</div>";
        }
        html += "</div>";
      }
      grid.className = "elevations-grid is-all-mode";
      grid.innerHTML = html;
      return;
    }

    var singleHtml = "";
    if (houseSelection !== "B") {
      singleHtml +=
        '<article class="specimen-card card-a">' +
        '<div class="specimen-card-head">' +
        '<div><span class="code-red">HOUSE A // CONVENTIONAL</span><h3>Red-Brick &amp; Dark Grey RCC Roof</h3></div>' +
        '<span class="specimen-temp red">' +
        (typeof params.tempA === "number" ? params.tempA.toFixed(1) + "°C" : "--.-°C") +
        "</span></div>" +
        renderHouseAView(view) +
        '<div class="spec-tags"><span class="tag-a">Exposed Red Brick</span><span class="tag-a">Dark Grey RCC Roof</span><span class="tag-a">No Chimney / No Vents</span></div>' +
        "</article>";
    }
    if (houseSelection !== "A") {
      singleHtml +=
        '<article class="specimen-card card-b">' +
        '<div class="specimen-card-head">' +
        '<div><span class="code-blue">HOUSE B // PASSIVE VENTILATION</span><h3>White Reflective + Solar Chimney</h3></div>' +
        '<span class="specimen-temp blue">' +
        (typeof params.tempB === "number" ? params.tempB.toFixed(1) + "°C" : "--.-°C") +
        "</span></div>" +
        renderHouseBView(view) +
        '<div class="spec-tags"><span class="tag-b">White Reflective + Green Roof</span><span class="tag-b">Breeze-Block &amp; Louvers</span><span class="tag-b">Solar Chimney + Air Gap</span></div>' +
        "</article>";
    }
    grid.className = houseSelection === "both" ? "elevations-grid" : "elevations-grid is-single";
    grid.innerHTML = singleHtml;
  }

  function updateHouseDiagrams(params) {
    renderElevationComparison(params);
    renderCutawayComparison(params);
  }

  global.ThermoSmartDiagrams = {
    updateHouseDiagrams: updateHouseDiagrams
  };
})(window);
