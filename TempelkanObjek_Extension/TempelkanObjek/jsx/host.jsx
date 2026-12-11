// Tempelkan Objek - ExtendScript host (Illustrator)
// Port dari Tempelkan-Objek-v5.jsx. State sesi preview disimpan di variabel global KT
// (engine ExtendScript di panel CEP bersifat persisten antar pemanggilan).

var KT = {
    items: null,       // objek yang dikunci untuk sesi preview
    deltas: [],        // mode Tempelkan: perpindahan yang sedang di-preview
    arrayItems: [],    // mode Array: duplikat yang sedang di-preview
    docName: ""
};

// ------------------------------------------------------------------ Util
function kt_getSel(doc) {
    try {
        var sel = doc.selection;
        if (sel && typeof sel.length === "number" && sel.length > 0 && sel[0] && sel[0].typename && sel[0].typename !== "TextRange") {
            return sel;
        }
    } catch (e) {}
    return [];
}

function kt_copy(arr) {
    var out = [];
    for (var i = 0; i < arr.length; i++) out.push(arr[i]);
    return out;
}

function kt_round1(v) { return Math.round(v * 10) / 10; }

function kt_unitIndex(doc) {
    try {
        var ru = doc.rulerUnits;
        if (ru === RulerUnits.Millimeters) return 0;
        if (ru === RulerUnits.Centimeters) return 1;
        if (ru === RulerUnits.Inches) return 2;
        if (ru === RulerUnits.Points) return 3;
        if (ru === RulerUnits.Picas) return 4;
        if (typeof RulerUnits.Pixels !== "undefined" && ru === RulerUnits.Pixels) return 5;
    } catch (e) {}
    return 0;
}

// ------------------------------------------------------ Logika mode Tempelkan
function kt_sortedItems(items, isHorizontal, growthPositive, useSelectionOrder, reverse) {
    var arr = kt_copy(items);

    if (!useSelectionOrder) {
        if (isHorizontal) {
            if (growthPositive) {
                arr.sort(function (a, b) { return a.visibleBounds[0] - b.visibleBounds[0]; });
            } else {
                arr.sort(function (a, b) { return b.visibleBounds[2] - a.visibleBounds[2]; });
            }
        } else {
            if (growthPositive) {
                arr.sort(function (a, b) { return b.visibleBounds[1] - a.visibleBounds[1]; });
            } else {
                arr.sort(function (a, b) { return a.visibleBounds[1] - b.visibleBounds[1]; });
            }
        }
    }

    if (reverse) arr.reverse();
    return arr;
}

// Mengembalikan array delta [{item, dx, dy}] yang benar-benar diterapkan
function kt_applySnap(doc, selectedItems, p) {
    var isHorizontal = p.isHorizontal, growthPositive = p.growthPositive, gapPt = p.gapPt, perpMode = p.perpMode;
    var items = kt_sortedItems(selectedItems, isHorizontal, growthPositive, p.useSelectionOrder, p.reverse);
    var deltas = [];
    if (items.length < 2) return deltas;

    var refBounds = items[0].visibleBounds; // objek acuan, tidak bergerak

    for (var j = 1; j < items.length; j++) {
        var prev = items[j - 1];
        var curr = items[j];
        var prevBounds = prev.visibleBounds;
        var currBounds = curr.visibleBounds;

        var dx = 0, dy = 0;

        if (isHorizontal) {
            if (growthPositive) {
                dx = (prevBounds[2] + gapPt) - currBounds[0];
            } else {
                dx = (prevBounds[0] - gapPt) - currBounds[2];
            }

            if (perpMode === "start") {
                dy = refBounds[1] - currBounds[1];
            } else if (perpMode === "center") {
                dy = ((refBounds[1] + refBounds[3]) / 2) - ((currBounds[1] + currBounds[3]) / 2);
            } else if (perpMode === "end") {
                dy = refBounds[3] - currBounds[3];
            }
        } else {
            if (growthPositive) {
                dy = (prevBounds[3] - gapPt) - currBounds[1];
            } else {
                dy = (prevBounds[1] + gapPt) - currBounds[3];
            }

            if (perpMode === "start") {
                dx = refBounds[0] - currBounds[0];
            } else if (perpMode === "center") {
                dx = ((refBounds[0] + refBounds[2]) / 2) - ((currBounds[0] + currBounds[2]) / 2);
            } else if (perpMode === "end") {
                dx = refBounds[2] - currBounds[2];
            }
        }

        if (dx !== 0 || dy !== 0) {
            curr.translate(dx, dy);
            deltas.push({ item: curr, dx: dx, dy: dy });
        }
    }

    doc.selection = items;
    return deltas;
}

