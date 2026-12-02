(function () {
  "use strict";

  var Model = window.ThermoSmartModel;
  var ChartClass = window.ThermoSmartChart;
  var Diagrams = window.ThermoSmartDiagrams;

  var DEFAULT_ENV = {
    tempOut: 34,
    wind: 12,
    weather: "sunny",
    humidity: 45,
    duration: 30
  };

  var state = {
    mode: "simulation", // "simulation" | "experimental"
    env: Object.assign({}, DEFAULT_ENV),
    readings: [], // Strictly user-entered experimental evidence; starts empty
    showOutside: true,
    timerSeconds: 0,
    timerRunning: false,
    timerHandle: null
  };

  var dom = {
    btnModeSim: document.getElementById("btn-mode-simulation"),
    btnModeExp: document.getElementById("btn-mode-experimental"),
    btnExportCsv: document.getElementById("btn-export-csv"),
    btnResetExp: document.getElementById("btn-reset-experiment"),
    modeBanner: document.getElementById("mode-banner"),
    modeBadge: document.getElementById("mode-badge"),
    modeBannerText: document.getElementById("mode-banner-text"),
    toast: document.getElementById("toast-notification"),

    tempNum: document.getElementById("input-temp-num"),
    tempRange: document.getElementById("input-temp-range"),
    windNum: document.getElementById("input-wind-num"),
    windRange: document.getElementById("input-wind-range"),
    humidityNum: document.getElementById("input-humidity-num"),
    humidityRange: document.getElementById("input-humidity-range"),
    durationNum: document.getElementById("input-duration-num"),
    durationRange: document.getElementById("input-duration-range"),
    weatherRadios: document.querySelectorAll('input[name="weather"]'),
    presetChips: document.querySelectorAll(".preset-chip"),

    kpiTempA: document.getElementById("kpi-temp-a"),
    kpiTempB: document.getElementById("kpi-temp-b"),
    kpiAdvantage: document.getElementById("kpi-advantage"),
    kpiWinnerPill: document.getElementById("kpi-winner-pill"),
    kpiWinnerText: document.getElementById("kpi-winner-text"),
    kpiAcReduction: document.getElementById("kpi-ac-reduction"),
    kpiAcSub: document.getElementById("kpi-ac-sub"),
    kpiSourceTags: document.querySelectorAll("[data-source-tag]"),

    simDetailsPanel: document.getElementById("simulation-details-panel"),
    expPanel: document.getElementById("experimental-panel"),
    readingForm: document.getElementById("reading-form"),
    expTimeInput: document.getElementById("exp-time-input"),
    expTempAInput: document.getElementById("exp-temp-a-input"),
    expTempBInput: document.getElementById("exp-temp-b-input"),
    expNoteInput: document.getElementById("exp-note-input"),
    readingError: document.getElementById("reading-form-error"),
    readingsTbody: document.getElementById("readings-tbody"),

    stopwatchDisplay: document.getElementById("stopwatch-display"),
    btnTimerStart: document.getElementById("btn-timer-start"),
    btnTimerPause: document.getElementById("btn-timer-pause"),
    btnTimerReset: document.getElementById("btn-timer-reset"),

    chartCanvas: document.getElementById("comparison-chart"),
    chartTooltip: document.getElementById("chart-tooltip"),
    chartEmptyOverlay: document.getElementById("chart-empty-overlay"),
    chartModeTag: document.getElementById("chart-mode-tag"),
    toggleOutsideLine: document.getElementById("toggle-outside-line"),

    explanationText: document.getElementById("scientific-explanation"),
    modelBreakdown: document.getElementById("model-breakdown")
  };

  var chart = new ChartClass(dom.chartCanvas, dom.chartTooltip, dom.chartEmptyOverlay);
  var toastTimer = null;

  function showToast(msg) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      dom.toast.classList.remove("is-visible");
    }, 3800);
  }

  function syncPair(numEl, rangeEl, key, min, max, isInt) {
    function applyValue(raw) {
      var val = parseFloat(raw);
      if (isNaN(val)) return;
      val = Math.min(max, Math.max(min, val));
      if (isInt) val = Math.round(val);
      if (key === "duration") {
        val = Math.max(5, Math.round(val / 5) * 5);
      }
      state.env[key] = val;
      numEl.value = String(val);
      rangeEl.value = String(val);
      renderAll();
    }

    rangeEl.addEventListener("input", function () {
      applyValue(rangeEl.value);
    });
    numEl.addEventListener("input", function () {
      var val = parseFloat(numEl.value);
      if (!isNaN(val) && val >= min && val <= max) {
        if (key === "duration" && val % 5 !== 0) return;
        state.env[key] = isInt ? Math.round(val) : val;
        rangeEl.value = String(state.env[key]);
        renderAll();
      }
    });
    numEl.addEventListener("change", function () {
      applyValue(numEl.value);
    });
  }

  function syncEnvInputsToDom() {
    dom.tempNum.value = String(state.env.tempOut);
    dom.tempRange.value = String(state.env.tempOut);
    dom.windNum.value = String(state.env.wind);
    dom.windRange.value = String(state.env.wind);
    dom.humidityNum.value = String(state.env.humidity);
    dom.humidityRange.value = String(state.env.humidity);
    dom.durationNum.value = String(state.env.duration);
    dom.durationRange.value = String(state.env.duration);

    for (var i = 0; i < dom.weatherRadios.length; i++) {
      dom.weatherRadios[i].checked = dom.weatherRadios[i].value === state.env.weather;
    }
  }

  function setMode(mode) {
    state.mode = mode;
    var isSim = mode === "simulation";

    dom.btnModeSim.classList.toggle("is-active", isSim);
    dom.btnModeSim.setAttribute("aria-selected", String(isSim));
    dom.btnModeExp.classList.toggle("is-active", !isSim);
    dom.btnModeExp.setAttribute("aria-selected", String(!isSim));

    dom.modeBanner.classList.toggle("is-simulation", isSim);
    dom.modeBanner.classList.toggle("is-experimental", !isSim);

    if (isSim) {
      dom.modeBadge.textContent = "MODE 01 • SIMULATED ESTIMATE";
      dom.modeBannerText.innerHTML =
        "Calculated values are <strong>simplified thermodynamic estimates</strong> &mdash; not actual thermometer measurements. Switch to Mode 02 to log physical evidence.";
      dom.expPanel.classList.add("is-hidden");
      dom.simDetailsPanel.classList.remove("is-hidden");
      dom.chartModeTag.textContent = "SIMULATED CURVE";
    } else {
      dom.modeBadge.textContent = "MODE 02 • EXPERIMENTAL EVIDENCE";
      dom.modeBannerText.innerHTML =
        "Displaying <strong>actual manual thermometer measurements</strong> logged at 5-minute intervals. No simulated or fabricated readings are ever generated.";
      dom.expPanel.classList.remove("is-hidden");
      dom.simDetailsPanel.classList.add("is-hidden");
      dom.chartModeTag.textContent = "MEASURED DATA";
    }

    for (var i = 0; i < dom.kpiSourceTags.length; i++) {
      dom.kpiSourceTags[i].textContent = isSim ? "SIMULATED EST." : "MEASURED";
    }

    renderAll();
  }

  function formatDurationMMSS(totalSeconds) {
    var mins = Math.floor(totalSeconds / 60);
    var secs = totalSeconds % 60;
    return (mins < 10 ? "0" : "") + mins + ":" + (secs < 10 ? "0" : "") + secs;
  }

  function updateTimerControls() {
    dom.stopwatchDisplay.textContent = formatDurationMMSS(state.timerSeconds);
    dom.btnTimerStart.disabled = state.timerRunning;
    dom.btnTimerPause.disabled = !state.timerRunning;
  }

  function startTimer() {
    if (state.timerRunning) return;
    state.timerRunning = true;
    updateTimerControls();
    state.timerHandle = setInterval(function () {
      state.timerSeconds += 1;
      updateTimerControls();
      if (state.timerSeconds > 0 && state.timerSeconds % 300 === 0) {
        var minsReached = state.timerSeconds / 60;
        showToast(minsReached + "-minute interval reached — log thermometer readings now.");
      }
    }, 1000);
  }

  function pauseTimer() {
    if (!state.timerRunning) return;
    if (state.timerHandle) {
      clearInterval(state.timerHandle);
      state.timerHandle = null;
    }
    state.timerRunning = false;
    updateTimerControls();
  }

  function resetTimer() {
    if (state.timerHandle) {
      clearInterval(state.timerHandle);
      state.timerHandle = null;
    }
    state.timerRunning = false;
    state.timerSeconds = 0;
    updateTimerControls();
  }

  function getNextSuggestedInterval() {
    if (state.readings.length === 0) return 0;
    var maxTime = state.readings[state.readings.length - 1].time;
    return maxTime + 5;
  }

  function renderReadingsTable() {
    var tbody = dom.readingsTbody;
    tbody.innerHTML = "";

    if (state.readings.length === 0) {
      var emptyRow = document.createElement("tr");
      emptyRow.className = "empty-row";
      emptyRow.innerHTML =
        '<td colspan="7">No experimental readings logged yet. Measure both thermometers and record your 0 min baseline above.</td>';
      tbody.appendChild(emptyRow);
      return;
    }

    for (var i = 0; i < state.readings.length; i++) {
      var r = state.readings[i];
      var cmp = Model.computeCoolingAdvantage(r.tempA, r.tempB);
      var advText = (cmp.advantage > 0 ? "+" : "") + cmp.advantage.toFixed(1) + "°C";
      var badgeClass = cmp.coolerHouse === "B" ? "is-b" : cmp.coolerHouse === "A" ? "is-a" : "is-tie";
      var badgeLabel =
        cmp.coolerHouse === "B"
          ? "House B (Passive)"
          : cmp.coolerHouse === "A"
          ? "House A (Conv.)"
          : "Equal";
      var weatherLabel = (Model.WEATHER_META[r.weather] || Model.WEATHER_META.sunny).label;
      var condText = r.tempOut.toFixed(1) + "°C, " + weatherLabel + ", " + r.wind + " km/h, " + r.humidity + "% RH";
      if (r.note) {
        condText += " — " + r.note;
      }

      var tr = document.createElement("tr");
      var tdTime = document.createElement("td");
      tdTime.textContent = r.time + " min";
      var tdA = document.createElement("td");
      tdA.textContent = r.tempA.toFixed(1) + "°C";
      var tdB = document.createElement("td");
      tdB.textContent = r.tempB.toFixed(1) + "°C";
      var tdAdv = document.createElement("td");
      tdAdv.innerHTML = "<strong>" + advText + "</strong>";
      var tdCooler = document.createElement("td");
      var spanBadge = document.createElement("span");
      spanBadge.className = "table-badge " + badgeClass;
      spanBadge.textContent = badgeLabel;
      tdCooler.appendChild(spanBadge);

      var tdCond = document.createElement("td");
      tdCond.textContent = condText;

      var tdAction = document.createElement("td");
      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-delete-row";
      delBtn.textContent = "Delete";
      delBtn.setAttribute("data-index", String(i));
      tdAction.appendChild(delBtn);

      tr.appendChild(tdTime);
      tr.appendChild(tdA);
      tr.appendChild(tdB);
      tr.appendChild(tdAdv);
      tr.appendChild(tdCooler);
      tr.appendChild(tdCond);
      tr.appendChild(tdAction);
      tbody.appendChild(tr);
    }
  }

  function updateWinnerBadge(coolerHouse, advantage) {
    dom.kpiWinnerPill.classList.remove("is-house-a", "is-tie");
    if (coolerHouse === "B") {
      dom.kpiWinnerPill.textContent = "House B Cooler";
      dom.kpiWinnerText.textContent = "Passive house is cooler by " + advantage.toFixed(1) + "°C";
    } else if (coolerHouse === "A") {
      dom.kpiWinnerPill.classList.add("is-house-a");
      dom.kpiWinnerPill.textContent = "House A Cooler";
      dom.kpiWinnerText.textContent = "Conventional house is cooler by " + Math.abs(advantage).toFixed(1) + "°C";
    } else {
      dom.kpiWinnerPill.classList.add("is-tie");
      dom.kpiWinnerPill.textContent = "Equal Temp";
      dom.kpiWinnerText.textContent = "Both houses are at the same temperature";
    }
  }

  function renderModelBreakdown(factors) {
    dom.modelBreakdown.innerHTML =
      '<div class="model-stat-box"><strong>SOLAR IRRADIANCE (' +
      factors.weatherLabel.toUpperCase() +
      ")</strong><span>Multiplier S = " +
      factors.solarFactor.toFixed(2) +
      " | Initial baseline: " +
      factors.startTemp.toFixed(1) +
      "°C</span></div>" +
      '<div class="model-stat-box"><strong>HOUSE A BALANCE</strong><span>Solar gain: +' +
      factors.solarGainA.toFixed(2) +
      "°C | Vent: " +
      factors.ventA.toFixed(2) +
      " | Eq: " +
      factors.eqA.toFixed(1) +
      "°C (τ=" +
      factors.tauA +
      "m)</span></div>" +
      '<div class="model-stat-box"><strong>HOUSE B BALANCE</strong><span>Solar gain: +' +
      factors.solarGainB.toFixed(2) +
      "°C | Evap cooling: -" +
      factors.evapCoolingB.toFixed(2) +
      "°C | Eq: " +
      factors.eqB.toFixed(1) +
      "°C (τ=" +
      factors.tauB +
      "m)</span></div>" +
      '<div class="model-stat-box"><strong>CHIMNEY + CROSS VENT</strong><span>Airflow factor: ' +
      factors.ventB.toFixed(2) +
      " (strong hot wind moves indoor air toward ambient)</span></div>";
  }

  function renderAll() {
    if (state.mode === "simulation") {
      var sim = Model.runSimulation(state.env);
      var f = sim.final;

      dom.kpiTempA.textContent = f.tempA.toFixed(1);
      dom.kpiTempB.textContent = f.tempB.toFixed(1);
      dom.kpiAdvantage.textContent = (f.advantage > 0 ? "+" : "") + f.advantage.toFixed(1);
      updateWinnerBadge(f.coolerHouse, f.advantage);

      dom.kpiAcReduction.textContent = String(f.acReductionPct);
      dom.kpiAcSub.textContent = f.acNote;

      dom.explanationText.textContent = Model.buildScientificExplanation({
        mode: "simulation",
        env: state.env,
        tempA: f.tempA,
        tempB: f.tempB,
        advantage: f.advantage,
        coolerHouse: f.coolerHouse
      });

      renderModelBreakdown(sim.factors);
      Diagrams.updateHouseDiagrams({ env: state.env, tempA: f.tempA, tempB: f.tempB });

      chart.setData({
        points: sim.series,
        showOutside: state.showOutside,
        mode: "simulation"
      });
    } else {
      renderReadingsTable();

      if (state.readings.length === 0) {
        dom.kpiTempA.textContent = "--.-";
        dom.kpiTempB.textContent = "--.-";
        dom.kpiAdvantage.textContent = "--.-";
        dom.kpiWinnerPill.classList.remove("is-house-a");
        dom.kpiWinnerPill.classList.add("is-tie");
        dom.kpiWinnerPill.textContent = "Awaiting Data";
        dom.kpiWinnerText.textContent = "Log thermometer readings in Mode 02 below";
        dom.kpiAcReduction.textContent = "--";
        dom.kpiAcSub.textContent = "Awaiting experimental evidence";

        dom.explanationText.textContent = Model.buildScientificExplanation({
          mode: "experimental",
          env: state.env,
          readingsCount: 0
        });

        Diagrams.updateHouseDiagrams({ env: state.env, tempA: null, tempB: null });
        chart.setData({ points: [], showOutside: state.showOutside, mode: "experimental" });
      } else {
        var latest = state.readings[state.readings.length - 1];
        var cmp = Model.computeCoolingAdvantage(latest.tempA, latest.tempB);
        var ac = Model.estimateAcReduction(latest.tempA, latest.tempB);

        dom.kpiTempA.textContent = latest.tempA.toFixed(1);
        dom.kpiTempB.textContent = latest.tempB.toFixed(1);
        dom.kpiAdvantage.textContent = (cmp.advantage > 0 ? "+" : "") + cmp.advantage.toFixed(1);
        updateWinnerBadge(cmp.coolerHouse, cmp.advantage);

        dom.kpiAcReduction.textContent = String(ac.pct);
        dom.kpiAcSub.textContent = ac.note;

        dom.explanationText.textContent = Model.buildScientificExplanation({
          mode: "experimental",
          env: state.env,
          tempA: latest.tempA,
          tempB: latest.tempB,
          advantage: cmp.advantage,
          coolerHouse: cmp.coolerHouse,
          readingsCount: state.readings.length
        });

        Diagrams.updateHouseDiagrams({
          env: state.env,
          tempA: latest.tempA,
          tempB: latest.tempB
        });

        var series = state.readings.map(function (r) {
          return {
            time: r.time,
            tempA: r.tempA,
            tempB: r.tempB,
            tempOut: r.tempOut,
            advantage: Model.computeCoolingAdvantage(r.tempA, r.tempB).advantage
          };
        });

        chart.setData({
          points: series,
          showOutside: state.showOutside,
          mode: "experimental"
        });
      }
    }
  }

  function handleAddReading(e) {
    e.preventDefault();
    dom.readingError.textContent = "";

    var timeVal = parseInt(dom.expTimeInput.value, 10);
    var tempA = parseFloat(dom.expTempAInput.value);
    var tempB = parseFloat(dom.expTempBInput.value);
    var note = dom.expNoteInput.value.trim();

    if (isNaN(timeVal) || timeVal < 0 || timeVal % 5 !== 0) {
      dom.readingError.textContent = "Please enter an interval time in 5-minute steps (e.g., 0, 5, 10, 15).";
      return;
    }
    if (isNaN(tempA) || isNaN(tempB)) {
      dom.readingError.textContent = "Please enter valid thermometer temperatures for both House A and House B.";
      return;
    }

    var entry = {
      time: timeVal,
      tempA: Math.round(tempA * 10) / 10,
      tempB: Math.round(tempB * 10) / 10,
      tempOut: state.env.tempOut,
      wind: state.env.wind,
      weather: state.env.weather,
      humidity: state.env.humidity,
      note: note
    };

    var existingIndex = -1;
    for (var i = 0; i < state.readings.length; i++) {
      if (state.readings[i].time === timeVal) {
        existingIndex = i;
        break;
      }
    }

    if (existingIndex >= 0) {
      state.readings[existingIndex] = entry;
      showToast("Updated experimental reading for t = " + timeVal + " min.");
    } else {
      state.readings.push(entry);
      state.readings.sort(function (a, b) {
        return a.time - b.time;
      });
      showToast("Recorded reading for t = " + timeVal + " min.");
    }

    dom.expTempAInput.value = "";
    dom.expTempBInput.value = "";
    dom.expNoteInput.value = "";
    dom.expTimeInput.value = String(getNextSuggestedInterval());
    renderAll();
  }

  function handleResetExperiment() {
    state.readings = [];
    state.env = Object.assign({}, DEFAULT_ENV);
    syncEnvInputsToDom();
    resetTimer();
    dom.readingError.textContent = "";
    dom.expTimeInput.value = "0";
    dom.expTempAInput.value = "";
    dom.expTempBInput.value = "";
    dom.expNoteInput.value = "";
    renderAll();
    showToast("Experiment reset: cleared logs, reset timer, restored defaults.");
  }

  function handleExportCsv() {
    if (state.readings.length === 0) {
      setMode("experimental");
      dom.readingError.textContent =
        "No experimental readings to export yet. Enter actual thermometer readings in Mode 02 first.";
      showToast("Log at least 1 experimental reading before exporting CSV.");
      return;
    }

    var csv = Model.formatReadingsCsv(state.readings);
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "thermosmart-experimental-results.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 500);
    showToast("Exported thermosmart-experimental-results.csv (" + state.readings.length + " rows).");
  }

  // Bind all controls
  syncPair(dom.tempNum, dom.tempRange, "tempOut", 10, 50, false);
  syncPair(dom.windNum, dom.windRange, "wind", 0, 50, false);
  syncPair(dom.humidityNum, dom.humidityRange, "humidity", 10, 100, true);
  syncPair(dom.durationNum, dom.durationRange, "duration", 5, 120, true);

  for (var w = 0; w < dom.weatherRadios.length; w++) {
    dom.weatherRadios[w].addEventListener("change", function (e) {
      state.env.weather = e.target.value;
      renderAll();
    });
  }

  for (var p = 0; p < dom.presetChips.length; p++) {
    dom.presetChips[p].addEventListener("click", function (e) {
      var preset = e.currentTarget.getAttribute("data-preset");
      if (preset === "peak-sun") {
        state.env = { tempOut: 36, wind: 10, weather: "sunny", humidity: 35, duration: 45 };
      } else if (preset === "humid-overcast") {
        state.env = { tempOut: 35, wind: 6, weather: "cloudy", humidity: 90, duration: 45 };
      } else if (preset === "hot-gale") {
        state.env = { tempOut: 38, wind: 35, weather: "partly_cloudy", humidity: 65, duration: 45 };
      }
      syncEnvInputsToDom();
      renderAll();
      showToast("Applied simulation preset conditions.");
    });
  }

  dom.btnModeSim.addEventListener("click", function () {
    setMode("simulation");
  });
  dom.btnModeExp.addEventListener("click", function () {
    setMode("experimental");
  });

  dom.btnTimerStart.addEventListener("click", startTimer);
  dom.btnTimerPause.addEventListener("click", pauseTimer);
  dom.btnTimerReset.addEventListener("click", function () {
    resetTimer();
    showToast("Chronometer reset to 00:00.");
  });
  dom.readingForm.addEventListener("submit", handleAddReading);

  dom.readingsTbody.addEventListener("click", function (e) {
    var btn = e.target.closest(".btn-delete-row");
    if (!btn) return;
    var idx = parseInt(btn.getAttribute("data-index"), 10);
    if (!isNaN(idx) && idx >= 0 && idx < state.readings.length) {
      state.readings.splice(idx, 1);
      dom.expTimeInput.value = String(getNextSuggestedInterval());
      renderAll();
      showToast("Deleted reading row.");
    }
  });

  dom.toggleOutsideLine.addEventListener("change", function () {
    state.showOutside = dom.toggleOutsideLine.checked;
    renderAll();
  });

  dom.btnResetExp.addEventListener("click", handleResetExperiment);
  dom.btnExportCsv.addEventListener("click", handleExportCsv);

  // Initial render
  syncEnvInputsToDom();
  updateTimerControls();
  setMode("simulation");
})();
