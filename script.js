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
     Alur: keluar sekolah > pakai jaket+helm > jalanan (kamera bergeser) > kantor muncul >
     tiba, ganti baju kerja > naik tangga melingkar ke lantai 2. Suasana musim gugur. */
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
    /* Yamaha Grand Filano navy: jok coklat, lampu bulat, spion, knalpot silver */
    function scooter(x, f, bob) {
      var y = GY + bob,
        N = "#1D2F6F",
        N2 = "#34489A";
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
    }
    /* o: 0 seragam SMA (kemeja abu muda, rok biru keabuan, dasi 2 garis), 1 jaket coklat + helm putih,
          3 jaket coklat tanpa helm, 2 baju kerja rapi. */
    function girl(x, y, f, o, sit, push) {
      var skin = "#F2C6A0",
        hair = "#1A1414",
        shirt = o === 2 ? "#F4F1EA" : "#D8DDEA";
      var jk = o === 1 || o === 3 ? "#7A5638" : o === 2 ? "#1B2A4A" : 0,
        top = jk || shirt,
        skirt = o === 2 ? "#1C1C26" : "#7F96BA";
      if (o === 1) {
        R(x - 1, y - 19, 3, 12, hair);
        R(x + 1, y - 26, 8, 7, "#F5F5F5");
        R(x + 5, y - 22, 4, 4, skin);
        R(x + 5, y - 23, 4, 1, "#9FB2C8");
        R(x + 1, y - 20, 4, 1, "#D6D6D6");
      } else {
        R(x - 1, y - 22, 3, 15, hair);
        R(x + 1, y - 24, 7, 3, hair);
        R(x + 2, y - 21, 6, 4, skin);
        R(x + 5, y - 20, 3, 1, "#5B9E9A");
        R(x + 6, y - 20, 1, 1, "#222");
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
    /* ===== Suasana ramai: 6 siswa di sekolah + lalu lintas lajur kiri yang patuh lampu merah ===== */
    /* mirrored: gambar sprite yang menghadap kanan agar jadi menghadap kiri */
    function mirrored(x, w, draw) {
      g.save();
      g.translate(2 * x + w, 0);
      g.scale(-1, 1);
      draw();
      g.restore();
    }

    /* ---------- Siswa (seragam: kemeja putih keabuan + celana/rok biru keabuan) ----------
       L: skin, hair, st (gaya rambut), eye, skirt/pants, tall (tambahan tinggi px).
       sh = geser badan ke atas (dipakai saat "berbicara"). */
    function student(x, y, f, L, sh) {
      var e = L.tall || 0,
        ub = y - e - (sh || 0),
        a = f ? 1 : 0,
        ax = x + 4 + (f ? 1 : -1),
        top = "#EEF0F5",
        hr = L.hair;
      if (L.st === "long") R(x - 1, ub - 22, 3, y - 8 - (ub - 22), hr);
      if (L.st === "pony") {
        R(x - 1, ub - 22, 2, 7, hr);
        R(x - 1, ub - 23, 2, 1, "#A31621");
      }
      if (L.st === "bob") R(x, ub - 23, 3, 8, hr);
      R(x + 1, ub - 24, 7, L.st === "crop" ? 2 : 3, hr);
      if (L.st === "bule") {
        R(x + 1, ub - 25, 8, 2, hr);
        R(x + 7, ub - 23, 2, 2, hr);
      }
      if (L.st === "spiky") {
        R(x + 2, ub - 26, 1, 2, hr);
        R(x + 4, ub - 26, 1, 2, hr);
        R(x + 6, ub - 26, 1, 2, hr);
      }
      R(x + 2, ub - 21, 6, 4, L.skin);
      R(x + 6, ub - 20, 1, 1, L.eye || "#222");
      if (L.st === "bule") R(x + 7, ub - 18, 1, 1, "#E3A58A");
      R(x + 2, ub - 17, 5, 8 + e + (sh || 0), top);
      R(x + 3, ub - 17, 3, 1, "#fff");
      R(x + 4, ub - 16, 1, 5, "#7F8FB0");
      R(x + 4, ub - 14, 1, 1, "#2B3A66");
      R(x + 4, ub - 12, 1, 1, "#2B3A66");
      R(x + 2, y - 10, 5, 1, "#111");
      if (L.skirt) {
        R(x + 2, y - 9, 5, 3, L.skirt);
        R(x + 3 + a, y - 3, 1, 3, L.skin);
        R(x + 5 - a, y - 3, 1, 3, L.skin);
      } else {
        R(x + 2, y - 9, 5, 5, L.pants);
        R(x + 3 + a, y - 4, 1, 4, L.pants);
        R(x + 5 - a, y - 4, 1, 4, L.pants);
      }
      R(x + 3 + a, y - 1, 2, 1, "#111");
      R(x + 5 - a, y - 1, 2, 1, "#111");
      R(ax, ub - 16, 1, 2, top);
      R(ax, ub - 14, 1, 4, L.skin);
    }
    var SKIRT = "#7F96BA",
      PANTS = "#6A82A8";
    var BULE = {
        skin: "#F7D6B8",
        hair: "#E6C25A",
        eye: "#3B7BD8",
        st: "bule",
        pants: PANTS,
        tall: 2,
      },
      COWOK1 = { skin: "#E0AC7E", hair: "#1A1414", st: "crop", pants: PANTS },
      COWOK2 = { skin: "#F2C6A0", hair: "#3A2416", st: "spiky", pants: PANTS },
      BOB = { skin: "#F2C6A0", hair: "#1A1414", st: "bob", skirt: SKIRT },
      PANJANG = { skin: "#E8B88A", hair: "#2A1A12", st: "long", skirt: SKIRT },
      KUNCIR = { skin: "#F2C6A0", hair: "#4A2E1B", st: "pony", skirt: SKIRT };
    /* Jalan bolak-balik: dari x dunia a ke b dengan jeda berhenti di ujung. Mengembalikan posisi, arah, dan apakah sedang melangkah. */
    function stroll(a, b, per, off, T) {
      var u = ((T + off) % per) / per;
      if (u < 0.4) return { x: a + ((b - a) * u) / 0.4, dir: 1, mv: true };
      if (u < 0.5) return { x: b, dir: 1, mv: false };
      if (u < 0.9)
        return { x: b - ((b - a) * (u - 0.5)) / 0.4, dir: -1, mv: true };
      return { x: a, dir: -1, mv: false };
    }
    function drawStudent(x, y, f, L, dir, sh) {
      x = Math.round(x);
      if (dir > 0) student(x, y, f, L, sh);
      else
        mirrored(x, 9, function () {
          student(x, y, f, L, sh);
        });
    }
    /* 2 pasangan + 2 solo: pasangan ngobrol di tempat, pasangan jalan bareng, dua siswa jalan sendiri */
    function students(T, cam) {
      if (cam > 200) return;
      var Y = 127,
        f = ((T / 160) | 0) % 2,
        talk = ((T / 700) | 0) % 2,
        p,
        q;
      /* ngobrol di tempat (si bule + cewek bob), saling berhadapan, bergantian "bicara" */
      drawStudent(146 - cam, Y, 0, BULE, 1, talk ? 1 : 0);
      drawStudent(159 - cam, Y, 0, BOB, -1, talk ? 0 : 1);
      /* dua cewek jalan sambil ngobrol */
      p = stroll(24, 118, 16000, 0, T);
      drawStudent(p.x - cam, Y, p.mv ? f : 0, PANJANG, p.dir, 0);
      drawStudent(
        p.x - cam + (p.dir > 0 ? -13 : 13),
        Y,
        p.mv ? f : 0,
        KUNCIR,
        p.dir,
        0,
      );
      /* dua cowok jalan sendiri dengan kecepatan berbeda */
      p = stroll(60, 140, 15000, 2500, T);
      drawStudent(p.x - cam, Y, p.mv ? f : 0, COWOK1, p.dir, 0);
      q = stroll(170, 238, 11000, 6000, T);
      drawStudent(q.x - cam, Y, q.mv ? f : 0, COWOK2, q.dir, 0);
    }

    /* ---------- Kendaraan (semua sprite menghadap kanan, y = dasar roda) ---------- */
    function tire(cx, cy, r, rim) {
      blob(cx, cy, r, r, "#101216");
      blob(cx, cy, r - 2, r - 2, rim || "#C7CCD4");
      R(cx, cy, 1, 1, "#101216");
    }
    /* Ninja sport: navy #142850 + aksen biru elektrik, pengendara jaket hitam + helm full-face (p 28) */
    function ninja(x, y) {
      var N = "#142850",
        E = "#2E7BFF",
        K = "#0F1115";
      R(x - 3, y - 8, 2, 2, "#C7CCD4");
      R(x - 2, y - 7, 10, 2, "#C7CCD4");
      tire(x + 5, y - 4, 4);
      tire(x + 23, y - 4, 4);
      R(x + 9, y - 8, 8, 3, "#2A2F3A");
      R(x, y - 13, 4, 2, N);
      R(x + 1, y - 12, 9, 3, N);
      R(x + 4, y - 11, 6, 1, K);
      R(x + 9, y - 13, 8, 3, N);
      R(x + 15, y - 12, 9, 5, N);
      R(x + 22, y - 10, 6, 3, N);
      R(x + 9, y - 11, 16, 1, E);
      R(x + 16, y - 9, 8, 1, E);
      R(x + 17, y - 15, 4, 3, "#A9D6EE");
      R(x + 20, y - 13, 2, 2, "#A9D6EE");
      R(x + 26, y - 10, 2, 2, "#FFF6C8");
      R(x + 23, y - 8, 1, 4, "#9AA0A8");
      R(x + 6, y - 19, 7, 4, K);
      R(x + 6, y - 15, 5, 3, K);
      R(x + 12, y - 16, 7, 2, K);
      R(x + 9, y - 12, 4, 3, K);
      R(x + 11, y - 9, 2, 2, K);
      R(x + 12, y - 8, 3, 1, "#222");
      R(x + 13, y - 24, 5, 5, "#1B1F28");
      R(x + 16, y - 23, 2, 2, "#A9D6EE");
      R(x + 13, y - 21, 5, 1, E);
    }
    /* Harley-Davidson cruiser: merah crimson #9B111E + krom #D8DEE9, ape hanger, knalpot ganda, jaket kulit + helm half-face (p 34) */
    function harley(x, y) {
      var C = "#9B111E",
        S = "#D8DEE9",
        K = "#14161C";
      R(x - 2, y - 7, 15, 1, S);
      R(x - 2, y - 5, 15, 1, S);
      tire(x + 5, y - 4, 4, S);
      tire(x + 29, y - 4, 4, S);
      R(x + 4, y - 9, 22, 3, "#2A2F3A");
      R(x + 12, y - 9, 5, 3, S);
      R(x, y - 11, 10, 2, C);
      R(x - 1, y - 10, 3, 3, C);
      R(x + 8, y - 12, 6, 2, K);
      R(x + 13, y - 13, 10, 3, C);
      R(x + 22, y - 12, 2, 2, C);
      R(x + 25, y - 9, 8, 2, C);
      R(x + 26, y - 13, 1, 4, S);
      R(x + 27, y - 9, 1, 5, S);
      R(x + 24, y - 15, 2, 2, S);
      R(x + 23, y - 20, 5, 1, S);
      R(x + 23, y - 19, 1, 4, S);
      R(x + 28, y - 14, 5, 5, S);
      R(x + 29, y - 13, 3, 3, "#FFF6C8");
      R(x + 9, y - 18, 5, 7, K);
      R(x + 13, y - 17, 10, 1, K);
      R(x + 22, y - 19, 2, 3, K);
      R(x + 11, y - 12, 7, 2, K);
      R(x + 17, y - 10, 2, 5, K);
      R(x + 17, y - 6, 3, 2, "#111");
      R(x + 11, y - 22, 5, 3, K);
      R(x + 13, y - 19, 3, 2, "#F2C6A0");
      R(x + 14, y - 20, 2, 1, "#222");
    }
    /* Porsche 911 coupe: putih #F8F9FA, aksen hitam/kaca gelap, velg sport (p 48, t 17) */
    function porsche(x, y) {
      var W = "#F8F9FA",
        G = "#1B2430",
        sh = "#C9CED6";
      R(x + 5, y - 9, 11, 5, G);
      R(x + 32, y - 9, 11, 5, G);
      R(x + 14, y - 17, 13, 1, W);
      R(x + 12, y - 16, 17, 1, W);
      R(x + 10, y - 15, 22, 1, W);
      R(x + 8, y - 14, 26, 1, W);
      R(x + 1, y - 13, 34, 1, W);
      R(x + 1, y - 12, 40, 1, W);
      R(x + 1, y - 11, 44, 1, W);
      R(x + 1, y - 10, 46, 1, W);
      R(x, y - 9, 48, 4, W);
      R(x + 2, y - 5, 45, 1, G);
      R(x + 14, y - 16, 6, 1, G);
      R(x + 21, y - 16, 6, 1, G);
      R(x + 12, y - 15, 8, 1, G);
      R(x + 21, y - 15, 9, 1, G);
      R(x + 10, y - 14, 10, 1, G);
      R(x + 21, y - 14, 11, 1, G);
      R(x + 20, y - 13, 1, 5, sh);
      R(x, y - 13, 5, 1, G);
      R(x, y - 10, 2, 2, "#E02");
      R(x + 41, y - 13, 5, 1, W);
      R(x + 42, y - 12, 4, 3, "#FFF6C8");
      R(x + 44, y - 8, 4, 2, G);
      R(x + 33, y - 11, 3, 1, G);
      tire(x + 10, y - 4, 4, "#9AA0A8");
      tire(x + 37, y - 4, 4, "#9AA0A8");
    }
    /* Toyota Fortuner SUV: hitam glossy #181A1F + krom/abu gelap, ban besar, bodi tinggi gagah (p 52, t 22) */
    function fortuner(x, y) {
      var B = "#181A1F",
        D = "#3A3E48",
        C = "#9AA0A8";
      R(x + 5, y - 12, 13, 7, "#0C0D10");
      R(x + 35, y - 12, 13, 7, "#0C0D10");
      R(x + 8, y - 23, 28, 1, C);
      R(x + 8, y - 22, 29, 1, B);
      R(x + 7, y - 21, 32, 1, B);
      R(x + 6, y - 20, 35, 5, B);
      R(x + 40, y - 19, 3, 1, B);
      R(x + 40, y - 18, 5, 1, B);
      R(x + 40, y - 17, 7, 1, B);
      R(x + 40, y - 16, 11, 1, B);
      R(x + 1, y - 15, 51, 6, B);
      R(x + 9, y - 21, 10, 6, "#2B3340");
      R(x + 21, y - 21, 10, 6, "#2B3340");
      R(x + 32, y - 20, 5, 5, "#2B3340");
      R(x + 20, y - 21, 1, 6, B);
      R(x + 9, y - 14, 30, 1, "#2A2D35");
      R(x + 8, y - 9, 32, 1, D);
      R(x + 18, y - 17, 2, 1, C);
      R(x + 39, y - 18, 2, 2, B);
      R(x + 49, y - 15, 3, 2, "#FFF6C8");
      R(x + 50, y - 13, 2, 4, D);
      R(x + 50, y - 11, 2, 1, C);
      R(x, y - 14, 2, 3, "#E02");
      tire(x + 11, y - 5, 5, C);
      tire(x + 41, y - 5, 5, C);
    }
    /* Vespa klasik krem (p 24) sebagai variasi */
    function vespa(x, y) {
      var C = "#EFE2B8";
      tire(x + 5, y - 3, 3);
      tire(x + 20, y - 3, 3);
      R(x + 3, y - 14, 10, 2, C);
      R(x + 2, y - 12, 14, 7, C);
      R(x + 17, y - 16, 3, 11, C);
      R(x + 10, y - 5, 8, 2, "#D8C998");
      R(x + 17, y - 8, 7, 2, C);
      R(x + 4, y - 16, 8, 2, "#8B5A2B");
      R(x + 18, y - 19, 5, 1, "#999");
      R(x + 20, y - 18, 3, 2, "#FFF6C8");
      R(x + 8, y - 25, 4, 4, "#C33");
      R(x + 9, y - 21, 3, 1, "#F2C6A0");
      R(x + 6, y - 21, 6, 6, "#4A7A8C");
      R(x + 11, y - 19, 7, 1, "#4A7A8C");
      R(x + 8, y - 15, 3, 5, "#3A3E48");
      R(x + 10, y - 10, 2, 5, "#3A3E48");
    }
    var KIND = {
      n: { len: 28, vmax: 0.115, draw: ninja },
      h: { len: 34, vmax: 0.085, draw: harley },
      p: { len: 48, vmax: 0.1, draw: porsche },
      f: { len: 52, vmax: 0.08, draw: fortuner },
      v: { len: 24, vmax: 0.07, draw: vespa },
    };

    /* ---------- Simulasi lalu lintas (lajur kiri) ----------
       Lajur atas (jauh)  : bergerak KANAN, dasar roda y = 136, berhenti sebelum zebra cross di x dunia 635.
       Lajur bawah (dekat): bergerak KIRI,  dasar roda y = 148, berhenti sebelum zebra cross di x dunia 670.
       Lampu: ls 0 merah, 1 kuning, 2 hijau. Kendaraan mengerem halus, antre dengan jarak aman, lalu jalan satu per satu. */
    /* rencana kemunculan: [waktu ms, jenis]  n=Ninja h=Harley p=Porsche f=Fortuner v=Vespa */
    var LANE = [
        {
          dir: 1,
          y: 136,
          stop: 635,
          i: 0,
          plan: [
            [800, "n"],
            [3000, "p"],
            [5400, "f"],
            [7200, "h"],
            [11500, "v"],
            [14500, "p"],
            [17000, "f"],
            [22000, "h"],
            [26500, "n"],
            [30500, "f"],
          ],
        },
        {
          dir: -1,
          y: 148,
          stop: 670,
          i: 0,
          plan: [
            [1600, "f"],
            [4200, "h"],
            [7000, "p"],
            [9300, "n"],
            [11500, "h"],
            [15500, "n"],
            [19000, "f"],
            [23500, "p"],
            [28000, "h"],
          ],
        },
      ],
      cars = [],
      simT = -1,
      ACC = 0.00005,
      DEC = 0.0001,
      GAP = 7;
    /* u = posisi muka kendaraan searah gerak (kanan: x+len, kiri: -x) supaya satu rumus untuk dua arah */
    function frontU(c) {
      return c.dir > 0 ? c.x + c.len : -c.x;
    }
    function trafficStep(T, cam, ls) {
      var i, k, c, dt;
      if (simT < 0 || T < simT) {
        cars = [];
        simT = T;
        LANE.forEach(function (l) {
          l.i = 0;
        });
      }
      dt = Math.min(T - simT, 40);
      simT = T;
      LANE.forEach(function (l, n) {
        /* munculkan kendaraan baru di luar layar bila ruang masih kosong */
        if (l.i < l.plan.length && simT >= l.plan[l.i][0]) {
          var kd = KIND[l.plan[l.i][1]],
            x = l.dir > 0 ? cam - 70 - kd.len : cam + W + 70,
            ok = true;
          cars.forEach(function (o) {
            if (o.lane === n && Math.abs(o.x - x) < o.len + kd.len + 24)
              ok = false;
          });
          if (ok) {
            cars.push({
              lane: n,
              dir: l.dir,
              x: x,
              len: kd.len,
              vmax: kd.vmax,
              draw: kd.draw,
              v: kd.vmax,
            });
            l.i++;
          }
        }
        /* urutkan dari yang paling depan, lalu atur kecepatan tiap kendaraan */
        var line = cars
          .filter(function (o) {
            return o.lane === n;
          })
          .sort(function (a, b) {
            return frontU(b) - frontU(a);
          });
        line.forEach(function (o, idx) {
          var u = frontU(o),
            stopU = l.dir > 0 ? l.stop : -l.stop,
            d = 1e9,
            brake = (o.v * o.v) / (2 * DEC);
          if (idx > 0) d = frontU(line[idx - 1]) - line[idx - 1].len - u - GAP;
          var dl = stopU - u;
          if (dl >= -6 && (ls === 0 || (ls === 1 && brake <= dl + 4)))
            d = Math.min(d, Math.max(0, dl));
          var target = Math.min(o.vmax, Math.sqrt(2 * DEC * Math.max(0, d)));
          o.v += Math.max(-DEC * dt, Math.min(ACC * dt, target - o.v));
          if (o.v < 0.0005 && target < 0.002) o.v = 0;
          o.x += o.dir * o.v * dt;
        });
      });
      /* buang kendaraan yang sudah jauh di luar layar */
      cars = cars.filter(function (o) {
        return o.x + o.len > cam - 120 && o.x < cam + W + 120;
      });
    }
    function drawTraffic(cam) {
      [0, 1].forEach(function (n) {
        cars.forEach(function (o) {
          if (o.lane !== n) return;
          var x = Math.round(o.x - cam),
            y = LANE[n].y;
          if (x + o.len < -4 || x > W + 4) return;
          if (o.dir > 0) o.draw(x, y);
          else
            mirrored(x, o.len, function () {
              o.draw(x, y);
            });
        });
      });
    }
    function frame(T) {
      var Tt = T - 1500,
        t = Tt < TP ? Tt : Tt < TP + PZ ? TP : Tt - PZ,
        paused = Tt >= TP && Tt < TP + PZ;
      g.clearRect(0, 0, W, 160);
      g.globalAlpha = T < 500 ? T / 500 : T > L - 800 ? (L - T) / 800 : 1;
      var i,
        E = function (q) {
          return (1 - Math.cos(cl(q) * Math.PI)) / 2;
        },
        cam = C1 * E((t - 6200) / 5000) + (CF - C1) * E((t - 11200) / 5000),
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
      var u = Tt - TP,
        ls = u < -1500 ? 2 : u < -700 ? 1 : u < 2400 ? 0 : u < 3400 ? 1 : 2;
      light(666 - cam - 4, ls);
      R(0, 122, W, 6, "#CDBF9F");
      R(0, 122, W, 1, "#E6DCC2");
      R(0, 128, W, 22, "#4B4F5E");
      R(0, 150, W, 2, "#3A3E4B");
      for (i = 0; i < 4; i++) R(646 - cam, 130 + i * 5, 16, 3, "#E8E2C8");
      var off = Math.round(cam) % 16;
      for (i = -1; i < 31; i++) R(i * 16 - off, 138, 8, 1, "#E8E2C8");
      students(T, cam);
      trafficStep(T, cam, ls);
      drawTraffic(cam);
      var s2 = cl((t - 16000) / 1200),
        pp = cl((t - 2400) / 1800),
        dx = ox - 62;
      var sx = 212 + 43 * pp + 20 * cl((t - 6200) / 1500) + 12 * s2,
        sy = -13 * (1 - pp) - 13 * s2;
      var mv = t > 6200 && t < 17200 && !paused,
        pm = mv || (t > 2400 && t < 4200),
        wf = pm ? ((t / 70) | 0) % 2 : 0,
        bob = (mv ? -(((t / 120) | 0) % 2) : 0) + sy,
        f = ((T / 140) | 0) % 2;
      if (T < 3500) scooterFront(222, 125);
      else if (t < 17200) scooter(sx, wf, bob);
      else scooterFront(ox - 36, 127);
      var cu = function (y) {
        return ox - 13 + Math.sin(((118 - y) / 4) * 0.9) * 8 - 4;
      };
      var gy = GY + sy + 2;
      if (T < 3500) girl(86 + (T / 3500) * 126, 127, f, 0, false);
      else if (T < 3900) girl(212 + (10 * (T - 3500)) / 400, 127, 0, 0, false);
      else if (t < 4200) girl(sx + 10, gy, f, 0, false, true);
      else if (t < 6200) {
        girl(sx + 10, gy, 0, t > 5300 ? 1 : 0, false);
        if (t > 4800 && t < 5800) spark(sx + 10, gy, t);
      } else if (t < 17200) girl(sx + 6, GY + bob - 12, 0, 1, true);
      else if (t < 18000) girl(dx, 127, 0, 3, false);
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
      if (mv) R(sx - 4 - (((t / 100) % 3) | 0) * 3, GY - 3, 3, 2, "#D8D2C0");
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