// Membatalkan deltas secara persis (tanpa app.undo -> tidak ada drift)
function kt_revertDeltas(deltas) {
    for (var k = deltas.length - 1; k >= 0; k--) {
        try { deltas[k].item.translate(-deltas[k].dx, -deltas[k].dy); } catch (e) {}
    }
}

// ----------------------------------------------- Logika mode Duplikat Array
function kt_applyArray(doc, selectedItems, p) {
    var newItems = [];
    var count = p.count;
    if (count < 2 || selectedItems.length < 1) return newItems;

    var minL = Infinity, maxR = -Infinity, minB = Infinity, maxT = -Infinity;
    for (var i = 0; i < selectedItems.length; i++) {
        var b = selectedItems[i].visibleBounds; // [L, T, R, B]
        if (b[0] < minL) minL = b[0];
        if (b[2] > maxR) maxR = b[2];
        if (b[3] < minB) minB = b[3];
        if (b[1] > maxT) maxT = b[1];
    }
    var groupWidth = maxR - minL;
    var groupHeight = maxT - minB;

    var stepX = 0, stepY = 0;
    if (p.isHorizontal) {
        stepX = p.growthPositive ? (groupWidth + p.gapPt) : -(groupWidth + p.gapPt);
    } else {
        stepY = p.growthPositive ? -(groupHeight + p.gapPt) : (groupHeight + p.gapPt);
    }

    for (var k = 1; k < count; k++) {
        for (var m = 0; m < selectedItems.length; m++) {
            var dup = selectedItems[m].duplicate();
            dup.translate(stepX * k, stepY * k);
            newItems.push(dup);
        }
    }

    doc.selection = selectedItems.concat(newItems);
    return newItems;
}

function kt_removeItems(items) {
    for (var k = items.length - 1; k >= 0; k--) {
        try { items[k].remove(); } catch (e) {}
    }
}

// ----------------------------------------------------------- Sesi preview
// Membatalkan preview yang sedang tampil (objek tetap terkunci di KT.items)
function kt_clear(doc) {
    if (KT.deltas.length > 0) {
        kt_revertDeltas(KT.deltas);
        KT.deltas = [];
    }
    if (KT.arrayItems.length > 0) {
        kt_removeItems(KT.arrayItems);
        KT.arrayItems = [];
    }
    if (doc && KT.items) {
        try { doc.selection = KT.items; } catch (e) {}
    }
}

function kt_reset() {
    KT.items = null;
    KT.deltas = [];
    KT.arrayItems = [];
    KT.docName = "";
}

// Menyiapkan sesi. Mengembalikan "" jika siap, atau teks error.
function kt_prepare(doc, p) {
    if (KT.items && KT.docName !== doc.name) {
        try { kt_clear(null); } catch (e) {}
        kt_reset();
    } else if (KT.items) {
        kt_clear(doc);
    }

    var existed = !!KT.items;
    if (!existed) {
        var sel = kt_getSel(doc);
        if (sel.length < 1) {
            return "Pilih minimal 1 objek terlebih dahulu.";
        }
        KT.items = kt_copy(sel);
        KT.docName = doc.name;
    }

    if (!p.modeArray && KT.items.length < 2) {
        if (!existed) kt_reset();
        return "Mode Tempelkan butuh minimal 2 objek terpilih.";
    }
    return "";
}

function kt_err(err) {
    try { kt_reset(); } catch (e) {}
    return "ERR:" + err.message + (err.line ? " (baris " + err.line + ")" : "");
}

