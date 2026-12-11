(function () {
  "use strict";

  var cep = window.__adobe_cep__; // hanya ada di dalam panel CEP

  function evalJSX(script, cb) {
    if (!cep) {
      if (cb) cb("ERR:Panel harus dibuka dari dalam Adobe Illustrator.");
      return;
    }
    cep.evalScript(script, function (res) { if (cb) cb(res); });
  }

  // ------------------------------------------------------------------ Ikon
  var ICONS = {
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
    chevDown: '<path d="m6 9 6 6 6-6"/>',
    file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    arrows: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    ruler: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    list: '<line x1="10" x2="21" y1="6" y2="6"/><line x1="10" x2="21" y1="12" y2="12"/><line x1="10" x2="21" y1="18" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
    sliders: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
    magnet: '<path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15"/>',
    moveH: '<path d="M18 8 22 12 18 16"/><path d="M6 8 2 12 6 16"/><path d="M2 12h20"/>',
    moveV: '<path d="M8 6 12 2 16 6"/><path d="M8 18 12 22 16 18"/><path d="M12 2v20"/>'
  };

  function svg(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }

  function hydrateIcons(root) {
    var nodes = (root || document).querySelectorAll("i[data-icon]");
    for (var i = 0; i < nodes.length; i++) {
      if (!nodes[i].firstChild) nodes[i].innerHTML = svg(nodes[i].getAttribute("data-icon"));
    }
  }

  // ------------------------------------------------------------------ Data
  var UNIT_OPTIONS = ["mm", "cm", "in", "pt", "pica", "px"];
  var UNIT_FACTORS = { "mm": 72 / 25.4, "cm": 72 / 2.54, "in": 72, "pt": 1, "pica": 12, "px": 1 };

  var PERP_OPTIONS = [
    "Jangan diubah",
    "Rata Awal (Atas / Kiri)",
    "Rata Tengah",
    "Rata Akhir (Bawah / Kanan)"
  ];
  var PERP_MODES = ["none", "start", "center", "end"];

  var STORE_KEY = "tempelkanObjek.v1.settings";
  // Gap dan Jumlah Total SENGAJA tidak disimpan (seperti script asli).
  var PERSIST = ["modeArray", "isHorizontal", "growthPositive", "unitIndex", "scaleText",
                 "useSelectionOrder", "reverse", "perpIndex"];

  var state = {
    modeArray: false,
    isHorizontal: true,
    growthPositive: true,
    unitIndex: null,        // null = tebak dari satuan ruler dokumen saat pertama kali
    scaleText: "1",
    useSelectionOrder: false,
    reverse: false,
    perpIndex: 0,
    live: false,            // tidak disimpan: selalu mati saat panel dibuka
    gapText: "0",
    countText: "2"
  };

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      PERSIST.forEach(function (k) { if (s[k] !== undefined) state[k] = s[k]; });
    } catch (e) {}
  }

  function saveState() {
    try {
      var out = {};
      PERSIST.forEach(function (k) { out[k] = state[k]; });
      localStorage.setItem(STORE_KEY, JSON.stringify(out));
    } catch (e) {}
  }

  // -------------------------------------------------------------- Elemen
  function $(id) { return document.getElementById(id); }

  var elGap = $("gap"), elScale = $("scale"), elCount = $("count"),
      elLive = $("live"), elReverse = $("reverse"),
      elStatus = $("status"), elDocName = $("docName"), elDocSel = $("docSel"),
      elModeHint = $("modeHint"),
      secArray = $("secArray"), secOrder = $("secOrder"), secPerp = $("secPerp"),
      btnApply = $("btnApply"), btnCancel = $("btnCancel");

  // ----------------------------------------------------------- Segmented
  function Segmented(root, items, value, onChange) {
    this.root = root;
    this.items = items;
    this.value = value;
    this.onChange = onChange;
    this.render();
  }

  Segmented.prototype.render = function () {
    var self = this;
    this.root.className = "seg";
    this.root.innerHTML = "";
    this.items.forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "seg-item" + (it.value === self.value ? " on" : "");
      if (it.icon) {
        var ic = document.createElement("i");
        ic.setAttribute("data-icon", it.icon);
        b.appendChild(ic);
      }
      var t = document.createElement("span");
      t.textContent = it.label;
      b.appendChild(t);
      b.addEventListener("click", function () {
        if (self.value === it.value) return;
        self.value = it.value;
        self.render();
        self.onChange(it.value);
      });
      self.root.appendChild(b);
    });
    hydrateIcons(this.root);
  };

  Segmented.prototype.setValue = function (v) { this.value = v; this.render(); };
  Segmented.prototype.setItems = function (items) { this.items = items; this.render(); };

  // ------------------------------------------------------------- Dropdown
  var openDropdowns = [];

  function Dropdown(root, opts) {
    var self = this;
    this.root = root;
    this.items = opts.items || [];
    this.value = opts.value;
    this.placeholder = opts.placeholder || "";
    this.onChange = opts.onChange || function () {};

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dd-btn";
    this.label = document.createElement("span");
    this.label.className = "dd-label";
    var chev = document.createElement("i");
    chev.setAttribute("data-icon", "chevDown");
    btn.appendChild(this.label);
    btn.appendChild(chev);

    this.menu = document.createElement("div");
    this.menu.className = "dd-menu";

    root.appendChild(btn);
    root.appendChild(this.menu);
    hydrateIcons(root);

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (root.classList.contains("open")) self.close(); else self.open();
    });

    openDropdowns.push(this);
    this.render();
  }

  Dropdown.prototype.render = function () {
    var self = this;
    var current = null;
    this.menu.innerHTML = "";
    this.items.forEach(function (it) {
      var sel = it.value === self.value;
      if (sel) current = it;
      var row = document.createElement("div");
      row.className = "dd-item" + (sel ? " sel" : "");
      var t = document.createElement("span");
      t.className = "t";
      t.textContent = it.label;
      row.appendChild(t);
      if (sel) {
        var c = document.createElement("i");
        c.setAttribute("data-icon", "check");
        row.appendChild(c);
      }
      row.addEventListener("click", function (e) {
        e.stopPropagation();
        self.value = it.value;
        self.render();
        self.close();
        self.onChange(it.value);
      });
      self.menu.appendChild(row);
    });
    hydrateIcons(this.menu);
    this.label.textContent = current ? current.label : this.placeholder;
  };

  Dropdown.prototype.open = function () {
    openDropdowns.forEach(function (d) { if (d !== this) d.close(); }, this);
    this.root.classList.add("open");
    this.root.classList.remove("up");
    var r = this.root.getBoundingClientRect();
    var menuH = Math.min(this.menu.scrollHeight + 12, 232);
    var below = window.innerHeight - r.bottom;
    if (below < menuH + 8 && r.top > below) this.root.classList.add("up");
  };

  Dropdown.prototype.close = function () { this.root.classList.remove("open"); };
  Dropdown.prototype.setValue = function (v) { this.value = v; this.render(); };

  document.addEventListener("click", function () {
    openDropdowns.forEach(function (d) { d.close(); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") openDropdowns.forEach(function (d) { d.close(); });
  });

  // ------------------------------------------------------ Komponen panel
  var segMode = new Segmented($("segMode"), [
    { value: false, label: "Tempelkan", icon: "magnet" },
    { value: true, label: "Array", icon: "copy" }
  ], state.modeArray, function (v) {
    state.modeArray = v;
    saveState();
    updateModeVisibility();
    scheduleLive();
  });

  var segDir = new Segmented($("segDir"), [
    { value: true, label: "Horizontal", icon: "moveH" },
    { value: false, label: "Vertical", icon: "moveV" }
  ], state.isHorizontal, function (v) {
    state.isHorizontal = v;
    saveState();
    updateGrowthLabels();
    scheduleLive();
  });

  var segGrowth = new Segmented($("segGrowth"), [], state.growthPositive, function (v) {
    state.growthPositive = v;
    saveState();
    scheduleLive();
  });

  var segOrder = new Segmented($("segOrder"), [
    { value: false, label: "Posisi saat ini" },
    { value: true, label: "Urutan seleksi" }
  ], state.useSelectionOrder, function (v) {
    state.useSelectionOrder = v;
    saveState();
    scheduleLive();
  });

  var ddUnit = new Dropdown($("ddUnit"), {
    items: UNIT_OPTIONS.map(function (u, i) { return { value: i, label: u }; }),
    value: 0,
    onChange: function (v) {
      state.unitIndex = v;
      saveState();
      scheduleLive();
    }
  });

  var ddPerp = new Dropdown($("ddPerp"), {
    items: PERP_OPTIONS.map(function (t, i) { return { value: i, label: t }; }),
    value: 0,
    onChange: function (v) {
      state.perpIndex = v;
      saveState();
      scheduleLive();
    }
  });

  function updateGrowthLabels() {
    segGrowth.setItems(state.isHorizontal
      ? [{ value: true, label: "Ke Kanan" }, { value: false, label: "Ke Kiri" }]
      : [{ value: true, label: "Ke Bawah" }, { value: false, label: "Ke Atas" }]);
    segGrowth.setValue(state.growthPositive);
  }

  function updateModeVisibility() {
    secArray.classList.toggle("hidden", !state.modeArray);
    secOrder.classList.toggle("hidden", state.modeArray);
    secPerp.classList.toggle("hidden", state.modeArray);
    elModeHint.textContent = state.modeArray
      ? "Duplikat seluruh objek terpilih (sebagai satu grup) sebanyak Jumlah Total. Bisa dari 1 objek."
      : "Merapatkan objek yang sudah ada agar saling menempel. Butuh minimal 2 objek terpilih.";
  }

  // ---------------------------------------------------------------- Input
  function bindInput(input, key) {
    input.addEventListener("input", function () {
      state[key] = input.value;
      if (key === "scaleText") saveState();
      scheduleLive();
    });
  }
  bindInput(elGap, "gapText");
  bindInput(elScale, "scaleText");
  bindInput(elCount, "countText");

  elReverse.addEventListener("change", function () {
    state.reverse = elReverse.checked;
    saveState();
    scheduleLive();
  });

  function num(text, fallback) {
    var n = parseFloat(String(text).replace(",", "."));
    return isNaN(n) ? fallback : n;
  }

  function buildParams() {
    var gapRaw = num(state.gapText, 0);
    var scale = num(state.scaleText, 1);
    if (scale <= 0) scale = 1;
    var unit = UNIT_OPTIONS[state.unitIndex === null ? 0 : state.unitIndex];
    var gapPt = (gapRaw / scale) * UNIT_FACTORS[unit];

    var count = parseInt(String(state.countText).replace(",", "."), 10);
    if (isNaN(count) || count < 1) count = 1;

    return {
      modeArray: state.modeArray,
      isHorizontal: state.isHorizontal,
      growthPositive: state.growthPositive,
      gapPt: gapPt,
      useSelectionOrder: state.useSelectionOrder,
      reverse: state.reverse,
      perpMode: PERP_MODES[state.perpIndex] || "none",
      count: count
    };
  }

  // --------------------------------------------------------------- Status
  function setStatus(msg, kind) {
    if (!msg) { elStatus.className = "status hidden"; elStatus.textContent = ""; return; }
    elStatus.textContent = msg;
    elStatus.className = "status" + (kind ? " " + kind : "");
  }

  function showResult(res) {
    res = String(res || "");
    if (res.indexOf("OK:") === 0) setStatus(res.slice(3), "ok");
    else if (res.indexOf("ERR:") === 0) setStatus(res.slice(4), "err");
    else if (res.indexOf("INFO:") === 0) setStatus(res.slice(5), "");
    else if (res === "EvalScript error.") setStatus("Terjadi error pada script Illustrator.", "err");
    else setStatus(res, "");
    return res;
  }

  // ------------------------------------------------- Antrian pemanggilan
  // Semua panggilan ke Illustrator dijalankan berurutan; preview beruntun digabung.
  var queue = [], running = false, liveTimer = null;

  function setBusy(b) {
    btnApply.disabled = b;
    btnCancel.disabled = b;
  }

  function enqueue(kind, fn) {
    if (kind === "preview") {
      queue = queue.filter(function (q) { return q.kind !== "preview"; });
    }
    queue.push({ kind: kind, fn: fn });
    pump();
  }

  function pump() {
    if (running) return;
    var job = queue.shift();
    if (!job) return;
    running = true;
    setBusy(true);
    job.fn(function () {
      running = false;
      setBusy(false);
      pump();
    });
  }

  function runPreview() {
    clearTimeout(liveTimer);
    enqueue("preview", function (done) {
      evalJSX("kitarackPreview(" + JSON.stringify(JSON.stringify(buildParams())) + ")", function (res) {
        showResult(res);
        refreshDoc();
        done();
      });
    });
  }

  function runApply() {
    clearTimeout(liveTimer);
    enqueue("apply", function (done) {
      evalJSX("kitarackApply(" + JSON.stringify(JSON.stringify(buildParams())) + ")", function (res) {
        showResult(res);
        // Hasil sudah dikomit: matikan Live Preview agar tidak memproses ulang hasilnya
        if (String(res).indexOf("ERR:") !== 0) {
          state.live = false;
          elLive.checked = false;
        }
        refreshDoc();
        done();
      });
    });
  }

  function runCancel() {
    clearTimeout(liveTimer);
    enqueue("cancel", function (done) {
      evalJSX("kitarackCancel()", function (res) {
        showResult(res);
        refreshDoc();
        done();
      });
    });
  }

  function scheduleLive() {
    if (!state.live) return;
    clearTimeout(liveTimer);
    liveTimer = setTimeout(runPreview, 300);
  }

  btnApply.addEventListener("click", runApply);
  btnCancel.addEventListener("click", runCancel);

  elLive.addEventListener("change", function () {
    state.live = elLive.checked;
    if (state.live) runPreview(); else runCancel();
  });

  // ---------------------------------------------------------- Info dokumen
  function refreshDoc() {
    evalJSX("kitarackInfo()", function (res) {
      res = String(res || "");
      if (res === "EvalScript error." || res === "undefined") {
        elDocName.textContent = "–";
        elDocSel.textContent = "";
        return;
      }
      var parts = res.split("||");
      elDocName.textContent = parts[0] || "Tidak ada dokumen";
      elDocName.title = parts[0] || "";
      elDocSel.textContent = parts[1] || "";

      // Pertama kali (belum ada satuan tersimpan): ikuti satuan ruler dokumen
      if (state.unitIndex === null && parts[2] !== undefined && app_hasDoc(parts[0])) {
        var u = parseInt(parts[2], 10);
        if (!isNaN(u) && u >= 0 && u < UNIT_OPTIONS.length) {
          state.unitIndex = u;
          ddUnit.setValue(u);
          saveState();
        }
      }
    });
  }

  function app_hasDoc(name) { return !!name; }

  $("btnRefresh").addEventListener("click", refreshDoc);
  window.addEventListener("focus", refreshDoc);
  setInterval(function () { if (!running && queue.length === 0) refreshDoc(); }, 2000);

  // ------------------------------------------------------------------ Init
  loadState();
  elGap.value = state.gapText;
  elScale.value = state.scaleText;
  elCount.value = state.countText;
  elReverse.checked = !!state.reverse;
  elLive.checked = false;
  ddUnit.setValue(state.unitIndex === null ? 0 : state.unitIndex);
  ddPerp.setValue(state.perpIndex);
  segMode.setValue(state.modeArray);
  segDir.setValue(state.isHorizontal);
  segOrder.setValue(state.useSelectionOrder);
  updateGrowthLabels();
  updateModeVisibility();
  hydrateIcons();
  refreshDoc();
})();
