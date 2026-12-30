const WDI_TERMS = "https://datacatalog.worldbank.org/public-licenses";

export const SOURCES = Object.freeze({
  "wdi-countries": Object.freeze({
    file: "wdi-countries.json",
    url: "https://api.worldbank.org/v2/country?format=json&per_page=400",
    publisher: "World Bank",
    license: "CC BY 4.0 (World Bank default terms)",
    licenseUrl: WDI_TERMS,
    attribution: "World Bank, country metadata",
    unit: null,
    period: null,
  }),
  "wdi-container-port-traffic": Object.freeze({
    file: "wdi-container-port-traffic.json",
    url: "https://api.worldbank.org/v2/country/all/indicator/IS.SHP.GOOD.TU?format=json&date=2005:2024&per_page=20000",
    publisher: "World Bank, World Development Indicators (source organisation: UNCTAD)",
    license: "CC BY 4.0 by default, subject to indicator-specific exceptions",
    licenseUrl: WDI_TERMS,
    attribution: "World Bank WDI, IS.SHP.GOOD.TU; source: UNCTAD",
    indicator: "IS.SHP.GOOD.TU",
    unit: "TEU",
    period: Object.freeze({ start: 2005, end: 2024 }),
  }),
  "la-port-historical-teu": Object.freeze({
    file: "la-port-historical-teu.csv",
    url: "https://data.lacity.org/api/views/38a8-tm7u/rows.csv?accessType=DOWNLOAD",
    publisher: "City of Los Angeles, Port of Los Angeles",
    license: "CC0 (as stated by the catalog)",
    licenseUrl: "https://catalog.data.gov/dataset/port-of-los-angeles-historical-teu-statistics",
    attribution: "Port of Los Angeles, Historical TEU Statistics",
    unit: "million TEU",
    period: Object.freeze({ start: 1980, end: 2015 }),
  }),
});