// ------------------------------------------------------- API untuk panel
// "namaDokumen||status||indeksSatuan||jumlahObjekSesi"
function kitarackInfo() {
    try {
        if (app.documents.length === 0) return "||Tidak ada dokumen terbuka||0||0";
        var doc = app.activeDocument;
        var name = String(doc.name).replace(/\|\|/g, "|");
        var unit = kt_unitIndex(doc);

        if (KT.items) {
            return name + "||Sesi preview \u00B7 " + KT.items.length + " objek terkunci||" + unit + "||" + KT.items.length;
        }

        var sel = kt_getSel(doc);
        if (sel.length === 0) return name + "||Belum ada seleksi||" + unit + "||0";

        var b = sel[0].visibleBounds;
        var l = b[0], t = b[1], r = b[2], bt = b[3];
        for (var s = 1; s < sel.length; s++) {
            var sb = sel[s].visibleBounds;
            l = Math.min(l, sb[0]); t = Math.max(t, sb[1]);
            r = Math.max(r, sb[2]); bt = Math.min(bt, sb[3]);
        }
        var MM = 72 / 25.4;
        return name + "||" + sel.length + " objek terpilih \u00B7 " + kt_round1((r - l) / MM) + " \u00D7 " + kt_round1((t - bt) / MM) + " mm||" + unit + "||0";
    } catch (e) {
        return "||Tidak bisa membaca dokumen||0||0";
    }
}

function kitarackPreview(jsonStr) {
    try {
        if (app.documents.length === 0) return "ERR:Tidak ada dokumen yang terbuka.";
        var doc = app.activeDocument;
        var p = eval("(" + jsonStr + ")");

        var problem = kt_prepare(doc, p);
        if (problem !== "") return "ERR:" + problem;

        var msg;
        if (p.modeArray) {
            KT.arrayItems = kt_applyArray(doc, KT.items, p);
            msg = KT.arrayItems.length === 0
                ? "Preview: Jumlah Total masih 1, belum ada duplikat."
                : "Preview: " + KT.arrayItems.length + " objek duplikat.";
        } else {
            KT.deltas = kt_applySnap(doc, KT.items, p);
            msg = KT.deltas.length === 0
                ? "Preview: objek sudah dalam posisi menempel."
                : "Preview: " + KT.deltas.length + " objek digeser.";
        }
        app.redraw();
        return "OK:" + msg;
    } catch (err) {
        return kt_err(err);
    }
}

function kitarackApply(jsonStr) {
    try {
        if (app.documents.length === 0) return "ERR:Tidak ada dokumen yang terbuka.";
        var doc = app.activeDocument;
        var p = eval("(" + jsonStr + ")");

        var problem = kt_prepare(doc, p);
        if (problem !== "") return "ERR:" + problem;

        var msg;
        if (p.modeArray) {
            var newItems = kt_applyArray(doc, KT.items, p);
            app.redraw();
            kt_reset(); // hasil dikomit, sesi selesai
            msg = newItems.length === 0
                ? "INFO:Jumlah Total masih 1 (atau kurang) \u2014 tidak ada duplikat yang dibuat."
                : "OK:Selesai! " + newItems.length + " objek baru dibuat (total " + p.count + " salinan array).";
        } else {
            var deltas = kt_applySnap(doc, KT.items, p);
            var total = KT.items.length;
            app.redraw();
            kt_reset();
            msg = deltas.length === 0
                ? "INFO:Objek sudah dalam posisi menempel \u2014 tidak ada perubahan."
                : "OK:Selesai! " + total + " objek telah ditempelkan sesuai bounding box.";
        }
        return msg;
    } catch (err) {
        return kt_err(err);
    }
}

function kitarackCancel() {
    try {
        if (!KT.items) return "INFO:Tidak ada preview yang aktif.";
        var doc = null;
        try { if (app.documents.length > 0 && app.activeDocument.name === KT.docName) doc = app.activeDocument; } catch (e) {}
        kt_clear(doc);
        kt_reset();
        try { app.redraw(); } catch (e2) {}
        return "OK:Preview dibatalkan.";
    } catch (err) {
        return kt_err(err);
    }
}
