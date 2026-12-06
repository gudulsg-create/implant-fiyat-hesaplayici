// PDF üreticisini sınar: dosya üretir, pdftotext ile okur, Türkçe harfleri ve tutarları arar.
// Çalıştırma: node test-pdf.mjs  (pdftotext gerekir)
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const kod = html.match(/<script id="pdf">([\s\S]*?)<\/script>/)[1];
const { pdfYap } = new Function(kod + "\nreturn { pdfYap };")();

const ham = pdfYap({
  tarih: "06.12.2026",
  plan: "Plan: 4 implant (Straumann (İsveç)), 12 üye protez, All-on-Four üst çene, 1 taraf sinüs lift",
  kalemler: [
    ["1. Vezne", "Ameliyat günü", "25.600 TL"],
    ["2. Firma", "İmplant ve malzeme, 2 taksit imkânı", "81.950 TL"],
    ["Ameliyat günü toplamı", "", "107.550 TL", true],
    ["3. Protez", "Yaklaşık 3 ay sonra (Mart 2027), Protetik Diş Tedavisi bölümüne", "43.200 TL"],
    ["3 ay sonra toplamı", "", "43.200 TL", true]
  ],
  toplam: "150.750 TL",
  toplamEtiket: "GENEL TOPLAM",
  takvimBaslik: "Ödeme takvimi (2 taksit, vade farksız)",
  takvim: [["Ameliyat günü (ilk taksit dahil)", "Vezne 25.600 TL + Firma: malzeme (implant hariç) 7.150 TL + İmplant 1. taksit 37.400 TL", "70.150 TL"],
    ["1 ay sonra (Ocak 2027)", "İmplant 2. taksit 37.400 TL", "37.400 TL"]],
  taksitBaslik: "Taksit seçenekleri (yalnız implant ücreti 74.800 TL için)",
  taksitler: [["2 taksit", "2 × 37.400 TL"], ["8 taksit (yalnız Ziraat Bankası kredi kartıyla)", "8 × 9.350 TL"]],
  ayrinti: [["İmplant: 4 × 340 €", "1.360 €"], ["Greft 1 cc: 1 × 90 €", "90 €"]],
  notlar: ["Euro içeren firma ücreti 55 TL kuruyla hesaplanmıştır.", "Bu bilgi ön muayeneye dayalı tahmindir. Şüphe, ğ, ı, İ, Ş, Ğ, ç, ö, ü."]
});
const dir = mkdtempSync(join(tmpdir(), "pdf-"));
const dosya = join(dir, "deneme.pdf");
writeFileSync(dosya, Buffer.from(ham, "latin1"));
assert.ok(ham.startsWith("%PDF-1.4"));
const metin = execFileSync("pdftotext", ["-enc", "UTF-8", dosya, "-"]).toString("utf8");
for (const parca of ["İmplant Tedavisi Tahmini Ücret Bilgisi", "Ağız, Diş ve Çene Cerrahisi", "150.750 TL",
  "1.360 €", "Şüphe, ğ, ı, İ, Ş, Ğ, ç, ö, ü", "All-on-Four üst çene", "Protetik Diş Tedavisi", "Ameliyat günü toplamı", "107.550 TL", "3 ay sonra toplamı", "GENEL TOPLAM", "Taksit seçenekleri", "2 × 37.400 TL", "Ziraat Bankası kredi kartıyla", "8 × 9.350 TL", "Ödeme takvimi (2 taksit, vade farksız)", "Ameliyat günü (ilk taksit dahil)", "70.150 TL", "1 ay sonra (Ocak 2027)"]) {
  assert.ok(metin.includes(parca), "PDF'te yok: " + parca);
  console.log("ok", parca);
}
console.log("PDF:", dosya);
console.log("PDF TESTİ GEÇTİ");
