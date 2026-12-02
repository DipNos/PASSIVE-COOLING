(function (global) {
  "use strict";

  /**
   * 1. Temperature-Over-Time Multi-Series Telemetry Chart (Dark Charcoal Lab Canvas)
   */
  function ComparisonChart(canvas, tooltipEl, emptyOverlayEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.tooltipEl = tooltipEl;
    this.emptyOverlayEl = emptyOverlayEl;

    this.points = [];
    this.showOutside = true;
    this.mode = "simulation";
    this.hoverIndex = -1;
    this.pixelPoints = [];

    this._bindEvents();
  }

  ComparisonChart.prototype._bindEvents = function () {
    var self = this;

    window.addEventListener("resize", function () {
      self.render();
    });

    this.canvas.addEventListener("mousemove", function (e) {
      self._handlePointer(e.clientX, e.clientY);
    });

    this.canvas.addEventListener("touchstart", function (e) {
      if (e.touches && e.touches.length > 0) {
        self._handlePointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    this.canvas.addEventListener("mouseleave", function () {
      self.hoverIndex = -1;
      self.tooltipEl.classList.remove("is-visible");
      self.tooltipEl.setAttribute("aria-hidden", "true");
      self.render();
    });
  };

  ComparisonChart.prototype.setData = function (options) {
    this.points = options.points || [];
    this.showOutside = options.showOutside !== false;
    this.mode = options.mode || "simulation";
    this.hoverIndex = -1;
    this.tooltipEl.classList.remove("is-visible");

    if (this.points.length === 0) {
      this.emptyOverlayEl.classList.remove("is-hidden");
    } else {
      this.emptyOverlayEl.classList.add("is-hidden");
    }
    this.render();
  };

  ComparisonChart.prototype._handlePointer = function (clientX) {
    if (!this.pixelPoints.length) return;
    var rect = this.canvas.getBoundingClientRect();
    var x = clientX - rect.left;

    var nearestIdx = -1;
    var bestDist = Infinity;
    for (var i = 0; i < this.pixelPoints.length; i++) {
      var d = Math.abs(this.pixelPoints[i].x - x);
      if (d < bestDist) {
        bestDist = d;
        nearestIdx = i;
      }
    }

    if (nearestIdx !== -1 && bestDist < 48) {
      this.hoverIndex = nearestIdx;
      var pt = this.pixelPoints[nearestIdx];
      var data = this.points[nearestIdx];
      var advSign = data.advantage > 0 ? "+" : "";
      var tag = this.mode === "simulation" ? "SIM. EST" : "MEASURED";

      this.tooltipEl.innerHTML =
        "<div><strong>t = " + data.time + " min</strong> [" + tag + "]</div>" +
        '<div style="color:#F87171">House A: <strong>' + data.tempA.toFixed(1) + "°C</strong></div>" +
        '<div style="color:#60A5FA">House B: <strong>' + data.tempB.toFixed(1) + "°C</strong></div>" +
        '<div style="color:#4ADE80">Cooling Adv: <strong>' + advSign + data.advantage.toFixed(1) + "°C</strong></div>" +
        (this.showOutside && typeof data.tempOut === "number"
          ? '<div style="color:#CBD5E1">Outside: ' + data.tempOut.toFixed(1) + "°C</div>"
          : "");

      var clampedX = Math.max(92, Math.min(rect.width - 92, pt.x));
      var clampedY = Math.max(92, Math.min(pt.yA, pt.yB) - 10);
      this.tooltipEl.style.left = clampedX + "px";
      this.tooltipEl.style.top = clampedY + "px";
      this.tooltipEl.classList.add("is-visible");
      this.tooltipEl.setAttribute("aria-hidden", "false");
      this.render();
    } else {
      this.hoverIndex = -1;
      this.tooltipEl.classList.remove("is-visible");
      this.tooltipEl.setAttribute("aria-hidden", "true");
      this.render();
    }
  };

  ComparisonChart.prototype.render = function () {
    var canvas = this.canvas;
    var parent = canvas.parentElement;
    if (!parent) return;

    var width = parent.clientWidth || 640;
    var height = parent.clientHeight || 290;
    var dpr = window.devicePixelRatio || 1;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";

    var ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = "#101216";
    ctx.fillRect(0, 0, width, height);

    var pad = { top: 22, right: 22, bottom: 40, left: 50 };
    var plotW = Math.max(80, width - pad.left - pad.right);
    var plotH = Math.max(80, height - pad.top - pad.bottom);

    this.pixelPoints = [];

    if (this.points.length === 0) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) {
        var gy = pad.top + (plotH * g) / 4;
        ctx.beginPath();
        ctx.moveTo(pad.left, gy);
        ctx.lineTo(pad.left + plotW, gy);
        ctx.stroke();
      }
      return;
    }

    var allTemps = [];
    for (var i = 0; i < this.points.length; i++) {
      allTemps.push(this.points[i].tempA, this.points[i].tempB);
      if (this.showOutside && typeof this.points[i].tempOut === "number") {
        allTemps.push(this.points[i].tempOut);
      }
    }
    var minVal = Math.min.apply(null, allTemps);
    var maxVal = Math.max.apply(null, allTemps);
    var span = Math.max(4, maxVal - minVal);
    var yMin = Math.floor((minVal - span * 0.22) * 2) / 2;
    var yMax = Math.ceil((maxVal + span * 0.22) * 2) / 2;
    if (yMax - yMin < 4) yMax = yMin + 4;

    var minT = this.points[0].time;
    var maxT = this.points[this.points.length - 1].time;
    if (maxT === minT) maxT = minT + 5;

    function xFor(time) {
      return pad.left + ((time - minT) / (maxT - minT)) * plotW;
    }

    function yFor(temp) {
      return pad.top + plotH - ((temp - yMin) / (yMax - yMin)) * plotH;
    }

    var yTicks = 5;
    ctx.font = '600 11px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (var yt = 0; yt <= yTicks; yt++) {
      var val = yMin + ((yMax - yMin) * yt) / yTicks;
      var py = yFor(val);
      ctx.strokeStyle = yt === 0 ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + plotW, py);
      ctx.stroke();

      ctx.fillStyle = "#9CA3AF";
      ctx.fillText(val.toFixed(1) + "°", pad.left - 8, py);
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    var maxLabels = width < 500 ? 5 : 9;
    var stepEvery = Math.max(1, Math.ceil(this.points.length / maxLabels));

    for (var xi = 0; xi < this.points.length; xi++) {
      var ptData = this.points[xi];
      var px = xFor(ptData.time);
      this.pixelPoints.push({
        x: px,
        yA: yFor(ptData.tempA),
        yB: yFor(ptData.tempB),
        yOut: typeof ptData.tempOut === "number" ? yFor(ptData.tempOut) : null
      });

      if (xi % stepEvery === 0 || xi === this.points.length - 1) {
        ctx.strokeStyle = "rgba(255,255,255,0.05)";
        ctx.beginPath();
        ctx.moveTo(px, pad.top);
        ctx.lineTo(px, pad.top + plotH);
        ctx.stroke();

        ctx.fillStyle = "#9CA3AF";
        ctx.fillText(ptData.time + "m", px, pad.top + plotH + 8);
      }
    }

    ctx.fillStyle = "#6B7280";
    ctx.font = '600 10.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.fillText("EXPERIMENT ELAPSED TIME (MINUTES)", pad.left + plotW / 2, height - 13);

    // Shaded difference zone
    if (this.pixelPoints.length >= 2) {
      var gapGrad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
      gapGrad.addColorStop(0, "rgba(239, 68, 68, 0.14)");
      gapGrad.addColorStop(1, "rgba(59, 130, 246, 0.12)");
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(this.pixelPoints[0].x, this.pixelPoints[0].yA);
      for (var k = 1; k < this.pixelPoints.length; k++) {
        ctx.lineTo(this.pixelPoints[k].x, this.pixelPoints[k].yA);
      }
      for (var k2 = this.pixelPoints.length - 1; k2 >= 0; k2--) {
        ctx.lineTo(this.pixelPoints[k2].x, this.pixelPoints[k2].yB);
      }
      ctx.closePath();
      ctx.fillStyle = gapGrad;
      ctx.fill();
      ctx.restore();
    }

    // Outside air reference line
    if (this.showOutside && this.pixelPoints[0].yOut !== null) {
      ctx.save();
      ctx.strokeStyle = "#9CA3AF";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      for (var o = 0; o < this.pixelPoints.length; o++) {
        if (this.pixelPoints[o].yOut === null) continue;
        if (o === 0) ctx.moveTo(this.pixelPoints[o].x, this.pixelPoints[o].yOut);
        else ctx.lineTo(this.pixelPoints[o].x, this.pixelPoints[o].yOut);
      }
      ctx.stroke();
      ctx.restore();
    }

    var drawSeries = function (pts, key, color, glow) {
      if (pts.length >= 2) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.8;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.shadowColor = glow;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0][key]);
        for (var j = 1; j < pts.length; j++) {
          ctx.lineTo(pts[j].x, pts[j][key]);
        }
        ctx.stroke();
        ctx.restore();
      }
      for (var m = 0; m < pts.length; m++) {
        ctx.beginPath();
        ctx.arc(pts[m].x, pts[m][key], m === this.hoverIndex ? 6 : 3.8, 0, Math.PI * 2);
        ctx.fillStyle = "#101216";
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    }.bind(this);

    drawSeries(this.pixelPoints, "yA", "#EF4444", "rgba(239, 68, 68, 0.35)");
    drawSeries(this.pixelPoints, "yB", "#3B82F6", "rgba(59, 130, 246, 0.35)");

    if (this.hoverIndex >= 0 && this.pixelPoints[this.hoverIndex]) {
      var hp = this.pixelPoints[this.hoverIndex];
      ctx.save();
      ctx.strokeStyle = "rgba(34, 197, 94, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hp.x, pad.top);
      ctx.lineTo(hp.x, pad.top + plotH);
      ctx.stroke();
      ctx.restore();
    }
  };

  /**
   * 2. House A vs House B Snapshot Bar Comparison Chart
   */
  function SnapshotBarChart(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    this.data = null;
    var self = this;
    if (this.canvas) {
      window.addEventListener("resize", function () {
        self.render();
      });
    }
  }

  SnapshotBarChart.prototype.setData = function (data) {
    this.data = data;
    this.render();
  };

  SnapshotBarChart.prototype.render = function () {
    if (!this.canvas || !this.ctx) return;
    var parent = this.canvas.parentElement;
    var width = (parent && parent.clientWidth) || 340;
    var height = (parent && parent.clientHeight) || 290;
    var dpr = window.devicePixelRatio || 1;

    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.canvas.style.width = width + "px";
    this.canvas.style.height = height + "px";

    var ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#101216";
    ctx.fillRect(0, 0, width, height);

    var pad = { top: 26, right: 20, bottom: 48, left: 44 };
    var plotW = Math.max(80, width - pad.left - pad.right);
    var plotH = Math.max(80, height - pad.top - pad.bottom);

    if (!this.data || this.data.tempA == null || this.data.tempB == null) {
      ctx.fillStyle = "#9CA3AF";
      ctx.font = '600 12px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText("Awaiting Experimental Readings", width / 2, height / 2);
      return;
    }

    var bars = [
      { label: "Outside", val: this.data.tempOut, color: "#94A3B8", glow: "rgba(148,163,184,0.22)" },
      { label: "House A", val: this.data.tempA, color: "#EF4444", glow: "rgba(239,68,68,0.28)" },
      { label: "House B", val: this.data.tempB, color: "#3B82F6", glow: "rgba(59,130,246,0.28)" }
    ];

    var vals = bars.map(function (b) { return b.val; });
    var minV = Math.max(0, Math.floor(Math.min.apply(null, vals) - 8));
    var maxV = Math.ceil(Math.max.apply(null, vals) + 5);
    if (maxV - minV < 10) maxV = minV + 10;

    function yFor(v) {
      return pad.top + plotH - ((v - minV) / (maxV - minV)) * plotH;
    }

    ctx.font = '600 10.5px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (var i = 0; i <= 4; i++) {
      var tickVal = minV + ((maxV - minV) * i) / 4;
      var ty = yFor(tickVal);
      ctx.strokeStyle = i === 0 ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.07)";
      ctx.beginPath();
      ctx.moveTo(pad.left, ty);
      ctx.lineTo(pad.left + plotW, ty);
      ctx.stroke();
      ctx.fillStyle = "#9CA3AF";
      ctx.fillText(tickVal.toFixed(0) + "°", pad.left - 7, ty);
    }

    var slotW = plotW / bars.length;
    var barW = Math.min(58, slotW * 0.56);

    for (var j = 0; j < bars.length; j++) {
      var b = bars[j];
      var cx = pad.left + slotW * j + slotW / 2;
      var topY = yFor(b.val);
      var barH = Math.max(4, pad.top + plotH - topY);

      ctx.save();
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.glow;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(cx - barW / 2, topY, barW, barH, [5, 5, 0, 0]);
      } else {
        ctx.rect(cx - barW / 2, topY, barW, barH);
      }
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#F8FAFC";
      ctx.font = '700 12px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(b.val.toFixed(1) + "°C", cx, topY - 5);

      ctx.fillStyle = "#CBD5E1";
      ctx.font = '600 11px "Inter", system-ui, sans-serif';
      ctx.textBaseline = "top";
      ctx.fillText(b.label, cx, pad.top + plotH + 10);
    }
  };

  global.ThermoSmartChart = ComparisonChart;
  global.ThermoSmartBarChart = SnapshotBarChart;
})(window);
