/** Nasdaq membership matches the imported history; Dow membership checked 2026-12-03 against DIA holdings. */
export const NASDAQ100_SYMBOLS = ["AAPL", "ABNB", "ADBE", "ADI", "ADP", "ADSK", "AEP", "ALAB", "ALNY", "AMAT", "AMD", "AMGN", "AMZN", "APP", "ARM", "ASML", "AVGO", "AXON", "BKNG", "BKR", "CCEP", "CDNS", "CEG", "CMCSA", "COST", "CPRT", "CRWD", "CRWV", "CSCO", "CSX", "CTAS", "DASH", "DDOG", "DXCM", "EXC", "FANG", "FAST", "FER", "FTNT", "GEHC", "GILD", "GOOG", "GOOGL", "HON", "HONA", "IDXX", "INTC", "INTU", "ISRG", "KDP", "KLAC", "LIN", "LITE", "LRCX", "MAR", "MCHP", "MDLZ", "MELI", "META", "MNST", "MPWR", "MRNA", "MRVL", "MSFT", "MSTR", "MU", "NBIS", "NFLX", "NVDA", "NXPI", "ODFL", "ORLY", "PANW", "PAYX", "PCAR", "PDD", "PEP", "PLTR", "PYPL", "QCOM", "REGN", "RKLB", "ROP", "ROST", "SBUX", "SHOP", "SNDK", "SNPS", "SPCX", "STX", "TER", "TMUS", "TRI", "TSLA", "TTWO", "TXN", "VRTX", "WDAY", "WDC", "WMT", "XEL"] as const;
export const DOW30_SYMBOLS = ["AAPL", "AMGN", "AMZN", "AXP", "BA", "CAT", "CRM", "CSCO", "CVX", "DIS", "GOOGL", "GS", "HD", "HON", "IBM", "JNJ", "JPM", "KO", "MCD", "MMM", "MRK", "MSFT", "NKE", "NVDA", "PG", "SHW", "TRV", "UNH", "V", "WMT"] as const;
export const INDEX_COMPANIES: { symbol: string; name: string }[] = [
  {
    "symbol": "AAPL",
    "name": "Apple Inc."
  },
  {
    "symbol": "ABNB",
    "name": "Airbnb, Inc."
  },
  {
    "symbol": "ADBE",
    "name": "Adobe Inc."
  },
  {
    "symbol": "ADI",
    "name": "Analog Devices, Inc."
  },
  {
    "symbol": "ADP",
    "name": "Automatic Data Processing, Inc."
  },
  {
    "symbol": "ADSK",
    "name": "Autodesk, Inc."
  },
  {
    "symbol": "AEP",
    "name": "American Electric Power Company, Inc."
  },
  {
    "symbol": "ALAB",
    "name": "Astera Labs, Inc."
  },
  {
    "symbol": "ALNY",
    "name": "Alnylam Pharmaceuticals, Inc."
  },
  {
    "symbol": "AMAT",
    "name": "Applied Materials, Inc."
  },
  {
    "symbol": "AMD",
    "name": "Advanced Micro Devices, Inc."
  },
  {
    "symbol": "AMGN",
    "name": "Amgen Inc."
  },
  {
    "symbol": "AMZN",
    "name": "Amazon.com, Inc."
  },
  {
    "symbol": "APP",
    "name": "AppLovin Corporation"
  },
  {
    "symbol": "ARM",
    "name": "Arm Holdings plc"
  },
  {
    "symbol": "ASML",
    "name": "ASML Holding N.V."
  },
  {
    "symbol": "AVGO",
    "name": "Broadcom Inc."
  },
  {
    "symbol": "AXON",
    "name": "Axon Enterprise, Inc."
  },
  {
    "symbol": "AXP",
    "name": "American Express Company"
  },
  {
    "symbol": "BA",
    "name": "The Boeing Company"
  },
  {
    "symbol": "BKNG",
    "name": "Booking Holdings Inc."
  },
  {
    "symbol": "BKR",
    "name": "Baker Hughes Company"
  },
  {
    "symbol": "CAT",
    "name": "Caterpillar Inc."
  },
  {
    "symbol": "CCEP",
    "name": "Coca-Cola Europacific Partners PLC"
  },
  {
    "symbol": "CDNS",
    "name": "Cadence Design Systems, Inc."
  },
  {
    "symbol": "CEG",
    "name": "Constellation Energy Corporation"
  },
  {
    "symbol": "CMCSA",
    "name": "Comcast Corporation"
  },
  {
    "symbol": "COST",
    "name": "Costco Wholesale Corporation"
  },
  {
    "symbol": "CPRT",
    "name": "Copart, Inc."
  },
  {
    "symbol": "CRM",
    "name": "Salesforce, Inc."
  },
  {
    "symbol": "CRWD",
    "name": "CrowdStrike Holdings, Inc."
  },
  {
    "symbol": "CRWV",
    "name": "CoreWeave, Inc."
  },
  {
    "symbol": "CSCO",
    "name": "Cisco Systems, Inc."
  },
  {
    "symbol": "CSX",
    "name": "CSX Corporation"
  },
  {
    "symbol": "CTAS",
    "name": "Cintas Corporation"
  },
  {
    "symbol": "CVX",
    "name": "Chevron Corporation"
  },
  {
    "symbol": "DASH",
    "name": "DoorDash, Inc."
  },
  {
    "symbol": "DDOG",
    "name": "Datadog, Inc."
  },
  {
    "symbol": "DIS",
    "name": "The Walt Disney Company"
  },
  {
    "symbol": "DXCM",
    "name": "DexCom, Inc."
  },
  {
    "symbol": "EXC",
    "name": "Exelon Corporation"
  },
  {
    "symbol": "FANG",
    "name": "Diamondback Energy, Inc."
  },
  {
    "symbol": "FAST",
    "name": "Fastenal Company"
  },
  {
    "symbol": "FER",
    "name": "Ferrovial N.V."
  },
  {
    "symbol": "FTNT",
    "name": "Fortinet, Inc."
  },
  {
    "symbol": "GEHC",
    "name": "GE HealthCare Technologies Inc."
  },
  {
    "symbol": "GILD",
    "name": "Gilead Sciences, Inc."
  },
  {
    "symbol": "GOOG",
    "name": "Alphabet Inc."
  },
  {
    "symbol": "GOOGL",
    "name": "Alphabet Inc."
  },
  {
    "symbol": "GS",
    "name": "The Goldman Sachs Group, Inc."
  },
  {
    "symbol": "HD",
    "name": "The Home Depot, Inc."
  },
  {
    "symbol": "HON",
    "name": "Honeywell International Inc."
  },
  {
    "symbol": "HONA",
    "name": "Honeywell Aerospace Inc."
  },
  {
    "symbol": "IBM",
    "name": "International Business Machines Corporation"
  },
  {
    "symbol": "IDXX",
    "name": "IDEXX Laboratories, Inc."
  },
  {
    "symbol": "INTC",
    "name": "Intel Corporation"
  },
  {
    "symbol": "INTU",
    "name": "Intuit Inc."
  },
  {
    "symbol": "ISRG",
    "name": "Intuitive Surgical, Inc."
  },
  {
    "symbol": "JNJ",
    "name": "Johnson & Johnson"
  },
  {
    "symbol": "JPM",
    "name": "JPMorgan Chase & Co."
  },
  {
    "symbol": "KDP",
    "name": "Keurig Dr Pepper Inc."
  },
  {
    "symbol": "KLAC",
    "name": "KLA Corporation"
  },
  {
    "symbol": "KO",
    "name": "The Coca-Cola Company"
  },
  {
    "symbol": "LIN",
    "name": "Linde plc"
  },
  {
    "symbol": "LITE",
    "name": "Lumentum Holdings Inc."
  },
  {
    "symbol": "LRCX",
    "name": "Lam Research Corporation"
  },
  {
    "symbol": "MAR",
    "name": "Marriott International, Inc."
  },
  {
    "symbol": "MCD",
    "name": "McDonald's Corporation"
  },
  {
    "symbol": "MCHP",
    "name": "Microchip Technology Incorporated"
  },
  {
    "symbol": "MDLZ",
    "name": "Mondelez International, Inc."
  },
  {
    "symbol": "MELI",
    "name": "MercadoLibre, Inc."
  },
  {
    "symbol": "META",
    "name": "Meta Platforms, Inc."
  },
  {
    "symbol": "MMM",
    "name": "3M Company"
  },
  {
    "symbol": "MNST",
    "name": "Monster Beverage Corporation"
  },
  {
    "symbol": "MPWR",
    "name": "Monolithic Power Systems, Inc."
  },
  {
    "symbol": "MRK",
    "name": "Merck & Co., Inc."
  },
  {
    "symbol": "MRNA",
    "name": "Moderna, Inc."
  },
  {
    "symbol": "MRVL",
    "name": "Marvell Technology, Inc."
  },
  {
    "symbol": "MSFT",
    "name": "Microsoft Corporation"
  },
  {
    "symbol": "MSTR",
    "name": "Strategy Inc"
  },
  {
    "symbol": "MU",
    "name": "Micron Technology, Inc."
  },
  {
    "symbol": "NBIS",
    "name": "Nebius Group N.V."
  },
  {
    "symbol": "NFLX",
    "name": "Netflix, Inc."
  },
  {
    "symbol": "NKE",
    "name": "NIKE, Inc."
  },
  {
    "symbol": "NVDA",
    "name": "NVIDIA Corporation"
  },
  {
    "symbol": "NXPI",
    "name": "NXP Semiconductors N.V."
  },
  {
    "symbol": "ODFL",
    "name": "Old Dominion Freight Line, Inc."
  },
  {
    "symbol": "ORLY",
    "name": "O'Reilly Automotive, Inc."
  },
  {
    "symbol": "PANW",
    "name": "Palo Alto Networks, Inc."
  },
  {
    "symbol": "PAYX",
    "name": "Paychex, Inc."
  },
  {
    "symbol": "PCAR",
    "name": "PACCAR Inc"
  },
  {
    "symbol": "PDD",
    "name": "PDD Holdings Inc."
  },
  {
    "symbol": "PEP",
    "name": "PepsiCo, Inc."
  },
  {
    "symbol": "PG",
    "name": "The Procter & Gamble Company"
  },
  {
    "symbol": "PLTR",
    "name": "Palantir Technologies Inc."
  },
  {
    "symbol": "PYPL",
    "name": "PayPal Holdings, Inc."
  },
  {
    "symbol": "QCOM",
    "name": "QUALCOMM Incorporated"
  },
  {
    "symbol": "REGN",
    "name": "Regeneron Pharmaceuticals, Inc."
  },
  {
    "symbol": "RKLB",
    "name": "Rocket Lab Corporation"
  },
  {
    "symbol": "ROP",
    "name": "Roper Technologies, Inc."
  },
  {
    "symbol": "ROST",
    "name": "Ross Stores, Inc."
  },
  {
    "symbol": "SBUX",
    "name": "Starbucks Corporation"
  },
  {
    "symbol": "SHOP",
    "name": "Shopify Inc."
  },
  {
    "symbol": "SHW",
    "name": "The Sherwin-Williams Company"
  },
  {
    "symbol": "SNDK",
    "name": "Sandisk Corporation"
  },
  {
    "symbol": "SNPS",
    "name": "Synopsys, Inc."
  },
  {
    "symbol": "SPCX",
    "name": "Space Exploration Technologies Corp."
  },
  {
    "symbol": "STX",
    "name": "Seagate Technology Holdings plc"
  },
  {
    "symbol": "TER",
    "name": "Teradyne, Inc."
  },
  {
    "symbol": "TMUS",
    "name": "T-Mobile US, Inc."
  },
  {
    "symbol": "TRI",
    "name": "Thomson Reuters Corporation"
  },
  {
    "symbol": "TRV",
    "name": "The Travelers Companies, Inc."
  },
  {
    "symbol": "TSLA",
    "name": "Tesla, Inc."
  },
  {
    "symbol": "TTWO",
    "name": "Take-Two Interactive Software, Inc."
  },
  {
    "symbol": "TXN",
    "name": "Texas Instruments Incorporated"
  },
  {
    "symbol": "UNH",
    "name": "UnitedHealth Group Incorporated"
  },
  {
    "symbol": "V",
    "name": "Visa Inc."
  },
  {
    "symbol": "VRTX",
    "name": "Vertex Pharmaceuticals Incorporated"
  },
  {
    "symbol": "WDAY",
    "name": "Workday, Inc."
  },
  {
    "symbol": "WDC",
    "name": "Western Digital Corporation"
  },
  {
    "symbol": "WMT",
    "name": "Walmart Inc."
  },
  {
    "symbol": "XEL",
    "name": "Xcel Energy Inc."
  }
];
