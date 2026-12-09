(function () {
  var KEY = "amanah-v2", PR = ["Subuh", "Zuhur", "Asar", "Magrib", "Isya"], $ = function (i) { return document.getElementById(i) };
  var AS = [["kuliah", "Kuliah"], ["ibadah", "Ibadah"], ["istirahat", "Istirahat"], ["lain", "Tanggung jawab lain"]];
  var T0 = document.title;
  function p2(n) { return (n < 10 ? "0" : "") + n }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e }
  function dk(d) { d = d || new Date(); return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()) }
  function hm(m) { return p2(Math.floor(m / 60) % 24) + ":" + p2(m % 60) }
  function fdue(ms) { var d = new Date(ms); return ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"][d.getDay()] + " " + d.getDate() + "/" + (d.getMonth() + 1) + " " + hm(d.getHours() * 60 + d.getMinutes()) }
  function loc(ms) { var d = new Date(ms); return dk(d) + "T" + p2(d.getHours()) + ":" + p2(d.getMinutes()) }
  function load() {
    var s = null; try { s = JSON.parse(localStorage.getItem(KEY)) } catch (e) { }
    if (!s || !s.tasks) {
      var n = Date.now(), H = 36e5; s = {
        tasks: [
          { id: 1, t: "Tugas Statistika", due: n + 6 * H, dur: 90, left: 90 },
          { id: 2, t: "Laporan praktikum", due: n + 50 * H, dur: 150, left: 150 },
          { id: 3, t: "Makalah Etika Profesi", due: n + 120 * H, dur: 240, left: 240 }],
        pr: { Subuh: "04:45", Zuhur: "12:00", Asar: "15:15", Magrib: "18:00", Isya: "19:15" },
        foc: 45, brk: 10, late: false, refl: {}, seq: 3, fired: {}
      }
    }
    return s
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { } }
  var tm; function toast(m) { $("toast").textContent = m; clearTimeout(tm); tm = setTimeout(function () { $("toast").textContent = "" }, 5000) }

  function info(t) {
    var h = (t.due - Date.now()) / 36e5, r = h <= 0 ? -1 : (h * 0.4) / (t.left / 60);
    return { h: h, r: r, lv: h <= 0 ? "Terlambat" : r < 1.5 ? "Mendesak" : r < 3 ? "Segera" : "Aman" }
  }
  function ranked() { return S.tasks.filter(function (t) { return t.left > 0 }).map(function (t) { return { t: t, i: info(t) } }).sort(function (a, b) { return a.i.r - b.i.r || a.t.due - b.t.due }) }

  function buildPlan() {
    var now = new Date(), cur = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 5) * 5, end = S.late ? 23 * 60 + 30 : 22 * 60, fx = [];
    PR.forEach(function (n) { var v = S.pr[n]; if (v) { var a = v.split(":"), m = +a[0] * 60 + (+a[1]); if (m + 20 > cur && m < end) fx.push({ s: m, e: m + 20, n: n }) } });
    fx.sort(function (a, b) { return a.s - b.s });
    var q = ranked().map(function (x) { return { t: x.t, left: x.t.left } }), out = [], alloc = {}, ses = 0, g = 0;
    while (cur < end && g++ < 80) {
      var f = fx.filter(function (z) { return z.e > cur })[0];
      if (f && f.s <= cur) { out.push({ s: cur, e: f.e, k: "salat", x: "Salat " + f.n }); cur = f.e; continue }
      var stop = f ? f.s : end, gap = stop - cur, it = q.filter(function (z) { return z.left > 0 })[0];
      if (!it) { out.push({ s: cur, e: stop, k: "bebas", x: "Waktu bebas dan istirahat" }); cur = stop; continue }
      if (gap < 20) { out.push({ s: cur, e: stop, k: "jeda", x: "Jeda" }); cur = stop; continue }
      var len = Math.min(S.foc, it.left, gap);
      out.push({ s: cur, e: cur + len, k: "belajar", x: it.t.t }); alloc[it.t.id] = (alloc[it.t.id] || 0) + len; it.left -= len; cur += len; ses++;
      var b = ses % 3 === 0 ? 20 : S.brk;
      if (stop - cur >= b + 15 && q.some(function (z) { return z.left > 0 })) { out.push({ s: cur, e: cur + b, k: "jeda", x: ses % 3 === 0 ? "Jeda panjang" : "Jeda" }); cur += b }
    }
    return { items: out, alloc: alloc, q: q, end: end }
  }

  function renderTasks(pl) {
    var u = $("tl"); u.innerHTML = ""; var r = ranked();
    if (!r.length) u.appendChild(el("p", "note", "Tidak ada tugas aktif. Tambahkan satu atau nikmati waktu luangmu."));
    r.forEach(function (x, n) {
      var t = x.t, i = el("li", "ti"), top = el("div", "top");
      top.appendChild(el("b", "", (n + 1) + ". " + t.t)); top.appendChild(el("span", "bd " + x.i.lv, x.i.lv)); i.appendChild(top);
      var a = pl.alloc[t.id];
      i.appendChild(el("small", "", "Tenggat " + fdue(t.due) + " · sisa " + t.left + " dari " + t.dur + " menit" + (a ? " · saran hari ini: " + a + " menit" : "")));
      var ac = el("div", "ac"), d = el("button", "chip sm", "Selesai"), x2 = el("button", "chip sm", "Hapus");
      d.type = "button"; x2.type = "button";
      d.onclick = function () { t.left = 0; save(); toast("Alhamdulillah, satu amanah tertunaikan."); render() };
      x2.onclick = function () { S.tasks = S.tasks.filter(function (z) { return z.id !== t.id }); save(); render() };
      ac.appendChild(d); ac.appendChild(x2); i.appendChild(ac); u.appendChild(i)
    })
  }

  function renderPlan(pl) {
    var u = $("plan"); u.innerHTML = "";
    pl.items.forEach(function (z) { var i = el("li", z.k); i.appendChild(el("b", "", hm(z.s) + "–" + hm(z.e))); i.appendChild(el("span", "", z.x)); u.appendChild(i) });
    var tot = 0, rest = 0, k; for (k in pl.alloc) tot += pl.alloc[k];
    pl.q.forEach(function (z) { if (z.left > 0) rest += z.left });
    $("psum").textContent = pl.items.length ? "Agenda sampai " + hm(pl.end) + ": " + tot + " menit belajar terjadwal" + (rest ? ", sisa " + rest + " menit dilanjutkan hari berikutnya." : ".") : "Sudah malam. Waktunya istirahat; agenda disusun lagi besok pagi."
  }

  function opt(r, l, fn) { var b = el("button", "chip sm", l); b.type = "button"; b.onclick = function () { fn(); save(); toast("Agenda disusun ulang."); render() }; r.appendChild(b) }
  function renderAdapt() {
    var box = $("adapt"); box.innerHTML = "";
    var bad = ranked().filter(function (x) { return x.i.r < 1 });
    if (!bad.length) { box.hidden = true; return }
    box.hidden = false;
    bad.forEach(function (x) {
      var t = x.t, r = el("div", "row");
      box.appendChild(el("p", "at", (x.i.h <= 0 ? "Terlambat: " : "Waktu sangat ketat: ") + t.t + " (sisa " + t.left + " menit, tenggat " + fdue(t.due) + ")"));
      if (!S.late) opt(r, "Tambah sesi malam (sampai 23:30)", function () { S.late = true });
      opt(r, "Kerjakan intinya dulu (cakupan −30%)", function () { t.left = Math.max(15, Math.round(t.left * 0.7 / 15) * 15) });
      opt(r, "Sudah dapat perpanjangan +1 hari", function () { t.due = Math.max(t.due, Date.now()) + 864e5 });
      box.appendChild(r)
    });
    box.appendChild(el("p", "note", "Tidak ada pilihan yang wajib. Pilih yang paling masuk akal dan tetap sisakan tidur yang cukup."))
  }

  function fillSel() {
    var s = $("ft"), v = s.value; s.innerHTML = "";
    ranked().forEach(function (x) { var o = el("option", "", x.t.t); o.value = x.t.id; s.appendChild(o) }); if (v) s.value = v
  }

  var T = { m: "f", run: false, end: 0, rem: S.foc * 60, cy: 0 };
  function clock() {
    $("clk").textContent = p2(Math.floor(T.rem / 60)) + ":" + p2(T.rem % 60); $("ph").textContent = T.m === "f" ? "Fokus" : "Jeda";
    $("go").textContent = T.run ? "Berjalan…" : "Mulai"; $("cy").textContent = "Sesi fokus selesai hari ini: " + T.cy
  }
  function pauseT() { if (T.run) { T.rem = Math.max(0, Math.ceil((T.end - Date.now()) / 1000)); T.run = false } document.title = T0; clock() }
  $("go").onclick = function () { if (!T.run) { T.end = Date.now() + T.rem * 1000; T.run = true } clock() };
  $("ps").onclick = pauseT;
  $("rs").onclick = function () { T.run = false; T.m = "f"; T.rem = S.foc * 60; document.title = T0; clock() };
  $("fl").onchange = function () { S.foc = +$("fl").value; if (!T.run && T.m === "f") T.rem = S.foc * 60; save(); render() };
  $("fb").onchange = function () { S.brk = +$("fb").value; save(); render() };
  setInterval(function () {
    if (!T.run) return;
    T.rem = Math.max(0, Math.ceil((T.end - Date.now()) / 1000));
    if (T.rem > 0) { clock(); document.title = p2(Math.floor(T.rem / 60)) + ":" + p2(T.rem % 60) + " · Amanah Digital"; return }
    T.run = false; document.title = T0; try { navigator.vibrate && navigator.vibrate(300) } catch (e) { }
    if (T.m === "f") {
      T.cy++; var id = +$("ft").value, t = S.tasks.filter(function (z) { return z.id === id })[0];
      if (t) t.left = Math.max(0, t.left - S.foc); save();
      T.m = "b"; T.rem = (T.cy % 3 === 0 ? 20 : S.brk) * 60; T.end = Date.now() + T.rem * 1000; T.run = true;
      toast("Sesi fokus selesai. Jeda dulu: minum dan regangkan badan."); render()
    }
    else { T.m = "f"; T.rem = S.foc * 60; toast("Jeda selesai. Siap sesi berikutnya?"); clock() }
  }, 1000);

  function chk() {
    var d = new Date(), c = p2(d.getHours()) + ":" + p2(d.getMinutes());
    PR.forEach(function (n) {
      var k = dk() + n;
      if (S.pr[n] === c && !S.fired[k]) {
        S.fired[k] = 1; save(); pauseT();
        var a = $("alert"); a.innerHTML = ""; a.appendChild(el("span", "", "Waktu " + n + " (" + c + "). Jeda dulu, tunaikan salat dengan tenang."));
        var x = el("button", "", "✕"); x.type = "button"; x.setAttribute("aria-label", "Tutup"); x.onclick = function () { a.hidden = true };
        a.appendChild(x); a.hidden = false
      }
    })
  }
  PR.forEach(function (n) {
    var l = el("label", "f", n), i = el("input"); i.type = "time"; i.value = S.pr[n] || "";
    i.onchange = function () { S.pr[n] = i.value; save(); toast("Agenda menyesuaikan jadwal salatmu."); render() };
    l.appendChild(i); $("prs").appendChild(l)
  });

  function fb(a) {
    var lack = [], over = [];
    AS.forEach(function (z) { if (a[z[0]] === "k") lack.push(z[1].toLowerCase()); if (a[z[0]] === "l") over.push(z[1].toLowerCase()) });
    if (!lack.length) return "Harimu terasa cukup seimbang. Pertahankan ritmenya.";
    return "Besok, beri ruang lebih untuk " + lack.join(" dan ") + (over.length ? ". Mungkin sebagian waktu dari " + over.join(" dan ") + " bisa dialihkan." : ". Mulailah dari satu langkah kecil.")
  }
  function buildRQ() {
    var b = $("rq"); AS.forEach(function (a) {
      var r = el("div", "q"); r.appendChild(el("b", "", a[1]));
      [["k", "Kurang"], ["c", "Cukup"], ["l", "Lebih dari cukup"]].forEach(function (o) {
        var l = el("label"), i = el("input");
        i.type = "radio"; i.name = "r_" + a[0]; i.value = o[0]; l.appendChild(i); l.appendChild(document.createTextNode(o[1])); r.appendChild(l)
      });
      b.appendChild(r)
    })
  }
  function renderRefl() {
    var t = S.refl[dk()];
    AS.forEach(function (a) {
      var v = t ? t.a[a[0]] : null;
      document.querySelectorAll('input[name="r_' + a[0] + '"]').forEach(function (i) { i.checked = i.value === v })
    });
    $("rn").value = t ? t.n : ""; $("rf").textContent = t ? fb(t.a) : "";
    var u = $("rh"); u.innerHTML = "";
    Object.keys(S.refl).sort().reverse().slice(0, 5).forEach(function (k) {
      var a = S.refl[k].a,
        lack = AS.filter(function (z) { return a[z[0]] === "k" }).map(function (z) { return z[1].toLowerCase() }), i = el("li", "");
      i.appendChild(el("b", "", k.slice(8) + "/" + k.slice(5, 7)));
      i.appendChild(el("span", "", lack.length ? "Perlu perhatian: " + lack.join(", ") : "Terasa seimbang")); u.appendChild(i)
    })
  }
  $("rsv").onclick = function () {
    var a = {}, ok = true;
    AS.forEach(function (z) { var c = document.querySelector('input[name="r_' + z[0] + '"]:checked'); if (c) a[z[0]] = c.value; else ok = false });
    if (!ok) { toast("Pilih untuk keempat aspek dulu."); return }
    S.refl[dk()] = { a: a, n: $("rn").value.trim() }; save(); renderRefl(); toast("Refleksi tersimpan di perangkat ini.")
  };

  $("ta").onclick = function () {
    var n = $("tt").value.trim(), d = new Date($("td").value).getTime(), m = Math.max(15, +$("tm").value || 0);
    if (!n || isNaN(d)) { toast("Isi nama tugas dan tenggatnya."); return }
    S.tasks.push({ id: ++S.seq, t: n, due: d, dur: m, left: m }); $("tt").value = ""; $("td").value = loc(Date.now() + 30 * 36e5);
    save(); toast("Tugas masuk. Urutan dan agenda diperbarui."); render()
  };
  $("tt").addEventListener("keydown", function (e) { if (e.key === "Enter") $("ta").onclick() });
  document.querySelectorAll(".tab").forEach(function (b) {
    b.onclick = function () {
      document.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("on", x === b) });
      ["p1", "p2", "p3", "p4"].forEach(function (p) { $(p).hidden = p !== b.dataset.p })
    }
  });

  function render() { var pl = buildPlan(); renderTasks(pl); renderPlan(pl); renderAdapt(); fillSel(); clock() }
  buildRQ(); $("fl").value = S.foc; $("fb").value = S.brk; $("td").value = loc(Date.now() + 30 * 36e5);
  save(); render(); renderRefl(); chk();
  setInterval(chk, 20000); setInterval(render, 60000);
})();