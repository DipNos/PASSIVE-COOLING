(function (global) {
  "use strict";

  var WEATHER_META = {
    sunny: { label: "Sunny", solarFactor: 1.0, defaultWm2: 900 },
    partly_cloudy: { label: "Partly Cloudy", solarFactor: 0.55, defaultWm2: 500 },
    cloudy: { label: "Cloudy", solarFactor: 0.2, defaultWm2: 180 }
  };

  var WIND_DIRECTION_META = {
    cross: { label: "Cross-Flow (West -> East)", efficiency: 1.0 },
    oblique: { label: "Oblique (45° SW)", efficiency: 0.78 },
    opposing: { label: "Opposing (East -> West)", efficiency: 0.62 },
    leeward: { label: "Sheltered / Leeward", efficiency: 0.42 }
  };

  function round1(val) {
    return Math.round(val * 10) / 10;
  }

  function round2(val) {
    return Math.round(val * 100) / 100;
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  /**
   * Cooling advantage = Conventional house temperature - Passive cooling house temperature.
   * Positive result => Passive cooling house (House B) is cooler.
   */
  function computeCoolingAdvantage(tempA, tempB) {
    var advantage = round1(tempA - tempB);
    var coolerHouse = "equal";
    if (advantage > 0.05) {
      coolerHouse = "B";
    } else if (advantage < -0.05) {
      coolerHouse = "A";
    }
    return { advantage: advantage, coolerHouse: coolerHouse };
  }

  /**
   * Estimates relative air-conditioning cooling load reduction based on a 24°C setpoint.
   * Passive cooling does NOT generate electricity; it reduces AC electricity demand.
   */
  function estimateAcReduction(tempA, tempB) {
    var setpoint = 24.0;
    var loadA = Math.max(0, tempA - setpoint);
    var loadB = Math.max(0, tempB - setpoint);

    if (loadA <= 0.1 && loadB <= 0.1) {
      return {
        pct: 0,
        note: "Both houses are at or below 24°C comfort threshold; minimal AC needed."
      };
    }
    if (tempA <= tempB) {
      return {
        pct: 0,
        note: "No AC cooling advantage under these conditions; generates 0 kW."
      };
    }
    var reduction = clamp(((loadA - loadB) / Math.max(loadA, 0.5)) * 100, 0, 100);
    return {
      pct: Math.round(reduction),
      note: "Estimated AC load drop vs. 24°C setpoint (generates 0 kW)."
    };
  }

  /**
   * Formula-based simplified thermodynamic model for Mode 1 (Simulation).
   * Explicitly returns simulated estimates over 5-minute intervals up to duration.
   * Note: Fan speed drives the forced-airflow demo separately and does NOT alter
   * natural solar-chimney buoyancy claims.
   */
  function runSimulation(env) {
    var tempOut = clamp(Number(env.tempOut) || 34, 10, 50);
    var wind = clamp(Number(env.wind) || 0, 0, 50);
    var humidity = clamp(Number(env.humidity) || 45, 10, 100);
    var duration = clamp(Math.round((Number(env.duration) || 30) / 5) * 5, 5, 120);
    var sunlightWm2 = clamp(
      env.sunlightWm2 != null ? Number(env.sunlightWm2) : 900,
      100,
      1100
    );
    var fanSpeed = clamp(env.fanSpeed != null ? Number(env.fanSpeed) : 0, 0, 100);

    var weatherKey =
      sunlightWm2 >= 720 ? "sunny" : sunlightWm2 >= 360 ? "partly_cloudy" : "cloudy";
    var weatherInfo = WEATHER_META[env.weather] || WEATHER_META[weatherKey] || WEATHER_META.sunny;
    var dirInfo = WIND_DIRECTION_META[env.windDirection] || WIND_DIRECTION_META.cross;

    var S = clamp(sunlightWm2 / 900, 0.12, 1.18);
    var windEff = dirInfo.efficiency;

    // House A: Exposed red-brick exterior & dark grey RCC-style flat roof (high solar absorption, uninsulated)
    var roofConvA = 1 + 0.028 * wind * (0.6 + 0.4 * windEff);
    var solarRoofA = (11.6 * S) / roofConvA;
    var ventA = 0.14 + 0.012 * wind * windEff;
    var deltaA = solarRoofA / (1 + ventA);
    var eqA = tempOut + deltaA;

    // House B: White reflective roof + roof insulation & air gap (~82% less solar heat transfer)
    // + green roof section + solar chimney + breeze-block screen & low/high cross-ventilation
    var roofConvB = 1 + 0.025 * wind * (0.6 + 0.4 * windEff);
    var solarRoofB = (11.6 * 0.18 * S) / roofConvB;
    var chimneyDrive = 0.65 * S;
    var naturalVentB = 0.35 + chimneyDrive + 0.048 * wind * windEff;
    var solarGainB = solarRoofB / (1 + naturalVentB);

    var vaporDeficit = Math.max(0, 1 - humidity / 95);
    var warmthDrive = clamp((tempOut - 15) / 20, 0.2, 1.2);
    var rawEvap = 2.8 * vaporDeficit * warmthDrive;
    // Strong hot wind mixes outside air rapidly, diluting localized evaporative cooling
    var evapCoolingB = rawEvap / (1 + 0.032 * wind * windEff);

    var eqB = tempOut + solarGainB - evapCoolingB;

    // Initial indoor baseline at t = 0 min
    var startTemp = tempOut > 22 ? tempOut - 1.5 : tempOut;

    // Thermal time constants (minutes)
    var tauA = 22 / (1 + 0.022 * wind * windEff);
    var tauB = 34 / (1 + 0.03 * wind * windEff);

    var series = [];
    for (var t = 0; t <= duration; t += 5) {
      var tA = eqA + (startTemp - eqA) * Math.exp(-t / tauA);
      var tB = eqB + (startTemp - eqB) * Math.exp(-t / tauB);
      var rA = round1(tA);
      var rB = round1(tB);
      var cmp = computeCoolingAdvantage(rA, rB);
      series.push({
        time: t,
        tempA: rA,
        tempB: rB,
        tempOut: round1(tempOut),
        advantage: cmp.advantage
      });
    }

    var last = series[series.length - 1];
    var finalCmp = computeCoolingAdvantage(last.tempA, last.tempB);
    var acImpact = estimateAcReduction(last.tempA, last.tempB);

    return {
      series: series,
      final: {
        tempA: last.tempA,
        tempB: last.tempB,
        advantage: finalCmp.advantage,
        coolerHouse: finalCmp.coolerHouse,
        acReductionPct: acImpact.pct,
        acNote: acImpact.note
      },
      factors: {
        weatherLabel: weatherInfo.label,
        sunlightWm2: Math.round(sunlightWm2),
        windDirectionLabel: dirInfo.label,
        windEfficiency: windEff,
        fanSpeed: fanSpeed,
        solarFactor: round2(S),
        solarGainA: round2(deltaA),
        solarGainB: round2(solarGainB),
        evapCoolingB: round2(evapCoolingB),
        ventA: round2(ventA),
        ventB: round2(naturalVentB),
        tauA: round1(tauA),
        tauB: round1(tauB),
        eqA: round1(eqA),
        eqB: round1(eqB),
        startTemp: round1(startTemp)
      }
    };
  }

  function buildScientificExplanation(params) {
    var mode = params.mode;
    var env = params.env;
    var tempA = params.tempA;
    var tempB = params.tempB;
    var advantage = params.advantage;
    var coolerHouse = params.coolerHouse;
    var readingsCount = params.readingsCount || 0;
    var sunlight = env.sunlightWm2 != null ? env.sunlightWm2 : 900;
    var dirMeta = WIND_DIRECTION_META[env.windDirection] || WIND_DIRECTION_META.cross;

    if (mode === "experimental" && readingsCount === 0) {
      return (
        "No thermometer readings have been logged yet. Record actual measurements inside both 30 x 20 x 18 cm model houses " +
        "at 5-minute intervals to compute real experimental cooling advantage (House A - House B)."
      );
    }

    var prefix =
      mode === "simulation"
        ? "Simulated estimate after " +
          env.duration +
          " min (" +
          sunlight +
          " W/m² solar, " +
          env.tempOut +
          "°C outside, " +
          env.wind +
          " km/h " +
          dirMeta.label +
          ", " +
          env.humidity +
          "% RH): "
        : "Based on " +
          readingsCount +
          " recorded experimental interval" +
          (readingsCount === 1 ? "" : "s") +
          " (latest reading): ";

    var outcomeSentence = "";
    if (coolerHouse === "B") {
      outcomeSentence =
        "House B (Passive Ventilation) is cooler by " +
        advantage.toFixed(1) +
        "°C (" +
        tempB.toFixed(1) +
        "°C vs. " +
        tempA.toFixed(1) +
        "°C in House A). ";
    } else if (coolerHouse === "A") {
      outcomeSentence =
        "House A is cooler by " +
        Math.abs(advantage).toFixed(1) +
        "°C (cooling advantage is " +
        advantage.toFixed(1) +
        "°C). Passive cooling depends on environmental conditions and does not always outperform in every scenario. ";
    } else {
      outcomeSentence =
        "Both houses measured nearly identical temperatures (" +
        tempA.toFixed(1) +
        "°C vs. " +
        tempB.toFixed(1) +
        "°C, difference " +
        advantage.toFixed(1) +
        "°C). ";
    }

    var mechanismParts = [];
    if (mode === "simulation") {
      if (sunlight >= 700) {
        mechanismParts.push(
          "High solar intensity heats House A's exposed red-brick walls and dark grey RCC roof rapidly, whereas House B's white reflective roof, air-gap insulation, green roof section, and solar chimney reduce heat buildup."
        );
      } else if (sunlight <= 320) {
        mechanismParts.push(
          "Under low solar intensity, direct roof heating and solar-chimney buoyancy both weaken, narrowing the temperature difference between House A and House B."
        );
      } else {
        mechanismParts.push(
          "Moderate sunlight heats House A's dark grey roof and brick mass while House B's reflective roof and low-to-high ventilation path keep interior temperatures lower."
        );
      }

      if (env.humidity >= 80) {
        mechanismParts.push(
          "High relative humidity (" + env.humidity + "%) suppresses evapotranspiration from House B's green roof section."
        );
      }

      if (env.wind >= 25 && env.tempOut >= 32) {
        mechanismParts.push(
          "Note that while wind drives cross-ventilation through the low-level inlet and breeze-block screen, hot outside air (" +
            env.tempOut +
            "°C) can also raise indoor temperature toward ambient."
        );
      }

      if (env.fanSpeed > 0) {
        mechanismParts.push(
          "Exhibition fan set to " +
            env.fanSpeed +
            "% demonstrates forced airflow only and does not prove natural solar-chimney convection."
        );
      }
    } else {
      mechanismParts.push(
        "These figures come from real thermometer readings rather than simulation estimates. Compare them against ambient conditions and note whether any fan was used (forced airflow) vs. natural buoyancy."
      );
    }

    return prefix + outcomeSentence + mechanismParts.join(" ");
  }

  function escapeCsvCell(value) {
    var str = String(value == null ? "" : value);
    if (/[",\n\r]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function formatReadingsCsv(readings) {
    var headers = [
      "Time (min)",
      "House A Temp (C)",
      "House B Temp (C)",
      "Cooling Advantage (A - B) (C)",
      "Cooler House",
      "Outside Temp (C)",
      "Wind Speed (km/h)",
      "Wind Direction",
      "Sunlight (W/m2)",
      "Fan Demo Speed (%)",
      "Relative Humidity (%)",
      "Observation Note"
    ];

    var lines = [headers.map(escapeCsvCell).join(",")];
    for (var i = 0; i < readings.length; i++) {
      var r = readings[i];
      var cmp = computeCoolingAdvantage(r.tempA, r.tempB);
      var coolerLabel =
        cmp.coolerHouse === "B" ? "House B (Passive)" : cmp.coolerHouse === "A" ? "House A (Conventional)" : "Equal";
      var dirLabel = (WIND_DIRECTION_META[r.windDirection] || WIND_DIRECTION_META.cross).label;
      var row = [
        r.time,
        r.tempA.toFixed(1),
        r.tempB.toFixed(1),
        cmp.advantage.toFixed(1),
        coolerLabel,
        r.tempOut.toFixed(1),
        r.wind.toFixed(1),
        dirLabel,
        r.sunlightWm2 != null ? r.sunlightWm2 : 900,
        r.fanSpeed != null ? r.fanSpeed : 0,
        r.humidity,
        r.note || ""
      ];
      lines.push(row.map(escapeCsvCell).join(","));
    }
    return lines.join("\r\n");
  }

  global.ThermoSmartModel = {
    WEATHER_META: WEATHER_META,
    WIND_DIRECTION_META: WIND_DIRECTION_META,
    computeCoolingAdvantage: computeCoolingAdvantage,
    estimateAcReduction: estimateAcReduction,
    runSimulation: runSimulation,
    buildScientificExplanation: buildScientificExplanation,
    formatReadingsCsv: formatReadingsCsv
  };
})(window);
