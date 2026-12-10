(function () {
  var $ = function (s) {
    return document.querySelector(s);
  };
  var $$ = function (s) {
    return document.querySelectorAll(s);
  };

  /* ===== Scroll: header mengecil, progress bar, garis timeline, menu aktif =====
    Semua digabung dalam satu fungsi yang jalan sekali per frame (requestAnimationFrame):
     baca posisi dulu, baru tulis style, supaya ringan dan tidak patah-patah. */
  var hd = $("header"),
    pg = $("#prog"),
    tl = $(".tl"),
    lis = $$(".tl li"),
    links = $$("#nav a");
  var ids = ["home", "about", "journey", "projects", "learnings", "contact"];
  var onIndex = !!$("#home"); // true hanya di index.html
  var small = false,
    ticking = false;

  function update() {
    ticking = false;
    var y = scrollY,
      vh = innerHeight,
      toggled = false;

    /* Header: dua ambang (hysteresis) supaya tidak bergetar.
       Mengecil setelah lewat 80px, membesar lagi hanya kalau kembali di bawah 10px. */
    if (small ? y < 10 : y > 80) {
      small = !small;
      hd.classList.toggle("small", small);
      toggled = true;
    }

    /* Baca posisi */
    var h = document.documentElement.scrollHeight - vh;
    var tr = tl ? tl.getBoundingClientRect() : null;
    var tops = [],
      i;
    if (tl)
      for (i = 0; i < lis.length; i++)
        tops.push(lis[i].getBoundingClientRect().top);
    var cur = "home";
    if (onIndex)
      ids.forEach(function (id) {
        var e = document.getElementById(id);
        if (e && e.offsetTop <= y + 140) cur = id;
      });

    /* Tulis style */
    pg.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    if (tl) {
      tl.style.setProperty(
        "--p",
        Math.min(1, Math.max(0, (vh * 0.6 - tr.top) / tr.height)) * 100 + "%",
      );
      for (i = 0; i < lis.length; i++)
        lis[i].classList.toggle("on", tops[i] < vh * 0.6);
    }
    if (onIndex)
      links.forEach(function (a) {
        a.classList.toggle("on", a.getAttribute("href") === "#" + cur);
      });

    /* Setelah animasi header selesai, hitung ulang karena tinggi header berubah */
    if (toggled) setTimeout(requestUpdate, 350);
  }
  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }
  addEventListener("scroll", requestUpdate, { passive: true });
  addEventListener("resize", requestUpdate);
  update();

  /* ===== Pop-up: elemen muncul membal saat masuk layar (waktu dibuka maupun di-scroll).
     Begitu keluar layar elemen disembunyikan lagi, jadi pop-up ngulang tiap kembali.
     Kelas .rv / .pop ada di style.css. Jeda antar elemen diatur lewat --d. */
  var POP =
    ".pxw,.info,.info>*,main>section h2,.sub,.tabs,.abp .card,.part,.nx," +
    ".tl li,.chip,.pc,.l3>div,.thanks,.cc," +
    ".back,.detail h1,.meta,.dg section,.wide,.ss,.pn";
  var delays = [
    [".info>*", 450, 90],
    [".info", 300, 0],
    [".part", 150, 130],
    [".chip", 0, 60],
  ];

  function delayOf(el) {
    var n = Array.prototype.indexOf.call(el.parentNode.children, el),
      base = 0,
      step = 80;
    delays.some(function (d) {
      if (!el.matches(d[0])) return false;
      base = d[1];
      step = d[2] || 80;
      return true;
    });
    return base + Math.min(n, 5) * step;
  }

  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(
      function (es) {
        es.forEach(function (e) {
          var t = e.target,
            shown = t.classList.contains("pop");
          if (e.intersectionRatio >= 0.15 && !shown) {
            t.style.setProperty("--d", delayOf(t) + "ms");
            t.classList.replace("rv", "pop");
          } else if (!e.isIntersecting && shown) {
            t.classList.replace("pop", "rv");
          }
        });
      },
      { threshold: [0, 0.15] },
    );
    $$(POP).forEach(function (el) {
      el.classList.add("rv");
      io.observe(el);
    });
  }

  /* ===== Form kontak: kirim pesan lewat WhatsApp ===== */
  var cf = $("#cf");
  if (cf) {
    var num = cf.dataset.wa,
      wa = $("#wa");
    if (wa) wa.href = "https://wa.me/" + num;
    cf.onsubmit = function (e) {
      e.preventDefault();
      var f = cf.elements,
        n = f.nama.value.trim(),
        i = f.instansi.value.trim(),
        m = f.pesan.value.trim();
      var text =
        "Halo Indira, saya " + n + (i ? " dari " + i : "") + ".\n\n" + m;
      window.open(
        "https://wa.me/" + num + "?text=" + encodeURIComponent(text),
        "_blank",
        "noopener",
      );
      cf.reset();
    };
  }

  /* ===== About: pindah antar 2 halaman (tab) ===== */
  var tabs = $$(".tab"),
    panels = $$(".abp");
  function showAbout(id, scroll) {
    tabs.forEach(function (t) {
      var on = t.dataset.t === id;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", on);
    });
    panels.forEach(function (p) {
      p.hidden = p.id !== id;
    });
    if (scroll) $("#about").scrollIntoView();
  }
  tabs.forEach(function (t) {
    t.onclick = function () {
      showAbout(t.dataset.t, false);
    };
  });
  $$(".nx").forEach(function (b) {
    b.onclick = function () {
      showAbout(b.dataset.t, true);
    };
  });

  /* ===== Hero: animasi pixel art 16-bit (canvas 480x160, background transparan) =====
     Alur: keluar sekolah > pakai jaket+helm > jalanan (kamera bergeser) > lampu merah >
     kantor muncul > tiba, ganti baju kerja > naik tangga melingkar ke lantai 2.
     Tambahan: 6 siswa di trotoar sekolah, lalu lintas lajur kiri (lajur atas ke kanan,
     lajur bawah ke kiri) yang patuh lampu merah dan tidak pernah saling tabrak,
     sein kiri berkedip, dan Indira menoleh sebelum berangkat / berhenti / belok. */
  var cv = $("#px");
  if (cv) {
    var g = cv.getContext("2d"),
      W = 480,
      GY = 140,
      L = 34300,
      CF = 640,
      C1 = 330,
      TP = 11200,
      PZ = 3800;
    var R = function (x, y, w, h, c) {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    var cl = function (v) {
      return Math.min(1, Math.max(0, v));
    };
    var FONT = {
      M: "101111111101101",
      A: "010101111101101",
      Y: "101101010010010",
      L: "100100100100111",
      O: "111101101101111",
      K: "101101110101101",
      D: "110101101101110",
      I: "111010010010111",
      G: "011100101101011",
      T: "111010010010010",
    };
    function text(s, x, y, c) {
      for (var i = 0; i < s.length; i++) {
        var gl = FONT[s[i]];
        if (!gl) continue;
        for (var k = 0; k < 15; k++)
          if (gl[k] === "1") R(x + i * 4 + (k % 3), y + ((k / 3) | 0), 1, 1, c);
      }
    }
    /* Gedung SMK TI Bali Global: 3 lantai, lebar, atap limasan coklat, jendela biru, lobi di tengah */
    /* logo SMK TI Bali Global: hasil downsample logo asli ke pixel art (R/r merah, B/D biru, Y/y kuning), diberi garis tepi krem */
    function buildLogo() {
      var rows = [
        "..........................",
        ".............R............",
        "............RR............",
        "............RR............",
        "...........RRR............",
        "...........RR..B..........",
        "..........RRR.BB..........",
        ".........RRR.BBB..........",
        "........RRR.BBB..B........",
        ".......RRR.BBB..BBB.......",
        ".......RR.BBB.BBBBB.......",
        ".......R.BBB.BBB..B.......",
        "......rr.BB.BBB.B.BB......",
        "......r.BB.BB..BB.BB......",
        "......r.BB.BB.BBB.BB......",
        "......r.DB.B...BB.BB......",
        "........DD.BBBBB.BB.......",
        "........DD.BBBB.BBB.......",
        "........DDDD...BBB........",
        "..YY.....DDDDDBBB.....YY..",
        "B.YYYYYYYY..DD..yyyyYYYY.B",
        "BB..YYYYYYYY..yyyyyyYY..BB",
        "BBBBBBBBBYYYYyyyyDDDBBBBBB",
        "BBBBBBBBBBBB..DDDDDDDBBBBB",
        "..BBBBBBBBBBBDDDDDDDBBBB..",
        ".....B...BBBBDDDD.........",
        ".....BBBBBBBBDBBBBBBB.....",
        "......BBBBBBBBBBBBBB......",
        "......BBBBBBBBBBBBBB......",
        "........BBBBBBBBBB........",
        "........BBBBBBBBBB........",
        "..........B.BB.B..........",
      ];
      var PL = {
        R: "#E8102A",
        r: "#A80F28",
        B: "#0F5FA8",
        D: "#0A4478",
        Y: "#EDB600",
        y: "#B88A00",
      };
      var w = 26,
        h = rows.length,
        lc = document.createElement("canvas"),
        q;
      lc.width = w + 2;
      lc.height = h + 2;
      q = lc.getContext("2d");
      var on = function (x, y) {
        return x >= 0 && y >= 0 && x < w && y < h && rows[y][x] !== ".";
      };
      for (var y = -1; y <= h; y++)
        for (var x = -1; x <= w; x++) {
          if (on(x, y)) {
            q.fillStyle = PL[rows[y][x]];
            q.fillRect(x + 1, y + 1, 1, 1);
          } else if (
            on(x - 1, y) ||
            on(x + 1, y) ||
            on(x, y - 1) ||
            on(x, y + 1) ||
            on(x - 1, y - 1) ||
            on(x + 1, y - 1) ||
            on(x - 1, y + 1) ||
            on(x + 1, y + 1)
          ) {
            q.fillStyle = "#FFF6E0";
            q.fillRect(x + 1, y + 1, 1, 1);
          }
        }
      return lc;
    }
    var LOGO = buildLogo();
    function school() {
      var i, r, x, y;
      for (i = 0; i < 5; i++)
        R(
          2 + i * 9,
          42 - i * 4,
          184 - i * 18,
          4,
          i % 2 ? "#7A3F2E" : "#8E4A35",
        );
      R(2, 44, 184, 2, "#5E2E22");
      R(4, 46, 180, 76, "#EDE2BC");
      R(4, 46, 4, 76, "#C9B98E");
      R(180, 46, 4, 76, "#C9B98E");
      R(4, 72, 180, 2, "#B8A878");
      R(4, 98, 180, 2, "#B8A878");
      for (r = 0; r < 2; r++)
        for (i = 0; i < 12; i++) {
          x = 10 + i * 14;
          y = 52 + r * 26;
          R(x, y, 12, 16, "#3B50A8");
          R(x, y, 12, 3, "#6C82D8");
          R(x + 5, y, 2, 16, "#EDE2BC");
          R(x, y + 8, 12, 1, "#2B3C86");
        }
      [10, 28, 46, 120, 138, 156].forEach(function (x) {
        R(x, 104, 14, 10, "#3B50A8");
        R(x, 104, 14, 2, "#6C82D8");
        R(x + 6, 104, 2, 10, "#EDE2BC");
      });
      R(4, 114, 180, 8, "#2C4FA0");
      R(70, 100, 6, 22, "#C9B98E");
      R(106, 100, 6, 22, "#C9B98E");
      R(76, 100, 30, 22, "#2A2F4A");
      R(79, 104, 11, 18, "#7FA0D0");
      R(92, 104, 11, 18, "#7FA0D0");
      R(8, 112, 18, 10, "#4E9A3A");
      R(150, 112, 22, 10, "#4E9A3A");
      R(12, 109, 10, 4, "#6BB04A");
      g.drawImage(LOGO, 79, 12);
      R(192, 18, 1, 104, "#CCC");
      R(193, 18, 12, 4, "#D8202A");
      R(193, 22, 12, 4, "#fff");
      R(193, 26, 12, 1, "#B9B2C8");
      R(205, 22, 1, 4, "#B9B2C8");
      R(194, 86, 54, 3, "#8A8F98");
      R(194, 89, 54, 1, "#5E636C");
      R(196, 89, 2, 33, "#6B7080");
      R(244, 89, 2, 33, "#6B7080");
      R(198, 120, 46, 2, "#B8B09A");
      scooterFront(206, 125, "#8E2F2F", "#B84A4A");
      scooterFront(238, 125, "#5C616B", "#7C828E");
    }
    /* Mayaloka Digital: rumah 2 lantai dengan tangga melingkar di kiri, pintu di lantai 2 */
    function office(ox, open) {
      g.save();
      g.translate(Math.round(ox), 0);
      R(-4, 22, 134, 4, "#8E3C2B");
      R(-2, 26, 130, 8, "#B4533C");
      R(0, 34, 126, 88, "#EADFC4");
      R(0, 81, 126, 41, "#D9CBA5");
      R(9, 34, 74, 1, "#EDE9F2");
      R(10, 35, 72, 10, "#A31621");
      R(9, 45, 74, 1, "#EDE9F2");
      text("MAYALOKA DIGITAL", 14, 38, "#fff");
      [10, 38, 66].forEach(function (x) {
        R(x, 50, 20, 20, "#8B6A4A");
        R(x + 2, 52, 16, 16, "#BFD0EA");
        R(x + 9, 52, 1, 16, "#8B6A4A");
      });
      R(95, 53, 18, 1, "#8B6A4A");
      R(96, 54, 16, 24, open ? "#FFE9A8" : "#8FB0D8");
      R(103, 54, 1, 24, "#8B6A4A");
      R(0, 72, 92, 1, "#6B4F36");
      R(114, 72, 12, 1, "#6B4F36");
      for (var i = 0; i < 16; i++) {
        if (i * 6 < 92) R(i * 6, 72, 1, 6, "#6B4F36");
      }
      R(-26, 78, 154, 3, "#8B6A4A");
      R(-26, 81, 154, 1, "#5C4330");
      R(18, 88, 14, 2, "#2A2F3A");
      R(16, 90, 22, 2, "#2A2F3A");
      R(14, 92, 26, 30, "#2A2F3A");
      R(18, 98, 18, 24, "#3C4252");
      R(46, 106, 12, 16, "#3E8A2E");
      R(48, 103, 8, 4, "#4FA03A");
      R(70, 92, 22, 16, "#8B6A4A");
      R(72, 94, 18, 12, "#7FA0D0");
      R(110, 110, 10, 12, "#C26B3A");
      R(111, 100, 8, 10, "#4FA03A");
      R(-14, 78, 3, 44, "#8B6A4A");
      R(-25, 78, 1, 44, "#6B4F36");
      R(-2, 78, 1, 44, "#6B4F36");
      R(-26, 76, 26, 2, "#6B4F36");
      for (var k = 0; k < 11; k++) {
        var o = Math.round(Math.sin(k * 0.9) * 8),
          y = 118 - k * 4;
        R(-17 + o, y, 10, 2, "#C9A56B");
        R(-17 + o, y + 2, 10, 1, "#8B6A4A");
      }
      g.restore();
    }
    var PAL = [
      ["#D9822B", "#F0B24A", "#A8591C"],
      ["#B8432B", "#E0703A", "#8A2C1C"],
      ["#E2B93B", "#F4DB77", "#B8901F"],
      ["#8C2F3E", "#B8505F", "#5E1C28"],
      ["#8FA13A", "#C0CF5E", "#5E6E22"],
      ["#9A6A3A", "#C79660", "#6B4522"],
    ];
    /* [x dunia, jenis, tinggi, warna]: 0 bulat, 1 lonjong tinggi, 2 maple lebar, 3 ranting gundul, 4 palem */
    var TS = [
      [292, 2, 70, 0],
      [350, 1, 100, 2],
      [398, 0, 52, 1],
      [468, 3, 78, 5],
      [540, 4, 88, 4],
      [612, 2, 58, 3],
      [690, 1, 82, 0],
      [762, 0, 96, 2],
      [830, 3, 64, 1],
      [893, 2, 46, 4],
    ];
    function blob(cx, cy, rx, ry, c) {
      cx = Math.round(cx);
      cy = Math.round(cy);
      rx = Math.max(1, Math.round(rx));
      ry = Math.max(1, Math.round(ry));
      for (var y = -ry; y <= ry; y++) {
        var w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry)));
        R(cx - w, cy + y, w * 2 + 1, 1, c);
      }
    }
    function speck(cx, cy, rx, ry, c, n) {
      for (var j = 0; j < 9; j++) {
        var ox = ((j * 13 + n * 7) % (2 * rx - 3)) - rx + 2,
          oy = ((j * 7 + n * 5) % (2 * ry - 3)) - ry + 2;
        if ((ox * ox) / (rx * rx) + (oy * oy) / (ry * ry) < 0.7)
          R(cx + ox, cy + oy, 2, 2, j % 2 ? c[1] : c[2]);
      }
    }
    function tree(x, k, H, ci, n) {
      var c = PAL[ci],
        base = 122,
        top = base - H,
        cx = x + 9,
        rx,
        ry,
        cy;
      if (k === 3) {
        R(cx - 1, top + 4, 3, H - 4, "#5E3F28");
        R(cx - 7, top + 18, 7, 2, "#5E3F28");
        R(cx + 2, top + 10, 9, 2, "#5E3F28");
        R(cx - 9, top + 14, 3, 2, "#5E3F28");
        blob(cx - 8, top + 12, 5, 4, c[0]);
        blob(cx + 11, top + 8, 5, 4, c[0]);
        blob(cx, top + 3, 6, 5, c[1]);
        blob(cx + 1, base - 1, 11, 2, c[0]);
        R(cx - 3, top + 1, 2, 2, c[2]);
        R(cx + 8, top + 6, 2, 2, c[2]);
      } else if (k === 4) {
        R(cx - 1, top + 5, 2, H - 5, "#7A5230");
        R(cx - 3, base - 12, 6, 1, "#5E3F28");
        R(cx - 12, top + 4, 24, 2, "#7FA43A");
        R(cx - 8, top + 1, 16, 3, "#B5BC3E");
        R(cx - 14, top + 7, 6, 2, "#7FA43A");
        R(cx + 8, top + 7, 6, 2, "#7FA43A");
        R(cx - 5, top - 2, 10, 2, "#D6B93A");
        R(cx - 1, top + 4, 3, 3, "#7A5230");
      } else if (k === 1) {
        rx = Math.round(H * 0.13) + 3;
        ry = Math.round(H * 0.42);
        cy = top + ry;
        R(cx - 1, cy + ry - 4, 3, base - cy - ry + 4, "#6B4A2E");
        blob(cx, cy, rx, ry, c[0]);
        blob(cx - 1, cy + 3, rx - 2, ry - 5, c[1]);
        speck(cx, cy, rx, ry, c, n);
      } else if (k === 2) {
        rx = Math.round(H * 0.3) + 6;
        ry = Math.round(H * 0.28) + 4;
        cy = top + ry;
        R(cx - 1, cy + ry - 4, 3, base - cy - ry + 4, "#6B4A2E");
        blob(cx - rx * 0.5, cy + 3, rx * 0.62, ry * 0.78, c[0]);
        blob(cx + rx * 0.5, cy + 3, rx * 0.62, ry * 0.78, c[0]);
        blob(cx, cy - 2, rx * 0.75, ry * 0.92, c[0]);
        speck(cx, cy, rx, ry, c, n);
      } else {
        rx = Math.round(H * 0.26) + 4;
        ry = Math.round(H * 0.34) + 3;
        cy = top + ry;
        R(cx - 1, cy + ry - 4, 3, base - cy - ry + 4, "#6B4A2E");
        blob(cx, cy, rx, ry, c[0]);
        blob(cx - 2, cy - 2, rx - 4, ry - 4, c[1]);
        speck(cx, cy, rx, ry, c, n);
      }
    }
    var LC = ["#D9822B", "#B8432B", "#E2B93B", "#9A6A3A", "#8FA13A", "#C0452B"];
    function leaf(x, y, k, c) {
      if (k === 0) {
        R(x + 2, y, 1, 5, c);
        R(x, y + 2, 5, 1, c);
        R(x + 1, y + 1, 3, 3, c);
      } else if (k === 1) {
        R(x + 1, y, 2, 1, c);
        R(x, y + 1, 3, 2, c);
        R(x + 1, y + 3, 2, 1, c);
        R(x + 2, y + 4, 1, 1, "#6B4522");
      } else {
        R(x + 1, y, 2, 4, c);
        R(x, y + 1, 4, 2, c);
      }
    }
    /* matahari ber-wajah dengan sinar api berputar pelan */
    function sun(cx, cy, t) {
      for (var k = 0; k < 12; k++) {
        var a = (k * Math.PI) / 6 + t / 5000,
          m = k % 2 ? 15 : 12;
        for (var s = 9; s <= m; s++) {
          var w = s < 12 ? 2 : 1;
          R(
            cx + Math.cos(a) * s - 1,
            cy + Math.sin(a) * s - 1,
            w,
            w,
            s < 12 ? "#F6C84A" : "#E08A2B",
          );
        }
      }
      blob(cx, cy, 9, 9, "#E08A2B");
      blob(cx, cy, 8, 8, "#F6C84A");
      R(cx - 5, cy - 2, 3, 1, "#B8501C");
      R(cx - 5, cy - 1, 1, 1, "#B8501C");
      R(cx - 3, cy - 1, 1, 1, "#B8501C");
      R(cx + 2, cy - 2, 3, 1, "#B8501C");
      R(cx + 2, cy - 1, 1, 1, "#B8501C");
      R(cx + 4, cy - 1, 1, 1, "#B8501C");
      R(cx, cy, 1, 2, "#D9822B");
      R(cx - 6, cy + 1, 2, 2, "#E8703A");
      R(cx + 4, cy + 1, 2, 2, "#E8703A");
      R(cx - 2, cy + 4, 5, 1, "#C0452B");
      R(cx - 3, cy + 3, 1, 1, "#C0452B");
      R(cx + 3, cy + 3, 1, 1, "#C0452B");
    }
    /* awan doodle: tepi biru, isi putih, pusaran kecil */
    var CLD = [
      [
        [0, 0, 7, 5],
        [9, -4, 9, 8],
        [19, 0, 7, 5],
      ],
      [
        [0, 2, 6, 4],
        [8, -3, 8, 7],
        [18, -6, 9, 9],
        [28, -1, 8, 6],
        [36, 3, 5, 3],
      ],
      [
        [0, 0, 5, 4],
        [7, -2, 6, 5],
        [14, 1, 4, 3],
      ],
    ];
    function cloud(x, y, k) {
      var L = CLD[k],
        i;
      for (i = 0; i < L.length; i++)
        blob(x + L[i][0], y + L[i][1], L[i][2] + 1, L[i][3] + 1, "#7FA6D8");
      for (i = 0; i < L.length; i++)
        blob(x + L[i][0], y + L[i][1], L[i][2], L[i][3], "#fff");
      for (i = 0; i < L.length; i++) {
        R(x + L[i][0] - 2, y + L[i][1] - 1, 3, 1, "#BCD6F2");
        R(x + L[i][0] + 1, y + L[i][1], 1, 2, "#BCD6F2");
        R(x + L[i][0] - 3, y + L[i][1] + L[i][3] - 1, 6, 1, "#DCEAF8");
      }
    }
    /* Filano tampak depan (parkir): lampu bulat menghadap kita */
    function scooterFront(cx, y, N, N2) {
      N = N || "#1D2F6F";
      N2 = N2 || "#34489A";
      R(cx - 6, y, 13, 1, "rgba(0,0,0,.25)");
      R(cx - 1, y - 12, 3, 12, "#15171E");
      R(cx, y - 8, 1, 3, "#9AA0A6");
      R(cx - 4, y - 15, 9, 4, N);
      R(cx - 3, y - 15, 7, 1, N2);
      R(cx - 5, y - 23, 11, 9, N);
      R(cx - 1, y - 23, 2, 9, N2);
      R(cx - 5, y - 20, 1, 2, "#F4A234");
      R(cx + 5, y - 20, 1, 2, "#F4A234");
      R(cx - 7, y - 19, 2, 2, "#8B5A2B");
      R(cx + 6, y - 19, 2, 2, "#8B5A2B");
      R(cx - 4, y - 31, 9, 8, N);
      R(cx - 3, y - 31, 7, 1, N2);
      R(cx - 2, y - 29, 5, 5, "#FFF6C8");
      R(cx - 1, y - 28, 3, 3, "#fff");
      R(cx - 7, y - 29, 3, 2, "#111");
      R(cx + 5, y - 29, 3, 2, "#111");
      R(cx - 6, y - 33, 1, 4, "#999");
      R(cx + 6, y - 33, 1, 4, "#999");
      R(cx - 8, y - 35, 4, 2, "#D5D9E0");
      R(cx + 5, y - 35, 4, 2, "#D5D9E0");
    }
    /* lampu lalu lintas: 0 merah, 1 oranye, 2 hijau */
    function light(x, st) {
      var on = ["#FF3B30", "#FFB020", "#35D06A"],
        off = ["#4A1816", "#4A3510", "#14391F"];
      R(x + 3, 86, 2, 36, "#3A3F4A");
      R(x - 1, 65, 10, 1, "#111");
      R(x, 66, 8, 22, "#23262E");
      for (var k = 0; k < 3; k++)
        R(x + 2, 68 + k * 7, 4, 4, k === st ? on[k] : off[k]);
    }
    function wheel(cx, cy, f) {
      R(cx - 4, cy - 2, 8, 4, "#15171E");
      R(cx - 2, cy - 4, 4, 8, "#15171E");
      R(cx - 3, cy - 3, 6, 6, "#15171E");
      R(cx - 1, cy - 1, 2, 2, "#B8BEC6");
      if (f) R(cx, cy - 3, 1, 6, "#6B7080");
      else R(cx - 3, cy, 6, 1, "#6B7080");
    }
    /* Yamaha Grand Filano navy: jok coklat, lampu bulat, spion, knalpot silver.
       by = garis tanah (y roda bawah). bl = sein kiri menyala (kuning-oranye). */
    function scooter(x, f, by, N, N2, bl) {
      var y = by;
      N = N || "#1D2F6F";
      N2 = N2 || "#34489A";
      wheel(x + 6, y - 4, f);
      wheel(x + 27, y - 4, f);
      R(x - 1, y - 8, 7, 3, "#C7CCD4");
      R(x - 1, y - 7, 7, 1, "#8E949C");
      R(x + 3, y - 15, 13, 7, N);
      R(x + 2, y - 13, 1, 4, N);
      R(x + 4, y - 14, 10, 1, N2);
      R(x + 1, y - 14, 1, 2, "#D22");
      R(x + 14, y - 10, 13, 1, N);
      R(x + 14, y - 9, 13, 2, "#1B1B22");
      R(x + 3, y - 18, 14, 3, "#8B5A2B");
      R(x + 4, y - 18, 12, 1, "#A8733C");
      R(x + 1, y - 19, 3, 1, "#111");
      R(x + 1, y - 19, 1, 4, "#111");
      R(x + 25, y - 20, 4, 12, N);
      R(x + 26, y - 20, 1, 10, N2);
      R(x + 23, y - 10, 8, 2, N);
      R(x + 23, y - 24, 6, 4, N);
      R(x + 29, y - 23, 2, 3, "#FFF6C8");
      R(x + 22, y - 24, 2, 1, "#111");
      R(x + 24, y - 27, 1, 3, "#999");
      R(x + 23, y - 28, 3, 2, "#D5D9E0");
      if (bl) {
        R(x + 27, y - 21, 3, 2, "#FFB020");
        R(x - 2, y - 13, 3, 2, "#FFB020");
      }
    }
    /* o: 0 seragam SMA (kemeja abu muda, rok biru keabuan, dasi 2 garis), 1 jaket coklat + helm putih,
          3 jaket coklat tanpa helm, 2 baju kerja rapi. lk = 1: menoleh ke belakang (nengok). */
    function girl(x, y, f, o, sit, push, lk) {
      var skin = "#F2C6A0",
        hair = "#1A1414",
        shirt = o === 2 ? "#F4F1EA" : "#D8DDEA";
      var jk = o === 1 || o === 3 ? "#7A5638" : o === 2 ? "#1B2A4A" : 0,
        top = jk || shirt,
        skirt = o === 2 ? "#1C1C26" : "#7F96BA";
      if (o === 1) {
        R(x - 1, y - 19, 3, 12, hair);
        R(x + 1, y - 26, 8, 7, "#F5F5F5");
        if (lk) {
          R(x + 1, y - 22, 4, 4, skin);
          R(x + 1, y - 23, 4, 1, "#9FB2C8");
          R(x + 5, y - 20, 4, 1, "#D6D6D6");
        } else {
          R(x + 5, y - 22, 4, 4, skin);
          R(x + 5, y - 23, 4, 1, "#9FB2C8");
          R(x + 1, y - 20, 4, 1, "#D6D6D6");
        }
      } else {
        R(x - 1, y - 22, 3, 15, hair);
        R(x + 1, y - 24, 7, 3, hair);
        if (lk) {
          R(x + 1, y - 21, 6, 4, skin);
          R(x + 1, y - 20, 3, 1, "#5B9E9A");
          R(x + 2, y - 20, 1, 1, "#222");
        } else {
          R(x + 2, y - 21, 6, 4, skin);
          R(x + 5, y - 20, 3, 1, "#5B9E9A");
          R(x + 6, y - 20, 1, 1, "#222");
        }
      }
      if (o === 1 || o === 3) {
        R(x + 1, y - 17, 7, 7, jk);
        R(x + 2, y - 15, 1, 1, "#8E6A48");
        R(x + 5, y - 13, 1, 1, "#8E6A48");
        R(x + 4, y - 17, 1, 6, "#6A4A2E");
      } else {
        R(x + 2, y - 17, 5, 8, shirt);
        if (o === 2) {
          R(x + 2, y - 17, 1, 8, jk);
          R(x + 6, y - 17, 1, 8, jk);
          R(x + 4, y - 16, 1, 4, "#A31621");
          R(x + 4, y - 12, 2, 2, "#fff");
        } else {
          R(x + 3, y - 17, 3, 1, "#fff");
          R(x + 4, y - 16, 1, 5, "#7F8FB0");
          R(x + 4, y - 14, 1, 1, "#2B3A66");
          R(x + 4, y - 12, 1, 1, "#2B3A66");
        }
      }
      R(x + 2, y - 10, 5, 1, "#111");
      R(x + 2, y - 9, 5, o === 2 ? 6 : 3, skirt);
      if (o !== 2) R(x + 3, y - 9, 1, 3, "#6A82A8");
      if (sit) {
        R(x + 6, y - 12, 10, 1, top);
        R(x + 5, y - 6, 5, 2, skin);
        R(x + 9, y - 4, 1, 6, skin);
        R(x + 9, y + 2, 3, 1, "#111");
        /* lengan ke setang */
        if (o === 1) {
          R(x + 7, y - 15, 5, 2, "#946B47");
          R(x + 11, y - 13, 5, 2, "#946B47");
          R(x + 15, y - 13, 3, 2, "#111");
        }
      } else {
        var a = f ? 1 : 0,
          lb = o === 2 ? 0 : 3,
          lc = o === 2 ? "#1C1C26" : skin,
          ax = x + 4 + (f ? 1 : -1);
        R(x + 3 + a, y - 6 + lb, 1, 6 - lb, lc);
        R(x + 5 - a, y - 6 + lb, 1, 6 - lb, lc);
        R(x + 3 + a, y - 1, 2, 1, "#111");
        R(x + 5 - a, y - 1, 2, 1, "#111");
        if (push) R(x + 5, y - 12, 8, 1, top);
        else if (o === 0) {
          R(ax, y - 16, 1, 2, shirt);
          R(ax, y - 14, 1, 4, skin);
        } else R(ax, y - 16, 1, 6, top);
      }
    }
    function spark(x, y, t) {
      if (((t / 90) | 0) % 2) return;
      [
        [-6, -20],
        [10, -16],
        [-4, -4],
        [11, -6],
        [2, -28],
      ].forEach(function (p) {
        R(x + p[0], y + p[1] - 1, 1, 3, "#FFD84D");
        R(x + p[0] - 1, y + p[1], 3, 1, "#FFD84D");
      });
    }

    /* ===== Timeline bersama: dipakai Indira, lalu lintas, dan lampu merah =====
       Semua posisi dihitung dari waktu T, jadi loop selalu sinkron. */
    var EZ = function (q) {
      return (1 - Math.cos(cl(q) * Math.PI)) / 2;
    };
    function tline(T) {
      var Tt = T - 1500,
        t = Tt < TP ? Tt : Tt < TP + PZ ? TP : Tt - PZ,
        s2 = cl((t - 16000) / 1200),
        pp = cl((t - 2400) / 1800),
        cam = C1 * EZ((t - 6200) / 5000) + (CF - C1) * EZ((t - 11200) / 5000),
        sx = 212 + 43 * pp + 20 * cl((t - 6200) / 1500) + 12 * s2;
      return {
        Tt: Tt,
        t: t,
        paused: Tt >= TP && Tt < TP + PZ,
        cam: cam,
        pp: pp,
        s2: s2,
        sx: sx,
        sy: -13 + 9 * pp - 9 * s2,
        ax: sx + cam,
      };
    }
    /* lampu: 0 merah, 1 kuning, 2 hijau (zebra cross di x=646, tiang lampu di x=662) */
    function lightAt(T) {
      var u = T - 1500 - TP;
      return u < -1500 ? 2 : u < -700 ? 1 : u < 2400 ? 0 : u < 3400 ? 1 : 2;
    }

    /* ===== 6 siswa di trotoar sekolah (kemeja abu muda + celana/rok biru keabuan) =====
       wp = titik jalan bolak-balik, sp = kecepatan (px/detik), idle = lama diam di tiap titik.
       Saat diam, siswa menghadap satu arah lalu nengok ke arah sebaliknya, baru jalan lagi. */
    var STU = [
      { g: 1, h: "#1A1414", st: "bob", ex: -1, wp: [14, 38, 26], sp: 11, idle: [2600, 1700, 2100], o: 0 },
      { g: 0, h: "#3B2A20", st: 1, ex: -1, bag: "#3B4B6B", wp: [50, 78], sp: 13, idle: [1800, 2500], o: 900 },
      { g: 1, h: "#2B1B14", st: "long", ex: -1, wp: [88, 112, 96], sp: 10, idle: [2200, 2800, 1500], o: 400 },
      /* cowok ganteng ala bule: rambut pirang, kulit lebih cerah, lebih tinggi 2 piksel */
      { g: 0, h: "#E6C25A", sk: "#F9E0C8", st: 2, ex: 1, wp: [126, 152], sp: 12, idle: [3000, 2000], o: 1700 },
      { g: 1, h: "#3A2418", st: "pony", ex: -1, bag: "#8A4B5A", wp: [168, 190, 178], sp: 11, idle: [1900, 2400, 2600], o: 2300 },
      { g: 0, h: "#16161A", st: 0, ex: -1, bag: "#2F6B4F", wp: [204, 226], sp: 10, idle: [2400, 1600], o: 1100 },
    ];
    function mkStu(S) {
      var c = 0,
        n = S.wp.length,
        i,
        d,
        nx,
        pv,
        iw;
      S.seg = [];
      for (i = 0; i < n; i++) {
        pv = S.wp[(i + n - 1) % n];
        iw = S.idle[i % S.idle.length];
        S.seg.push([c, iw, S.wp[i], S.wp[i], 0, S.wp[i] >= pv ? 1 : -1]);
        c += iw;
        nx = S.wp[(i + 1) % n];
        d = (Math.abs(nx - S.wp[i]) / S.sp) * 1000;
        S.seg.push([c, d, S.wp[i], nx, 1, nx >= S.wp[i] ? 1 : -1]);
        c += d;
      }
      S.P = c;
    }
    STU.forEach(mkStu);
    function stuAt(S, T) {
      var c = (T + S.o) % S.P,
        i = S.seg.length - 1,
        s,
        u;
      while (i > 0 && c < S.seg[i][0]) i--;
      s = S.seg[i];
      u = (c - s[0]) / s[1];
      if (s[4]) return { x: s[2] + (s[3] - s[2]) * u, mv: 1, d: s[5] };
      return { x: s[2], mv: 0, d: u < 0.55 ? s[5] : -s[5] };
    }
    /* x = kiri sprite (lebar 9), y = garis kaki. d = arah hadap (1 kanan, -1 kiri) */
    function stu(x, y, S, d, mv, f) {
      var P = function (lx, ly, w, h, c) {
          R(d > 0 ? x + lx : x + 9 - lx - w, y + ly, w, h, c);
        },
        ex = S.ex,
        sk = S.sk || "#F2C6A0",
        sh = "#D8DEEA",
        bt = S.g ? "#7F96BA" : "#6F86AA",
        dk = "#15171E",
        h = S.h,
        a = mv ? (f ? 3 : 1) : 2,
        b = mv ? (f ? 4 : 6) : 5,
        sw = mv && f ? 1 : 0,
        sw2 = mv && !f ? 1 : 0;
      if (S.bag) P(-1, -13 - ex, 2, 6, S.bag);
      /* kaki + sepatu */
      if (S.g) {
        P(a, -4, 1, 3, sk);
        P(b, -4, 1, 3, sk);
        P(a, -2, 1, 1, "#fff");
        P(b, -2, 1, 1, "#fff");
      } else {
        P(a, -4, 2, 3, bt);
        P(b, -4, 2, 3, bt);
      }
      P(a, -1, 2, 1, dk);
      P(b, -1, 2, 1, dk);
      /* rok / celana */
      if (S.g) P(1, -8 - ex, 7, 4 + ex, bt);
      else {
        P(2, -8 - ex, 5, 4 + ex, bt);
        P(2, -8 - ex, 5, 1, dk);
      }
      /* kemeja */
      P(1, -15 - ex, 7, 7, sh);
      P(3, -15 - ex, 3, 1, "#fff");
      P(5, -13 - ex, 2, 2, "#C3CBDA");
      if (!S.g) P(4, -14 - ex, 1, 4, "#2B3A66");
      /* lengan */
      P(0, -14 - ex + sw, 1, 5, sh);
      P(8, -14 - ex + sw2, 1, 5, sh);
      P(0, -9 - ex + sw, 1, 1, sk);
      P(8, -9 - ex + sw2, 1, 1, sk);
      /* leher + kepala */
      P(3, -16 - ex, 3, 1, sk);
      P(2, -21 - ex, 5, 5, sk);
      P(5, -19 - ex, 1, 1, "#222");
      /* rambut */
      if (S.st === "bob") {
        P(1, -23 - ex, 6, 3, h);
        P(0, -22 - ex, 2, 7, h);
        P(5, -22 - ex, 2, 1, h);
      } else if (S.st === "long") {
        P(1, -23 - ex, 6, 3, h);
        P(0, -22 - ex, 2, 12, h);
        P(5, -22 - ex, 2, 1, h);
      } else if (S.st === "pony") {
        P(1, -23 - ex, 6, 3, h);
        P(0, -22 - ex, 1, 3, h);
        P(0, -20 - ex, 1, 1, "#E24A6A");
        P(-1, -19 - ex, 2, 7, h);
        P(5, -22 - ex, 2, 1, h);
      } else if (S.st === 1) {
        P(1, -24 - ex, 7, 3, h);
        P(0, -22 - ex, 2, 4, h);
        P(5, -21 - ex, 3, 1, h);
      } else if (S.st === 2) {
        P(1, -24 - ex, 7, 3, h);
        P(0, -22 - ex, 2, 3, h);
        P(5, -21 - ex, 3, 1, h);
        P(3, -24 - ex, 3, 1, "#F4DD8A");
      } else {
        P(1, -23 - ex, 6, 2, h);
        P(1, -21 - ex, 1, 3, h);
        P(5, -22 - ex, 2, 1, h);
      }
    }
    function drawStudents(T, cam) {
      for (var n = 0; n < STU.length; n++) {
        var S = STU[n],
          a = stuAt(S, T),
          x = Math.round(a.x - cam) - 4;
        if (x < -14 || x > W + 4) continue;
        stu(x, 127, S, a.d, a.mv, ((T / 170) | 0) % 2);
      }
    }

    /* ===== Kendaraan (semua menghadap kanan; yang ke kiri dicerminkan) =====
       x = ujung belakang, B = garis tanah. br = lampu rem menyala, f = frame putaran roda. */
    var NV = "#142850",
      AC = "#2F6FD8",
      CH = "#D8DEE9",
      RD = "#9B111E";
    function tire(cx, cy, r, f) {
      blob(cx, cy, r, r, "#15171E");
      blob(cx, cy, r - 2, r - 2, "#9AA0A6");
      R(cx - 1, cy - 1, 2, 2, "#3A3F4A");
      if (f) R(cx, cy - r + 2, 1, 2 * r - 3, "#5A5F6B");
      else R(cx - r + 2, cy, 2 * r - 3, 1, "#5A5F6B");
    }
    /* pengendara scooter (helm, jaket, lengan ke setang, kaki di pijakan) */
    function rider(x, B, hc, jc, pc) {
      var rx = x + 6,
        y = B - 12;
      R(rx + 1, y - 26, 8, 7, hc);
      R(rx + 5, y - 22, 4, 4, "#E8B890");
      R(rx + 5, y - 23, 4, 1, "#9FB2C8");
      R(rx + 1, y - 17, 7, 7, jc);
      R(rx + 2, y - 10, 5, 2, pc);
      R(rx + 6, y - 12, 10, 1, pc);
      R(rx + 5, y - 6, 5, 2, pc);
      R(rx + 9, y - 4, 1, 6, pc);
      R(rx + 9, y + 2, 3, 1, "#111");
      R(rx + 7, y - 15, 5, 2, jc);
      R(rx + 11, y - 13, 5, 2, jc);
      R(rx + 15, y - 13, 3, 2, "#111");
    }
    /* Motor Ninja: sport fairing navy, windshield, knalpot, pengendara menunduk */
    function dNinja(x, B, br, f) {
      wheel(x + 6, B - 4, f);
      wheel(x + 25, B - 4, f);
      R(x, B - 7, 9, 2, "#B8BEC6");
      R(x, B - 7, 2, 2, "#7A808A");
      R(x + 8, B - 10, 11, 5, "#2A2F3A");
      R(x + 25, B - 9, 2, 6, "#9AA0A6");
      R(x, B - 13, 8, 3, NV);
      R(x + 1, B - 14, 6, 1, AC);
      R(x, B - 13, 2, 2, br ? "#FF3B30" : "#8A1A1A");
      R(x + 6, B - 13, 8, 2, "#15171E");
      R(x + 10, B - 15, 10, 6, NV);
      R(x + 11, B - 15, 8, 1, AC);
      R(x + 12, B - 12, 6, 1, AC);
      R(x + 19, B - 15, 7, 7, NV);
      R(x + 25, B - 13, 5, 5, NV);
      R(x + 28, B - 12, 2, 1, "#FFF6C8");
      R(x + 22, B - 19, 3, 4, "#9FC8F0");
      R(x + 21, B - 19, 1, 4, AC);
      /* pengendara */
      R(x + 10, B - 14, 8, 2, "#2B3A66");
      R(x + 16, B - 12, 2, 5, "#2B3A66");
      R(x + 15, B - 7, 5, 2, "#111");
      R(x + 9, B - 21, 9, 7, "#23283A");
      R(x + 10, B - 20, 5, 1, "#3A4260");
      R(x + 7, B - 15, 4, 2, "#23283A");
      R(x + 16, B - 19, 7, 2, "#23283A");
      R(x + 22, B - 19, 3, 2, "#15171E");
      R(x + 17, B - 27, 7, 6, "#E8ECF2");
      R(x + 21, B - 25, 3, 2, "#1A2A44");
      R(x + 18, B - 27, 4, 1, AC);
    }
    /* Harley-Davidson: cruiser merah crimson, krom, setang tinggi, knalpot ganda */
    function dHarley(x, B, br, f) {
      tire(x + 7, B - 5, 5, f);
      tire(x + 33, B - 5, 5, f);
      R(x + 1, B - 9, 17, 2, CH);
      R(x, B - 9, 2, 2, "#8A909C");
      R(x + 2, B - 6, 16, 1, "#9AA0A6");
      R(x + 2, B - 13, 11, 2, RD);
      R(x, B - 12, 3, 2, RD);
      R(x, B - 12, 1, 2, br ? "#FF3B30" : "#7A1818");
      R(x + 10, B - 14, 9, 2, "#15171E");
      R(x + 14, B - 12, 11, 6, "#2A2F3A");
      R(x + 15, B - 12, 9, 1, CH);
      R(x + 15, B - 9, 9, 1, CH);
      R(x + 19, B - 17, 10, 5, RD);
      R(x + 20, B - 17, 8, 1, "#D6404E");
      R(x + 19, B - 13, 10, 1, CH);
      R(x + 31, B - 16, 2, 11, CH);
      R(x + 29, B - 12, 8, 1, RD);
      R(x + 33, B - 19, 5, 5, CH);
      R(x + 35, B - 18, 2, 3, "#FFF6C8");
      R(x + 30, B - 23, 1, 7, CH);
      R(x + 27, B - 23, 5, 1, CH);
      R(x + 26, B - 23, 2, 1, "#111");
      /* pengendara tegak */
      R(x + 12, B - 18, 7, 4, "#2B3A66");
      R(x + 18, B - 17, 8, 2, "#2B3A66");
      R(x + 25, B - 15, 2, 6, "#2B3A66");
      R(x + 24, B - 9, 5, 2, "#111");
      R(x + 14, B - 27, 7, 9, "#1A1A22");
      R(x + 15, B - 24, 1, 1, CH);
      R(x + 17, B - 22, 1, 1, CH);
      R(x + 20, B - 26, 4, 2, "#1A1A22");
      R(x + 23, B - 25, 3, 2, "#1A1A22");
      R(x + 26, B - 24, 2, 2, "#111");
      R(x + 16, B - 33, 7, 5, "#1A1A22");
      R(x + 21, B - 30, 3, 1, "#1A1A22");
      R(x + 20, B - 29, 3, 3, "#E8B890");
      R(x + 21, B - 28, 2, 1, "#111");
    }
    /* Porsche: coupe putih, bodi rendah aerodinamis, spoiler hitam, velg sport */
    function dPorsche(x, B, br, f) {
      var WH = "#F8F9FA",
        BK = "#15171E";
      R(x + 1, B - 10, 41, 5, WH);
      R(x + 1, B - 6, 41, 1, "#C9CED6");
      R(x, B - 9, 2, 3, WH);
      R(x + 1, B - 12, 12, 2, WH);
      R(x + 29, B - 12, 12, 2, WH);
      R(x + 40, B - 11, 3, 3, WH);
      R(x + 12, B - 15, 15, 5, WH);
      R(x + 26, B - 14, 2, 3, "#27324A");
      R(x + 28, B - 13, 2, 2, "#27324A");
      R(x + 14, B - 14, 11, 3, "#27324A");
      R(x + 19, B - 14, 1, 3, WH);
      R(x + 15, B - 14, 4, 1, "#5A7FB0");
      R(x + 21, B - 13, 3, 2, "#E8B890");
      R(x + 21, B - 14, 3, 1, "#2B1B14");
      R(x, B - 14, 6, 1, BK);
      R(x + 2, B - 13, 1, 3, BK);
      R(x + 22, B - 10, 1, 4, "#C9CED6");
      R(x + 38, B - 8, 3, 2, BK);
      R(x + 40, B - 11, 3, 1, "#FFF6C8");
      R(x, B - 10, 2, 1, br ? "#FF3B30" : "#A01818");
      R(x + 4, B - 5, 35, 2, "#2A2F3A");
      R(x + 4, B - 9, 12, 5, "#1F2229");
      R(x + 28, B - 9, 12, 5, "#1F2229");
      tire(x + 9, B - 4, 4, f);
      tire(x + 34, B - 4, 4, f);
    }
    /* Toyota Fortuner: SUV hitam tinggi gagah, ban besar, rak atap krom */
    function dFortuner(x, B, br, f) {
      var BK = "#181A1F",
        C2 = "#5A5F6B",
        GL = "#2A3550";
      R(x + 1, B - 15, 45, 9, BK);
      R(x + 34, B - 17, 12, 2, BK);
      R(x + 45, B - 15, 2, 9, BK);
      R(x + 45, B - 14, 2, 5, "#8A909C");
      R(x + 45, B - 16, 2, 2, "#FFF6C8");
      R(x + 6, B - 25, 29, 10, BK);
      R(x + 8, B - 26, 24, 1, C2);
      R(x + 8, B - 24, 10, 6, GL);
      R(x + 19, B - 24, 8, 6, GL);
      R(x + 28, B - 24, 6, 6, GL);
      R(x + 34, B - 22, 2, 5, GL);
      R(x + 36, B - 19, 2, 3, GL);
      R(x + 9, B - 24, 3, 1, "#6C82B0");
      R(x + 29, B - 22, 3, 3, "#E8B890");
      R(x + 29, B - 23, 3, 1, "#2B1B14");
      R(x, B - 10, 3, 4, C2);
      R(x + 44, B - 9, 3, 3, C2);
      R(x, B - 14, 2, 4, br ? "#FF3B30" : "#9A1F25");
      R(x + 3, B - 12, 41, 1, C2);
      R(x + 20, B - 14, 2, 1, "#8A909C");
      R(x + 5, B - 12, 13, 6, "#0E0F13");
      R(x + 31, B - 12, 13, 6, "#0E0F13");
      tire(x + 11, B - 5, 5, f);
      tire(x + 37, B - 5, 5, f);
    }
    /* scooter matic merah dengan pengendara */
    function dVario(x, B, br, f) {
      scooter(x + 1, f, B, "#A82A2A", "#D65A5A", 0);
      rider(x + 1, B, "#2B2B33", "#2F6B4F", "#33415C");
    }
    var KIND = {
      ninja: { len: 31, vm: 100, draw: dNinja },
      harley: { len: 40, vm: 88, draw: dHarley },
      porsche: { len: 43, vm: 96, draw: dPorsche },
      fortuner: { len: 47, vm: 84, draw: dFortuner },
      vario: { len: 32, vm: 82, draw: dVario },
    };

    /* ===== Simulasi lalu lintas (dihitung sekali di awal, deterministik) =====
       lajur 0 (atas, y 129-137) -> KANAN, lajur 1 (bawah, y 139-149) -> KIRI.
       Aturan: tidak ada yang pindah lajur / menyalip, tiap kendaraan menjaga jarak aman dari
       yang di depannya (termasuk dari motor Indira), dan berhenti di garis henti saat lampu
       merah / kuning (lajur atas berhenti sebelum zebra di x=644, lajur bawah di x=664). */
    var DT = 33,
      NS = Math.ceil(L / DT) + 3,
      BRK = 130,
      ACC = 65,
      VS = [];
    /* [waktu muncul (ms), lajur, jenis]. Lajur atas selalu muncul DI BELAKANG motor Indira. */
    var SCH = [
      [8200, 1, "porsche"],
      [7800, 0, "ninja"],
      [9400, 1, "vario"],
      [8700, 0, "fortuner"],
      [10400, 1, "ninja"],
      [9600, 0, "harley"],
      [11600, 1, "fortuner"],
      [12800, 1, "harley"],
      [13700, 1, "porsche"],
      [17600, 1, "vario"],
      [18000, 0, "porsche"],
      [19500, 1, "porsche"],
      [22000, 1, "fortuner"],
      [23500, 0, "vario"],
      [24500, 1, "ninja"],
      [26500, 0, "fortuner"],
      [27200, 1, "harley"],
    ];
    function simulate() {
      var dt = DT / 1000,
        k,
        n,
        i,
        v,
        u,
        T,
        m,
        m2,
        ls,
        av,
        x0,
        ok,
        gp,
        bg,
        bv,
        vt,
        lg,
        dv;
      SCH.forEach(function (s) {
        var K = KIND[s[2]];
        VS.push({
          st: s[0],
          lane: s[1],
          K: K,
          len: K.len,
          vm: K.vm * (s[1] ? 1 : 1.25),
          act: 0,
          done: 0,
          x: 0,
          v: 0,
          nv: 0,
          br: 0,
          P: new Float32Array(NS).fill(NaN),
          B: new Uint8Array(NS),
        });
      });
      for (k = 0; k < NS; k++) {
        T = k * DT;
        m = tline(T);
        m2 = tline(T + DT);
        ls = lightAt(T);
        av = { on: m.t >= 4200 && m.s2 < 0.5, x: m.ax, v: (m2.ax - m.ax) / dt };
        /* muncul di luar layar, hanya kalau ruangnya kosong */
        for (n = 0; n < VS.length; n++) {
          v = VS[n];
          if (v.act || v.done || T < v.st) continue;
          x0 = v.lane ? m.cam + W + 40 : m.cam - v.len - 40;
          ok = true;
          for (i = 0; i < VS.length; i++) {
            u = VS[i];
            if (!u.act || u.lane !== v.lane) continue;
            if (Math.max(u.x - (x0 + v.len), x0 - (u.x + u.len)) < 30) ok = false;
          }
          if (ok) {
            v.act = 1;
            v.x = x0;
            v.v = v.vm * 0.8;
          }
        }
        /* hitung kecepatan baru */
        for (n = 0; n < VS.length; n++) {
          v = VS[n];
          if (!v.act) continue;
          bg = 1e9;
          bv = 0;
          for (i = 0; i < VS.length; i++) {
            u = VS[i];
            if (u === v || !u.act || u.lane !== v.lane) continue;
            gp = v.lane ? v.x - (u.x + u.len) : u.x - (v.x + v.len);
            if (gp >= -1 && gp < bg) {
              bg = gp;
              bv = u.v;
            }
          }
          if (!v.lane && av.on) {
            gp = av.x - 2 - (v.x + v.len);
            if (gp >= -1 && gp < bg) {
              bg = gp;
              bv = av.v;
            }
          }
          vt = v.vm;
          if (bg < 1e9)
            vt = Math.min(vt, Math.sqrt(bv * bv + 2 * BRK * Math.max(0, bg - 8 - 0.15 * v.v)));
          lg = v.lane ? v.x - 664 : 644 - (v.x + v.len);
          if (ls !== 2 && lg > -3 && (v.v < 3 || lg >= ((v.v * v.v) / (2 * BRK)) * 0.8))
            vt = Math.min(vt, Math.sqrt(2 * BRK * Math.max(0, lg - 2 - 0.15 * v.v)));
          dv = vt - v.v;
          v.nv = Math.max(0, v.v + Math.max(-BRK * dt, Math.min(ACC * dt, dv)));
          v.br = dv < -4 || v.nv < 2 ? 1 : 0;
        }
        /* simpan posisi, lalu geser */
        for (n = 0; n < VS.length; n++) {
          v = VS[n];
          if (!v.act) continue;
          v.P[k] = v.x;
          v.B[k] = v.br;
          v.v = v.nv;
          v.x += (v.lane ? -1 : 1) * v.v * dt;
          if (v.lane ? v.x + v.len < m.cam - 90 : v.x > m.cam + W + 90) {
            v.act = 0;
            v.done = 1;
          }
        }
      }
    }
    simulate();
    function drawTraffic(T, cam, lane) {
      var q = T / DT,
        i = q | 0,
        fr = q - i,
        n,
        v,
        a,
        b,
        x,
        sx,
        mg,
        f;
      for (n = 0; n < VS.length; n++) {
        v = VS[n];
        if (v.lane !== lane) continue;
        a = v.P[i];
        b = v.P[i + 1];
        if (a !== a && b !== b) continue;
        x = a !== a ? b : b !== b ? a : a + (b - a) * fr;
        sx = Math.round(x - cam);
        if (sx < -60 || sx > W + 20) continue;
        mg = a === a && b === b && Math.abs(b - a) > 0.12;
        f = mg ? ((T / 90) | 0) % 2 : 0;
        g.save();
        if (lane) {
          g.translate(2 * sx + v.len, 0);
          g.scale(-1, 1);
        }
        v.K.draw(sx, lane ? 148 : 136, v.B[i], f);
        g.restore();
      }
    }

    function frame(T) {
      var m = tline(T),
        t = m.t,
        Tt = m.Tt,
        paused = m.paused,
        cam = m.cam;
      g.clearRect(0, 0, W, 160);
      g.globalAlpha = T < 500 ? T / 500 : T > L - 800 ? (L - T) / 800 : 1;
      var i,
        ox = 340 + CF - cam;
      sun(262, 28, T);
      var CY = [16, 44, 26, 58, 12],
        CK = [0, 1, 2, 0, 2];
      for (i = 0; i < 5; i++)
        cloud(
          ((((T / 300 + i * 120 - cam * 0.3) % 600) + 600) % 600) - 80,
          CY[i],
          CK[i],
        );
      if (cam < 200) {
        g.save();
        g.translate(Math.round(-cam), 0);
        school();
        g.restore();
      }
      var open = t > 24800 && t < 27500;
      if (ox < W + 30) office(ox, open);
      TS.forEach(function (d, n) {
        var tx = d[0] - cam;
        if (tx > -40 && tx < W + 10) tree(tx, d[1], d[2], d[3], n);
      });
      light(666 - cam - 4, lightAt(T));
      R(0, 122, W, 6, "#CDBF9F");
      R(0, 122, W, 1, "#E6DCC2");
      R(0, 128, W, 22, "#4B4F5E");
      R(0, 150, W, 2, "#3A3E4B");
      for (i = 0; i < 4; i++) R(646 - cam, 130 + i * 5, 16, 3, "#E8E2C8");
      var off = Math.round(cam) % 16;
      for (i = -1; i < 31; i++) R(i * 16 - off, 138, 8, 1, "#E8E2C8");

      /* urutan gambar: siswa, lajur atas (jauh), lajur bawah (dekat), lalu Indira PALING DEPAN */
      if (cam < 260) drawStudents(T, cam);
      drawTraffic(T, cam, 0);
      drawTraffic(T, cam, 1);

      var s2 = m.s2,
        pp = m.pp,
        dx = ox - 62,
        sx = m.sx,
        sy = m.sy;
      var mv = t > 6200 && t < 17200 && !paused,
        pm = mv || (t > 2400 && t < 4200),
        wf = pm ? ((t / 70) | 0) % 2 : 0,
        bob = (mv ? -(((t / 120) | 0) % 2) : 0) + sy,
        f = ((T / 140) | 0) % 2,
        du = Tt - TP;
      /* sein kiri berkedip: bersiap jalan dari tepi, dan saat mendekati / masuk area kantor */
      var bl =
        ((t > 5800 && t < 6700) || (t > 15300 && t < 17200)) &&
        !(((T / 250) | 0) % 2);
      /* nengok: sebelum berangkat, saat berhenti di lampu merah, sebelum belok ke kantor */
      var lkw = T > 1900 && T < 2300 ? 1 : 0,
        lkr =
          (t > 5600 && t < 5950) ||
          (paused && ((du > 900 && du < 1500) || (du > 2700 && du < 3200))) ||
          (t > 15600 && t < 15950)
            ? 1
            : 0,
        lkd = t > 17400 && t < 17750 ? 1 : 0;
      if (T < 3500) scooterFront(222, 125);
      else if (t < 17200) scooter(sx, wf, GY + bob, 0, 0, bl);
      else scooterFront(ox - 36, 127);
      var cu = function (y) {
        return ox - 13 + Math.sin(((118 - y) / 4) * 0.9) * 8 - 4;
      };
      var gy = GY + sy + 2;
      if (T < 3500) girl(86 + (T / 3500) * 126, 128, f, 0, false, false, lkw);
      else if (T < 3900) girl(212 + (10 * (T - 3500)) / 400, 128, 0, 0, false, false, 0);
      else if (t < 4200) girl(sx + 10, gy, f, 0, false, true, 0);
      else if (t < 6200) {
        girl(sx + 10, gy, 0, t > 5300 ? 1 : 0, false, false, lkr);
        if (t > 4800 && t < 5800) spark(sx + 10, gy, t);
      } else if (t < 17200) girl(sx + 6, GY + bob - 12, 0, 1, true, false, lkr);
      else if (t < 18000) girl(dx, 127, 0, 3, false, false, lkd);
      else if (t < 18800) {
        girl(dx, 127, 0, t > 18400 ? 2 : 3, false);
        spark(dx, 127, t);
      } else if (t < 19800)
        girl(dx + ((cu(127) - dx) * (t - 18800)) / 1000, 127, f, 2, false);
      else if (t < 24000) {
        var yy = 127 - ((t - 19800) / 4200) * 49;
        girl(cu(yy), yy, f, 2, false);
      } else if (t < 26000)
        girl(
          cu(78) + ((ox + 100 - cu(78)) * (t - 24000)) / 2000,
          78,
          f,
          2,
          false,
        );
      if (mv) R(sx - 4 - (((t / 100) % 3) | 0) * 3, GY + sy - 3, 3, 2, "#D8D2C0");
      for (i = 0; i < 20; i++) {
        var lx = (i * 47 + T / 22 + Math.sin(T / 400 + i) * 6) % W,
          ly = (T / 28 + i * 37) % 150;
        leaf(lx | 0, ly | 0, i % 3, LC[i % 6]);
      }
      g.globalAlpha = 1;
    }
    var t0 = performance.now(),
      still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function loop(now) {
      if (scrollY < innerHeight && !document.hidden) frame((now - t0) % L);
      requestAnimationFrame(loop);
    }
    if (still) frame(15500);
    else requestAnimationFrame(loop);
  }
})();
