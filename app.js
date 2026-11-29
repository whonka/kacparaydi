(function () {
  "use strict";

  var AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

  function parseSeries(str) {
    var map = {};
    str.trim().split(/\s+/).forEach(function (p) {
      var i = p.indexOf(":");
      map[p.slice(0, i)] = parseFloat(p.slice(i + 1));
    });
    return map;
  }

  var D = window.KP_DATA;
  var TRY = parseSeries(D.TRY);
  var CPI = parseSeries(D.CPI);
  // Ekim 2025 ABD enflasyon verisi yayımlanmadı: Eylül ve Kasım ortalaması.
  if (CPI["2025-10"] === undefined && CPI["2025-09"] && CPI["2025-11"]) {
    CPI["2025-10"] = (CPI["2025-09"] + CPI["2025-11"]) / 2;
  }

  var months = Object.keys(TRY).filter(function (k) { return CPI[k] !== undefined; }).sort();
  var FIRST = months[0];
  var LAST = months[months.length - 1];
  var FIRST_YEAR = +FIRST.slice(0, 4);
  var LAST_YEAR = +LAST.slice(0, 4);

  function key(y, m) { return y + "-" + (m < 10 ? "0" : "") + m; }
  function monthName(k) { return AYLAR[+k.slice(5, 7) - 1] + " " + k.slice(0, 4); }

  // Belirli ay ya da yıl ortalaması için kur ve CPI
  function periodValues(year, month) {
    if (month) {
      var k = key(year, month);
      if (TRY[k] === undefined || CPI[k] === undefined) return null;
      return { rate: TRY[k], cpi: CPI[k], label: monthName(k), months: 1 };
    }
    var r = 0, c = 0, n = 0;
    for (var m = 1; m <= 12; m++) {
      var kk = key(year, m);
      if (TRY[kk] !== undefined && CPI[kk] !== undefined) { r += TRY[kk]; c += CPI[kk]; n++; }
    }
    if (!n) return null;
    return { rate: r / n, cpi: c / n, label: year + " yılı ortalaması", months: n };
  }

  // Ana hesap: TL (o zaman) -> $ (o zaman) -> $ (bugünün doları) -> TL (bugün)
  function compute(amountTL, year, month, rateNow) {
    var p = periodValues(year, month);
    if (!p) return null;
    var cpiNow = CPI[LAST];
    var usdThen = amountTL / p.rate;
    var usdToday = usdThen * (cpiNow / p.cpi);
    var tlToday = usdToday * rateNow;
    return {
      period: p,
      usdThen: usdThen,
      usdToday: usdToday,
      tlToday: tlToday,
      tlNominalRate: usdThen * rateNow,
      usInflation: cpiNow / p.cpi - 1,
      multiple: tlToday / amountTL
    };
  }

  // "3 milyon", "250 bin", "1,5 milyar", "3.000.000", "3m", "2,5k"
  function parseAmount(text) {
    if (!text) return NaN;
    var s = text.toLocaleLowerCase("tr-TR").replace(/₺|tl|lira/g, "").trim();
    var mult = 1;
    var units = [
      [/(milyar|mlyr|b)$/, 1e9],
      [/(milyon|mln|m)$/, 1e6],
      [/(bin|k)$/, 1e3]
    ];
    for (var i = 0; i < units.length; i++) {
      if (units[i][0].test(s)) { mult = units[i][1]; s = s.replace(units[i][0], "").trim(); break; }
    }
    s = s.replace(/\s/g, "");
    if (!s) return mult > 1 ? mult : NaN;
    // Türkçe biçim: nokta binlik, virgül ondalık
    if (s.indexOf(",") >= 0) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, "");
    }
    if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
    return parseFloat(s) * mult;
  }

  window.KP = {
    AYLAR: AYLAR, TRY: TRY, CPI: CPI, LAST: LAST, FIRST: FIRST,
    FIRST_YEAR: FIRST_YEAR, LAST_YEAR: LAST_YEAR,
    monthName: monthName, periodValues: periodValues, compute: compute, parseAmount: parseAmount
  };
})();
