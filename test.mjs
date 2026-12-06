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

// Ek işlemler: sinüs lift 3.600 TL ve sert doku greftleme 3.600 TL vezneye;
// greft 1 cc 90 €, 2 cc 180 €, membran 15x20 80 €, 20x30 90 €, bone scraper 75 € firmaya.
const e = t("Sinüs + 1 cc + 20x30", { marka: "implance", implant: 0, protezUye: 0, sinusTaraf: 1, greft1: 1, membranBuyuk: 1 }, 3600 + 180 * 55);
assert.equal(e.vezne, 3600);
assert.equal(e.firma, 9900);
const f = t("Sert doku + hepsi", { marka: "straumann", implant: 1, protezUye: 1, sertDoku: 2, greft2: 1, membranKucuk: 1, pin: 4, pinBirim: 10, scraper: true }, 12700 + 715 * 55 + 4800);
assert.equal(f.vezne, 5500 + 2 * 3600);
assert.equal(f.firma, 39325); // (340 + 180 + 80 + 40 + 75) € = 715 € × 55

// Yuvarlama yok: kesirli kurda kuruş korunur
const k = t("Kesirli kur", { marka: "swiss", implant: 1, protezUye: 1, euroKuru: 50.3 }, 17090.5);
assert.equal(k.firma, 6790.5); // 135 € × 50,3

// 3.600 TL seçeneği ve kalem dağılımı
const s = t("3.600 seçeneği", { marka: "implance", implant: 2, protezUye: 3, protezBirim: 3600 }, 2 * 3200 + 2 * 5500 + 3 * 3600);
assert.equal(s.vezne, 11000);
assert.equal(s.firma, 6400);
assert.equal(s.protez, 10800);
assert.equal(s.ameliyatGunu, 11000 + 6400); // ameliyat günü = vezne + firma
console.log("ok ameliyat günü toplamı");
// Taksit tüm markalarda en fazla 2
for (const marka of ["implance", "swiss", "neodent", "medentika", "straumann"]) {
  assert.equal(hesapla({ ...temel, marka, implant: 1, protezUye: 1 }).taksit, 2, marka + " taksiti 2 değil");
}
console.log("ok taksit 2");
console.log("TÜM TESTLER GEÇTİ");
