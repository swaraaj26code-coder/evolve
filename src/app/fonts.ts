import localFont from "next/font/local";

/*
  Anek, by Ek Type in Mumbai (SIL Open Font License, see fonts/OFL.txt).
  Latin carries the interface; Devanagari carries the Marathi names of foods.
  Both files are subset to the characters the app uses.
*/
export const anek = localFont({
  src: "./fonts/anek-latin.woff2",
  variable: "--font-anek",
  weight: "400 700",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "80% 120%" }],
  adjustFontFallback: "Arial",
});

export const anekDevanagari = localFont({
  src: "./fonts/anek-devanagari.woff2",
  variable: "--font-anek-devanagari",
  weight: "400",
  display: "swap",
  preload: false,
  declarations: [{ prop: "unicode-range", value: "U+0900-097F, U+200C-200D, U+25CC" }],
  adjustFontFallback: false,
});
