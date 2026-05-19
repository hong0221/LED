const inputs = {
  cabinetCount: document.querySelector("#cabinetCount"),
  cabinetWidth: document.querySelector("#cabinetWidth"),
  cabinetDepth: document.querySelector("#cabinetDepth"),
  effectiveDepth: document.querySelector("#effectiveDepth"),
};

const angleButtons = Array.from(document.querySelectorAll(".angle-button"));

const outputs = {
  ledTotal: document.querySelector("#ledTotal"),
  projectionWidth: document.querySelector("#projectionWidth"),
  bowHeight: document.querySelector("#bowHeight"),
  centerRadius: document.querySelector("#centerRadius"),
  outerRadius: document.querySelector("#outerRadius"),
  innerRadius: document.querySelector("#innerRadius"),
  outerDiameter: document.querySelector("#outerDiameter"),
  innerDiameter: document.querySelector("#innerDiameter"),
  totalAngle: document.querySelector("#totalAngle"),
  innerArc: document.querySelector("#innerArc"),
  outerArc: document.querySelector("#outerArc"),
};

const warning = document.querySelector("#warning");
const canvas = document.querySelector("#preview");
const downloadPng = document.querySelector("#downloadPng");
const ctx = canvas.getContext("2d");

const settingsToggle = document.querySelector("#settingsToggle");
const settingsPanel = document.querySelector("#settingsPanel");
const drawingSettings = {
  theme: document.querySelector("#drawingTheme"),
  showFrame: document.querySelector("#showFrame"),
  showTitle: document.querySelector("#showTitle"),
  showTable: document.querySelector("#showTable"),
  showGuide: document.querySelector("#showGuide"),
  scale: document.querySelector("#drawingScale"),
  offsetX: document.querySelector("#drawingOffsetX"),
  offsetY: document.querySelector("#drawingOffsetY"),
  fontScale: document.querySelector("#drawingFontScale"),
};
const resetDrawing = document.querySelector("#resetDrawing");

let selectedAngle = 10;
let selectedCabinetAngle = 190;
let effectiveDepthTouched = false;
let dragTarget = null;
let lastPointer = null;
let hitRegions = {};
const freeAdjust = {
  titleX: 0,
  titleY: 0,
  tableX: 0,
  tableY: 0,
  layoutX: 0,
  layoutY: 0,
};

const factoryCalibration = {
  175: {
    ledTotal: 500,
    projectionWidth: 484.4,
    bowHeight: 53.7,
    outerArc: 500.2,
  },
  170: {
    ledTotal: 500,
    projectionWidth: 439.5,
    bowHeight: 102.5,
    outerArc: 500.6,
  },
};

let lastResult = null;

function getDrawingOptions() {
  const theme = drawingSettings.theme.value;
  return {
    theme,
    isCad: theme === "cad",
    showFrame: drawingSettings.showFrame.checked,
    showTitle: drawingSettings.showTitle.checked,
    showTable: drawingSettings.showTable.checked,
    showGuide: drawingSettings.showGuide.checked,
    scale: Number(drawingSettings.scale.value) / 100,
    offsetX: Number(drawingSettings.offsetX.value),
    offsetY: Number(drawingSettings.offsetY.value),
    fontScale: Number(drawingSettings.fontScale.value) / 100,
  };
}

function palette(options) {
  return options.isCad
    ? {
        bg: "#202827",
        frame: "#39ff14",
        accent: "#f7ea00",
        line: "#e8fff0",
        red: "#ff4747",
        tableFill: "rgba(0, 0, 0, 0.18)",
        guide: "rgba(57, 255, 20, 0.35)",
      }
    : {
        bg: "#ffffff",
        frame: "#0f766e",
        accent: "#172026",
        line: "#33434a",
        red: "#be123c",
        tableFill: "#f7faf9",
        guide: "rgba(15, 118, 110, 0.28)",
      };
}

function numberValue(element) {
  return Number.parseFloat(element.value);
}

function format(value, digits = 2) {
  if (!Number.isFinite(value)) return "-";
  return new Intl.NumberFormat("zh-Hant", {
    maximumFractionDigits: digits,
    minimumFractionDigits: value !== 0 && Math.abs(value) < 10 ? Math.min(2, digits) : 0,
  }).format(value);
}

function cm(value) {
  return `${format(value)} cm`;
}

function deg(value) {
  return `${format(value, 3)}\u00b0`;
}

