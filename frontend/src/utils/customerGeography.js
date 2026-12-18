const COUNTRY_CODES = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryLookup = new Map();
const normalize = (value) => String(value || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

for (const code of COUNTRY_CODES) {
  countryLookup.set(code.toLowerCase(), code);
  countryLookup.set(normalize(regionNames.of(code)), code);
}
for (const [alias, code] of Object.entries({
  usa: "US", "u.s.a.": "US", "united states of america": "US",
  uk: "GB", "u.k.": "GB", "great britain": "GB",
  uae: "AE", "south korea": "KR", "north korea": "KP",
  russia: "RU", vietnam: "VN", turkey: "TR", turkiye: "TR",
  "czech republic": "CZ", "ivory coast": "CI", "cote d'ivoire": "CI",
})) {
  countryLookup.set(alias, code);
}

export function getCustomerCountry(customer) {
  const addresses = Array.isArray(customer.addresses) ? customer.addresses : [];
  const address = addresses.find((entry) => entry?.isDefault) || addresses[0];
  const country = String(address?.country || "").trim();
  const locationCountry = String(customer.location || "").split(",").at(-1);
  return countryLookup.get(normalize(country || locationCountry)) || null;
}

export function getCustomerRange(range, now = new Date()) {
  const days = { "7 days": 7, "30 days": 30, "12 months": 365 }[range] || 7;
  const end = new Date(now);
  end.setUTCHours(23, 59, 59, 999);
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() - days + 1);
  start.setUTCHours(0, 0, 0, 0);
  return { start, end };
}

export async function loadCustomerGeography(fetchPage, range, { signal, now = new Date() } = {}) {
  const { start, end } = getCustomerRange(range, now);
  const seen = new Set();
  const counts = new Map();
  let total = 0;
  let unknown = 0;
  let pages = 1;

  for (let page = 1; page <= pages; page += 1) {
    signal?.throwIfAborted();
    const response = await fetchPage({ sortBy: "newest", limit: 100, page }, signal);
    signal?.throwIfAborted();
    if (!Array.isArray(response?.data) || !Number.isInteger(response?.pagination?.pages) || response.pagination.pages < 1) {
      throw new Error("Customer location data is incomplete. Please try again.");
    }
    if (page === 1) pages = response.pagination.pages;
    if (!response.data.length && page < pages) {
      throw new Error("Customer location data changed while loading. Please try again.");
    }
    let reachedOlderCustomers = false;
    for (const customer of response.data) {
      const createdAt = customer.createdAt ? new Date(customer.createdAt).getTime() : NaN;
      if (!Number.isFinite(createdAt)) continue;
      if (createdAt < start.getTime()) {
        reachedOlderCustomers = true;
        continue;
      }
      if (createdAt > end.getTime()) continue;
      const id = customer._id || customer.id;
      if (!id || seen.has(String(id))) continue;
      seen.add(String(id));
      total += 1;
      const code = getCustomerCountry(customer);
      if (code) counts.set(code, (counts.get(code) || 0) + 1);
      else unknown += 1;
    }
    if (reachedOlderCustomers) break;
  }

  const countries = [...counts].map(([code, count]) => ({
    code,
    name: regionNames.of(code),
    count,
    share: Math.round(count / total * 1000) / 10,
  })).sort((first, second) => second.count - first.count || first.name.localeCompare(second.name));
  return { total, unknown, countries };
}
