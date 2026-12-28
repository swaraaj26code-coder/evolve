export interface Price {
  /** Rupees per kg or litre, as sold. */
  perKg: number;
  source: keyof typeof PRICE_SOURCES;
}

export const PRICE_SOURCES = {
  doca: { name: "Department of Consumer Affairs, all-India average retail price", url: "https://fcainfoweb.nic.in/", date: "28 December 2026", place: "India" },
  mumbai: { name: "vegetablemarketprice.com, middle of the Mumbai retail range", url: "https://vegetablemarketprice.com/market/mumbai/today", date: "28 December 2026", place: "Mumbai" },
  fruit: { name: "todaypricerates.com, middle of the Maharashtra range", url: "https://market.todaypricerates.com/", date: "December 2026", place: "Maharashtra" },
  dairy: { name: "rozkabhav.com, Mumbai", url: "https://rozkabhav.com/", date: "12 November 2026", place: "Mumbai" },
  basket: { name: "BigBasket shelf prices, undated, read on", url: "https://www.bigbasket.com/", date: "28 December 2026", place: "Online" },
  soya: { name: "yourtrainer.in price comparison", url: "https://yourtrainer.in/", date: "October 2026", place: "Online" },
} as const;

const s = (perKg: number, source: Price["source"]): Price => ({ perKg, source });
const d = (perKg: number): Price => ({ perKg, source: "doca" });
const m = (low: number, high: number): Price => ({ perKg: (low + high) / 2, source: "mumbai" });

/** One egg, from the average price of a dozen. */
export const EGG_PRICE = 87.26 / 12;

/**
 * Prices read from a source on the date shown. A food that is not here has no price we could check,
 * so the app asks for yours. Older and undated prices keep their own date. Leafy vegetables are left out: the listing seems to price a bunch as a kilogram.
 */
export const PRICES: Record<string, Price> = {
  rice: d(48.82), atta: d(38.3), "chana-dal": d(96.84), "toor-dal": d(137.02), "urad-dal": d(127.53), "moong-dal": d(115.51), "masoor-dal": d(90.41),
  "groundnut-oil": d(212.78), "mustard-oil": d(226.33), milk: d(62.58), jaggery: d(66.58), bajra: d(39.59), jowar: d(47.55), ragi: d(56.06), rava: d(47.72), besan: d(100.24),
  cabbage: m(43, 51), capsicum: m(59, 70), carrot: m(51, 60), cauliflower: m(48, 57), tomato: m(31, 36), onion: m(43, 51), potato: m(43, 51), pumpkin: m(30, 35),
  bhindi: m(37, 44), dudhi: m(42, 49), brinjal: m(51, 60), "french-beans": m(73, 86), cucumber: m(40, 47), peas: m(88, 104), "sweet-potato": m(47, 56), beetroot: m(51, 60),
  banana: s(64, "fruit"), guava: s(70, "fruit"), orange: s(56.5, "fruit"), papaya: s(46.5, "fruit"),
  paneer: s(348, "dairy"), curd: s(63, "dairy"),
  chana: s(110, "basket"), "moong-whole": s(150, "basket"), peanuts: s(185, "basket"), tofu: s(332, "basket"), "soy-chunks": s(151, "soya"),
  garlic: m(195, 230), ginger: m(178, 211), amla: m(84, 99),
};