function signedDeg(value) {
  return `${value > 0 ? "+" : ""}${deg(value)}`;
}

function calculate() {
  const count = Math.max(1, Math.round(numberValue(inputs.cabinetCount)));
  const width = numberValue(inputs.cabinetWidth);
  const depth = numberValue(inputs.cabinetDepth);
  const effectiveDepth = numberValue(inputs.effectiveDepth);
  const turnAngleDeg = selectedAngle;
  const turnAngleRad = (Math.abs(turnAngleDeg) * Math.PI) / 180;
  const totalAngleDeg = Math.max(0, count - 1) * turnAngleDeg;
  const chordRadius = width / (2 * Math.sin(turnAngleRad / 2));
  const ledTotal = count * width;
  const metrics = getDisplayMetrics({
    count,
    width,
    depth,
    turnAngleRad,
    totalAngleDeg,
    chordRadius,
    ledTotal,
    effectiveDepth,
    selectedCabinetAngle,
  });
  const messages = [];

  if (!Number.isFinite(turnAngleRad) || turnAngleRad <= 0) {
    messages.push("\u8acb\u9078\u64c7\u6b63\u78ba\u7684\u6bcf\u7247\u89d2\u5ea6\u3002");
  }

  if (metrics.innerRadius <= 0) {
    messages.push("\u5167\u534a\u5f91\u5c0f\u65bc\u6216\u7b49\u65bc 0\uff0c\u8acb\u964d\u4f4e\u539a\u5ea6\u6216\u8abf\u6574\u89d2\u5ea6\u3002");
  }

  if (Math.abs(totalAngleDeg) >= 360) {
    messages.push("\u7e3d\u89d2\u5ea6\u5df2\u9054\u6216\u8d85\u904e 360\u00b0\uff0c\u8acb\u78ba\u8a8d\u73fe\u5834\u914d\u7f6e\u3002");
  }

  outputs.ledTotal.textContent = cm(ledTotal);
  outputs.projectionWidth.textContent = cm(metrics.projectionWidth);
  outputs.bowHeight.textContent = cm(metrics.bowHeight);
  outputs.centerRadius.textContent = cm(chordRadius);
  outputs.outerRadius.textContent = cm(metrics.outerRadius);
  outputs.innerRadius.textContent = cm(metrics.innerRadius);
  outputs.outerDiameter.textContent = cm(metrics.outerDiameter);
  outputs.innerDiameter.textContent = cm(metrics.innerDiameter);
  outputs.outerArc.textContent = cm(metrics.outerArc);
  outputs.innerArc.textContent = cm(metrics.innerArc);
  outputs.totalAngle.textContent = signedDeg(totalAngleDeg);

  warning.hidden = messages.length === 0;
  warning.textContent = messages.join(" ");

  lastResult = {
    count,
    width,
    depth,
    effectiveDepth,
    ledTotal,
    projectionWidth: metrics.projectionWidth,
    bowHeight: metrics.bowHeight,
    innerArc: metrics.innerArc,
    outerArc: metrics.outerArc,
    innerDiameter: metrics.innerDiameter,
    outerDiameter: metrics.outerDiameter,
    selectedCabinetAngle,
    turnAngleDeg,
    turnAngleRad,
    totalAngleDeg,
    chordRadius,
    innerRadius: metrics.innerRadius,
    outerRadius: metrics.outerRadius,
    calibrationApplied: metrics.calibrationApplied,
  };
  drawPreview(lastResult);
}

function getDisplayMetrics(params) {
  const {
    count,
    width,
    depth,
    turnAngleRad,
    totalAngleDeg,
    chordRadius,
    ledTotal,
    effectiveDepth,
    selectedCabinetAngle,
  } = params;
  const absTotalRad = Math.abs(totalAngleDeg) * Math.PI / 180;
  const outerRadius = chordRadius + depth / 2;
  const innerRadius = outerRadius - effectiveDepth;
  const outerDiameter = outerRadius * 2;
  const innerDiameter = innerRadius * 2;
  const calibration = factoryCalibration[selectedCabinetAngle];

  if (calibration) {
    const scale = ledTotal / calibration.ledTotal;
    const outerArc = calibration.outerArc * scale;
    return {
      projectionWidth: getProjectionWidth(count, width, turnAngleRad),
      bowHeight: getBowHeight(chordRadius, count, turnAngleRad),
      outerArc,
      innerArc: outerArc * (innerRadius / outerRadius),
      innerRadius,
      outerRadius,
      innerDiameter,
      outerDiameter,
      calibrationApplied: true,
    };
  }

  const projectionWidth = getProjectionWidth(count, width, turnAngleRad);
  const bowHeight = getBowHeight(chordRadius, count, turnAngleRad);
  const outerArc = ledTotal * (outerRadius / chordRadius);
  const innerArc = ledTotal * (innerRadius / chordRadius);

  return {
    projectionWidth,
    bowHeight,
    outerArc,
    innerArc,
    innerRadius,
    outerRadius,
    innerDiameter,
    outerDiameter,
    calibrationApplied: false,
  };
}

