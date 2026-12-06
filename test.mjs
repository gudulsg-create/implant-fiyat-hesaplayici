// Hesap motorunu sınar. Euro kalemleri girilen kurla yuvarlamasız çevrilir.
// Beklenen değerler elle hesaplandı (kur 55 TL, ameliyathane 5.500 TL/üye).
// Çalıştırma: node test.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const kod = html.match(/<script id="hesap">([\s\S]*?)<\/script>/)[1];
const { hesapla } = new Function(kod + "\nreturn { hesapla };")();

const temel = { euroKuru: 55, ameliyathaneBirim: 5500, protezBirim: 4800, multi: 0, locator: 0, sinusTaraf: 0 };
const t = (ad, girdi, beklenen) => {
  const s = hesapla({ ...temel, ...girdi });
  assert.equal(s.toplam, beklenen, `${ad}: ${s.toplam} != ${beklenen}`);
  assert.equal(Math.round((s.vezne + s.firma + s.protez) * 100) / 100, s.toplam, `${ad}: kalemler toplamı tutmuyor`);
  console.log("ok", ad, s.toplam);
  return s;
};

// Tek üye: ameliyathane 5.500 + protez 4.800 = 10.300 + implant
t("Tek üye İmplance", { marka: "implance", implant: 1, protezUye: 1 }, 10300 + 3200);
t("Tek üye Swiss", { marka: "swiss", implant: 1, protezUye: 1 }, 10300 + 135 * 55);       // 17.725
t("Tek üye Neodent", { marka: "neodent", implant: 1, protezUye: 1 }, 10300 + 100 * 55);   // 15.800
t("Tek üye Medentika", { marka: "medentika", implant: 1, protezUye: 1 }, 10300 + 170 * 55); // 19.650
t("Tek üye Straumann", { marka: "straumann", implant: 1, protezUye: 1 }, 10300 + 340 * 55); // 29.000

// All-on-Four: 8 implant (44.000) + 24 üye protez (115.200) = 159.200 + firma
t("AoF İmplance", { marka: "implance", implant: 8, protezUye: 24, multi: 4 }, 159200 + 25600 + 3600); // listedeki 188.400 ile aynı
t("AoF Swiss", { marka: "swiss", implant: 8, protezUye: 24 }, 159200 + 1080 * 55);
t("AoF Neodent", { marka: "neodent", implant: 8, protezUye: 24 }, 159200 + 800 * 55);
t("AoF Medentika", { marka: "medentika", implant: 8, protezUye: 24, multi: 4 }, 159200 + 1460 * 55);
t("AoF Straumann", { marka: "straumann", implant: 8, protezUye: 24, multi: 4 }, 159200 + 2840 * 55);

// All-on-Six: 12 implant (66.000) + 24 üye protez (115.200) = 181.200 + firma
t("AoS İmplance", { marka: "implance", implant: 12, protezUye: 24 }, 181200 + 38400); // listedeki 219.600 ile aynı
t("AoS Swiss", { marka: "swiss", implant: 12, protezUye: 24 }, 181200 + 1620 * 55);
t("AoS Neodent", { marka: "neodent", implant: 12, protezUye: 24 }, 181200 + 1200 * 55);
t("AoS Medentika", { marka: "medentika", implant: 12, protezUye: 24 }, 181200 + 2040 * 55);
t("AoS Straumann", { marka: "straumann", implant: 12, protezUye: 24 }, 181200 + 4080 * 55);

// Ek işlemler: sinüs lift 3.600 TL ve sert doku greftleme 3.600 TL vezneye.
// Firma malzemeleri (Aralık 2026): greft 0,5 cc 40 €, 1 cc 80 €, 2 cc 160 €, kollajen membran 15x20 70 €,
// perikard membran 25x30 90 €, pin 15 €, vida 15 €, bone scraper 75 €.
const e = t("Sinüs + 1 cc + perikard", { marka: "implance", implant: 0, protezUye: 0, sinusTaraf: 1, greft1: 1, membranPerikard: 1 }, 3600 + 170 * 55);
assert.equal(e.vezne, 3600);
assert.equal(e.firma, 9350); // (80 + 90) € × 55
assert.equal(e.implantTL, 0);
const f = t("Sert doku + hepsi", { marka: "straumann", implant: 1, protezUye: 1, sertDoku: 2, greftYarim: 1, greft2: 1, membranKollajen: 1, pin: 4, vida: 2, scraper: true }, 12700 + 775 * 55 + 4800);
assert.equal(f.vezne, 5500 + 2 * 3600);
assert.equal(f.firma, 42625); // (340 + 40 + 160 + 70 + 4×15 + 2×15 + 75) € = 775 € × 55

// Taksit yalnız implant ücretine: İmplance ve Swiss 2 veya 3, diğerleri 2 veya Ziraat ile 8
const ti = hesapla({ ...temel, marka: "implance", implant: 3, protezUye: 3, multi: 2 });
assert.equal(ti.implantTL, 9600); // multi dahil değil
assert.deepEqual(ti.taksitler.map(x => [x.n, x.aylik]), [[2, 4800], [3, 3200]]);
const ts = hesapla({ ...temel, marka: "swiss", implant: 1, protezUye: 1 });
assert.deepEqual(ts.taksitler.map(x => [x.n, x.aylik]), [[2, 3712.5], [3, 2475]]); // 135 € × 55 = 7.425
const tm = hesapla({ ...temel, marka: "medentika", implant: 2, protezUye: 2, greft1: 1 });
assert.equal(tm.implantTL, 18700); // 2 × 170 € × 55, greft dahil değil
assert.deepEqual(tm.taksitler.map(x => [x.n, x.aylik, x.not !== ""]), [[2, 9350, false], [8, 2337.5, true]]);
console.log("ok taksit seçenekleri");


// Yuvarlama yok: kesirli kurda kuruş korunur
const k = t("Kesirli kur", { marka: "swiss", implant: 1, protezUye: 1, euroKuru: 50.3 }, 17090.5);
assert.equal(k.firma, 6790.5); // 135 € × 50,3

// 3.700 TL protez seçeneği ve kalem dağılımı
const s = t("3.700 seçeneği", { marka: "implance", implant: 2, protezUye: 3, protezBirim: 3700 }, 2 * 3200 + 2 * 5500 + 3 * 3700);
assert.equal(s.vezne, 11000);
assert.equal(s.firma, 6400);
assert.equal(s.protez, 11100);
assert.equal(s.ameliyatGunu, 11000 + 6400); // ameliyat günü = vezne + firma
console.log("ok ameliyat günü toplamı");
console.log("TÜM TESTLER GEÇTİ");