function getProjectionWidth(count, width, turnAngleRad) {
  if (!Number.isFinite(turnAngleRad) || turnAngleRad <= 0) return count * width;
  return width * Math.sin(count * turnAngleRad / 2) / Math.sin(turnAngleRad / 2);
}

function getBowHeight(centerRadius, count, turnAngleRad) {
  if (!Number.isFinite(turnAngleRad) || turnAngleRad <= 0) return 0;
  return centerRadius * (1 - Math.cos(count * turnAngleRad / 2));
}

function drawPreview(result) {
  const options = getDrawingOptions();
  const colors = palette(options);
  hitRegions = {};
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);

  const w = rect.width;
  const h = rect.height;
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, w, h);

  if (!Number.isFinite(result.chordRadius) || result.chordRadius <= 0 || result.innerRadius <= 0) {
    ctx.fillStyle = "#be123c";
    ctx.font = "700 15px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("\u76ee\u524d\u8f38\u5165\u7121\u6cd5\u7e6a\u88fd", w / 2, h / 2);
    return;
  }

  if (options.showFrame) drawCadFrame(w, h, colors);
  if (options.showTitle) drawCadTitle(result, w, colors, options);
  drawCadArcLayout(result, w, h, colors, options);
}

function drawCadFrame(w, h, colors) {
  ctx.strokeStyle = colors.frame;
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = colors.guide;
  ctx.lineWidth = 1;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  ctx.strokeStyle = colors.red;
  ctx.lineWidth = 2;
  const mark = 28;
  [
    [6, 6, 6 + mark, 6, 6, 6, 6, 6 + mark],
    [w - 6, 6, w - 6 - mark, 6, w - 6, 6, w - 6, 6 + mark],
    [6, h - 6, 6 + mark, h - 6, 6, h - 6, 6, h - 6 - mark],
    [w - 6, h - 6, w - 6 - mark, h - 6, w - 6, h - 6, w - 6, h - 6 - mark],
  ].forEach(([x1, y1, x2, y2, x3, y3, x4, y4]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.moveTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.stroke();
  });
}

function drawCadTitle(result, w, colors, options) {
  ctx.fillStyle = colors.accent;
  ctx.font = `${800} ${Math.round(22 * options.fontScale)}px system-ui`;
  ctx.textAlign = "left";
  const x = 40 + freeAdjust.titleX;
  const y = 54 + freeAdjust.titleY;
  ctx.fillText("LED \u5f27\u5f62\u7bb1\u4f53\u6392\u5217\u793a\u610f\u56fe", x, y);

  ctx.fillStyle = colors.frame;
  ctx.font = `${700} ${Math.round(12 * options.fontScale)}px system-ui`;
  ctx.fillText(`LED\u603b\u957f ${cm(result.ledTotal)}    \u5355\u7247\u5f26\u957f ${cm(result.width)}    \u7bb1\u4f53\u5939\u89d2 ${deg(result.selectedCabinetAngle)}    \u603b\u8f6c\u89d2 ${signedDeg(result.totalAngleDeg)}`, x, y + 22);
  hitRegions.title = { x: x - 12, y: y - 34, width: Math.min(w - 50, 520), height: 62 };
}

function drawCadTitleBlock(result, w, h) {
  const green = "#39ff14";
  const yellow = "#f7ea00";
  const left = 32;
  const top = h - 136;
  const width = w - 64;
  const height = 104;

  ctx.strokeStyle = green;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(left, top, width, height);

  const columns = [0, 0.2, 0.43, 0.63, 0.78, 0.9, 1];
  columns.forEach((ratio) => {
    const x = left + width * ratio;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + height);
    ctx.stroke();
  });

  [0.34, 0.67].forEach((ratio) => {
    const y = top + height * ratio;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + width, y);
    ctx.stroke();
  });

  ctx.fillStyle = "#37e7e7";
  ctx.font = "900 22px system-ui";
  ctx.textAlign = "left";
  ctx.fillText("SboXD", left + 14, top + 32);

  ctx.fillStyle = green;
  ctx.font = "700 11px system-ui";
  ctx.fillText("\u5de5\u7a0b\u56fe\u6837 / Engineering drawing", left + 14, top + 55);
  ctx.fillText("\u56fe\u540d", left + width * 0.44, top + 24);
  ctx.fillText("\u5f27\u5f62\u7bb1\u4f53\u6392\u5217\u793a\u610f\u56fe", left + width * 0.44, top + 55);
  ctx.fillText("Scale", left + width * 0.64, top + 24);
  ctx.fillText("AUTO", left + width * 0.64, top + 55);
  ctx.fillText("Unit", left + width * 0.79, top + 24);
  ctx.fillText("cm", left + width * 0.79, top + 55);

  ctx.fillStyle = yellow;
  ctx.font = "900 13px system-ui";
  ctx.fillText(`LED\u603b\u957f ${cm(result.ledTotal)}`, left + width * 0.21, top + 28);
  ctx.fillText(`\u6295\u5f71\u5bbd ${cm(result.projectionWidth)}`, left + width * 0.21, top + 58);
  ctx.fillText(`\u5f13\u9ad8 ${cm(result.bowHeight)}`, left + width * 0.21, top + 88);
  ctx.fillText(`\u5916\u5f27 ${cm(result.outerArc)}  \u5185\u5f27 ${cm(result.innerArc)}`, left + width * 0.44, top + 88);
}

function drawCadDimensionTable(result, w, colors, options) {
  const rows = [
    ["LED\u603b\u957f", cm(result.ledTotal)],
    ["\u6295\u5f71\u5bbd", cm(result.projectionWidth)],
    ["\u5f13\u9ad8", cm(result.bowHeight)],
    ["\u4e2d\u5fc3R", cm(result.chordRadius)],
    ["\u5916\u534a\u5f84", cm(result.outerRadius)],
    ["\u5185\u534a\u5f84", cm(result.innerRadius)],
    ["\u5916\u5f84", cm(result.outerDiameter)],
    ["\u5185\u5f84", cm(result.innerDiameter)],
    ["\u5916\u5f27\u957f", cm(result.outerArc)],
    ["\u5185\u5f27\u957f", cm(result.innerArc)],
    ["\u603b\u8f6c\u89d2", signedDeg(result.totalAngleDeg)],
  ];
  const left = 40 + freeAdjust.tableX;
  const top = 96 + freeAdjust.tableY;
  const columns = w < 620 ? 2 : 5;
  const cellW = (w - 80) / columns;
  const cellH = 42;

  rows.forEach(([label, value], index) => {
    const x = left + (index % columns) * cellW;
    const y = top + Math.floor(index / columns) * cellH;
    ctx.fillStyle = colors.tableFill;
    ctx.strokeStyle = colors.frame;
    ctx.lineWidth = 1;
    ctx.fillRect(x, y, cellW, cellH);
    ctx.strokeRect(x, y, cellW, cellH);

    ctx.fillStyle = colors.frame;
    ctx.font = `${700} ${Math.round(11 * options.fontScale)}px system-ui`;
    ctx.textAlign = "center";
    ctx.fillText(label, x + cellW / 2, y + 17);

    ctx.fillStyle = colors.accent;
    ctx.font = `${900} ${Math.round(14 * options.fontScale)}px system-ui`;
    ctx.fillText(value, x + cellW / 2, y + 36);
  });
  hitRegions.table = {
    x: left,
    y: top,
    width: cellW * columns,
    height: cellH * Math.ceil(rows.length / columns),
  };
}

function drawCadArcLayout(result, w, h, colors, options) {
  if (options.showTable) drawCadDimensionTable(result, w, colors, options);

  const bendSign = result.totalAngleDeg >= 0 ? 1 : -1;
  const layout = buildChordLayout(result);
  const bounds = getLayoutBounds(layout);
  const drawingTop = h * 0.25;
  const drawingBottom = h - 48;
  const drawingHeight = Math.max(120, drawingBottom - drawingTop);
  const scale = Math.min((w * 0.78) / Math.max(bounds.width, 1), drawingHeight / Math.max(bounds.height, 1));
  const finalScale = scale * options.scale;
  const offsetX = w / 2 - ((bounds.minX + bounds.maxX) / 2) * finalScale + options.offsetX + freeAdjust.layoutX;
  const offsetY = drawingTop + drawingHeight / 2 - ((bounds.minY + bounds.maxY) / 2) * finalScale + options.offsetY + freeAdjust.layoutY;

  const project = (point) => ({
    x: offsetX + point.x * finalScale,
    y: offsetY + point.y * finalScale,
  });

  if (options.showGuide) drawConstructionArc(result, project, colors);

  const showLabels = result.count <= 24;
  layout.segments.forEach((segment, index) => {
    const fill = index % 2 === 0 ? "rgba(255, 255, 255, 0.10)" : "rgba(57, 255, 20, 0.11)";
    const corners = segment.corners.map(project);

    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    corners.slice(1).forEach((corner) => ctx.lineTo(corner.x, corner.y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 2;
    ctx.stroke();

    const p0 = project({ x: (segment.corners[0].x + segment.corners[3].x) / 2, y: (segment.corners[0].y + segment.corners[3].y) / 2 });
    const p1 = project({ x: (segment.corners[1].x + segment.corners[2].x) / 2, y: (segment.corners[1].y + segment.corners[2].y) / 2 });
    ctx.strokeStyle = colors.frame;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    [p0, p1].forEach((point) => {
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    if (showLabels) {
      const center = project(segment.center);
      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.rotate(segment.angle * bendSign);
      ctx.fillStyle = "#f7ea00";
      ctx.font = `${800} ${Math.round(9 * options.fontScale)}px system-ui`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(index + 1), 0, 0);
      ctx.restore();
    }
  });

  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  layout.facePoints.map(project).forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.stroke();

  drawDimensionText(result, colors, options);
  hitRegions.layout = {
    x: offsetX + bounds.minX * finalScale - 18,
    y: offsetY + bounds.minY * finalScale - 18,
    width: bounds.width * finalScale + 36,
    height: bounds.height * finalScale + 36,
  };
}

function buildChordLayout(result) {
  const sign = result.totalAngleDeg >= 0 ? 1 : -1;
  const startAngle = -((result.count - 1) * result.turnAngleRad) / 2;
  const points = [{ x: 0, y: 0 }];
  const segments = [];

  for (let i = 0; i < result.count; i += 1) {
    const angle = startAngle + i * result.turnAngleRad;
    const direction = { x: Math.cos(angle), y: sign * Math.sin(angle) };
    const normal = { x: -direction.y, y: direction.x };
    const a = points[points.length - 1];
    const b = { x: a.x + direction.x * result.width, y: a.y + direction.y * result.width };
    const innerOffset = -result.depth / 2;
    const outerOffset = result.depth / 2;
    const corners = [
      { x: a.x + normal.x * innerOffset, y: a.y + normal.y * innerOffset },
      { x: b.x + normal.x * innerOffset, y: b.y + normal.y * innerOffset },
      { x: b.x + normal.x * outerOffset, y: b.y + normal.y * outerOffset },
      { x: a.x + normal.x * outerOffset, y: a.y + normal.y * outerOffset },
    ];
    segments.push({
      angle,
      center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      corners,
    });
    points.push(b);
  }

  const minX = Math.min(...points.map((point) => point.x));
  const maxX = Math.max(...points.map((point) => point.x));
  const shiftX = -(minX + maxX) / 2;
  const facePoints = points.map((point) => ({ x: point.x + shiftX, y: point.y }));
  segments.forEach((segment) => {
    segment.center.x += shiftX;
    segment.corners.forEach((corner) => {
      corner.x += shiftX;
    });
  });

  return { facePoints, segments };
}

function getLayoutBounds(layout) {
  const points = [
    ...layout.facePoints,
    ...layout.segments.flatMap((segment) => segment.corners),
  ];
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
}

function drawConstructionArc(result, project, colors) {
  const radius = result.chordRadius;
  const count = result.count;
  const total = Math.max(0, count - 1) * result.turnAngleRad;
  const samples = [];
  for (let i = 0; i <= 80; i += 1) {
    const a = -total / 2 + (total * i) / 80;
    samples.push({ x: radius * Math.sin(a), y: -radius * Math.cos(a) + radius });
  }

  ctx.strokeStyle = colors.guide;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  samples.map(project).forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawDimensionText(result, colors, options) {
  ctx.fillStyle = colors.accent;
  ctx.font = `${800} ${Math.round(12 * options.fontScale)}px system-ui`;
  ctx.textAlign = "center";
  const rect = canvas.getBoundingClientRect();
  ctx.fillText(`R = chord / (2\u00d7sin(\u89d2\u5ea6/2)) = ${cm(result.chordRadius)}`, rect.width / 2, rect.width < 620 ? 236 : 168);
  ctx.fillText(result.calibrationApplied ? "\u5df2\u5957\u7528\u539f\u5ee0\u6821\u6b63\u8cc7\u6599\u6309\u6bd4\u4f8b\u7e2e\u653e" : "\u672a\u6709\u539f\u5ee0\u6821\u6b63\u6642\u4f7f\u7528\u5f26\u9577\u5e7e\u4f55\u4f30\u7b97", rect.width / 2, rect.width < 620 ? 252 : 184);

  ctx.fillStyle = colors.frame;
  ctx.font = `${700} ${Math.round(12 * options.fontScale)}px system-ui`;
  ctx.textAlign = "left";
  ctx.fillText(result.totalAngleDeg >= 0 ? "190/185\u00b0\uff1a\u5916\u5f2f\u65b9\u5411" : "175/170\u00b0\uff1a\u5185\u5f2f\u65b9\u5411", 40, rect.height - 32);
}

angleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedAngle = Number.parseFloat(button.dataset.angle);
    selectedCabinetAngle = Number.parseFloat(button.dataset.cabinetAngle);
    angleButtons.forEach((item) => item.classList.toggle("active", item === button));
    calculate();
  });
});

inputs.effectiveDepth.addEventListener("input", () => {
  effectiveDepthTouched = true;
  calculate();
});

inputs.cabinetDepth.addEventListener("input", () => {
  if (!effectiveDepthTouched) {
    inputs.effectiveDepth.value = inputs.cabinetDepth.value;
  }
  calculate();
});

[inputs.cabinetCount, inputs.cabinetWidth].forEach((input) => {
  input.addEventListener("input", calculate);
});

window.addEventListener("resize", calculate);

settingsToggle.addEventListener("click", () => {
  settingsPanel.hidden = !settingsPanel.hidden;
});

Object.values(drawingSettings).forEach((control) => {
  control.addEventListener("input", () => {
    if (lastResult) drawPreview(lastResult);
  });
  control.addEventListener("change", () => {
    if (lastResult) drawPreview(lastResult);
  });
});

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

function pointInRegion(point, region) {
  return region
    && point.x >= region.x
    && point.x <= region.x + region.width
    && point.y >= region.y
    && point.y <= region.y + region.height;
}

function pickRegion(point) {
  if (pointInRegion(point, hitRegions.title)) return "title";
  if (pointInRegion(point, hitRegions.table)) return "table";
  if (pointInRegion(point, hitRegions.layout)) return "layout";
  return "layout";
}

canvas.addEventListener("pointerdown", (event) => {
  if (!lastResult) return;
  dragTarget = pickRegion(pointerPosition(event));
  lastPointer = pointerPosition(event);
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (!dragTarget || !lastPointer || !lastResult) return;
  const point = pointerPosition(event);
  const dx = point.x - lastPointer.x;
  const dy = point.y - lastPointer.y;
  if (dragTarget === "title") {
    freeAdjust.titleX += dx;
    freeAdjust.titleY += dy;
  } else if (dragTarget === "table") {
    freeAdjust.tableX += dx;
    freeAdjust.tableY += dy;
  } else {
    freeAdjust.layoutX += dx;
    freeAdjust.layoutY += dy;
  }
  lastPointer = point;
  drawPreview(lastResult);
});

canvas.addEventListener("pointerup", (event) => {
  dragTarget = null;
  lastPointer = null;
  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
});

canvas.addEventListener("pointercancel", () => {
  dragTarget = null;
  lastPointer = null;
});

resetDrawing.addEventListener("click", () => {
  freeAdjust.titleX = 0;
  freeAdjust.titleY = 0;
  freeAdjust.tableX = 0;
  freeAdjust.tableY = 0;
  freeAdjust.layoutX = 0;
  freeAdjust.layoutY = 0;
  drawingSettings.scale.value = 100;
  drawingSettings.offsetX.value = 0;
  drawingSettings.offsetY.value = 0;
  drawingSettings.fontScale.value = 100;
  if (lastResult) drawPreview(lastResult);
});

downloadPng.addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = "led-arc-layout.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

calculate();
