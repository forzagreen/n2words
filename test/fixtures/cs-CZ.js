/**
 * Cardinal number test cases
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  [0.01, 'nula celá nula jedna'],
  [1.007, 'jedna celá nula nula sedm'],
  [1.7, 'jedna celá sedm'],
  [17.42, 'sedmnáct celých čtyřicet dva'],
  [27.312, 'dvacet sedm celých tři sta dvanáct'],
  [53.486, 'padesát tři celých čtyři sta osmdesát šest'],
  [300.42, 'tři sta celých čtyřicet dva'],
  [4196.42, 'čtyři tisíce sto devadesát šest celých čtyřicet dva'],

  [-1.42, 'mínus jedna celá čtyřicet dva'],
  [0.5, 'nula celá pět'],
  [4.7, 'čtyři celé sedm'],
  [5.6, 'pět celých šest'],
  [-22.9, 'mínus dvacet dva celých devět'],

  [-17.42, 'mínus sedmnáct celých čtyřicet dva'],
  [-1, 'mínus jedna'],
  [-20, 'mínus dvacet'],

  [0, 'nula'],
  [1, 'jedna'],
  [2, 'dva'],
  [3, 'tři'],
  [11, 'jedenáct'],
  [12, 'dvanáct'],
  [16, 'šestnáct'],
  [19, 'devatenáct'],
  [20, 'dvacet'],
  [21, 'dvacet jedna'],
  [26, 'dvacet šest'],
  [28, 'dvacet osm'],
  [30, 'třicet'],
  [31, 'třicet jedna'],
  [40, 'čtyřicet'],
  [44, 'čtyřicet čtyři'],
  [50, 'padesát'],
  [55, 'padesát pět'],
  [60, 'šedesát'],
  [67, 'šedesát sedm'],
  [70, 'sedmdesát'],
  [79, 'sedmdesát devět'],
  [89, 'osmdesát devět'],
  [95, 'devadesát pět'],
  [100, 'sto'],
  [101, 'sto jedna'],
  [199, 'sto devadesát devět'],
  [203, 'dvě stě tři'],
  [287, 'dvě stě osmdesát sedm'],
  [356, 'tři sta padesát šest'],
  [400, 'čtyři sta'],
  [434, 'čtyři sta třicet čtyři'],
  [578, 'pět set sedmdesát osm'],
  [689, 'šest set osmdesát devět'],
  [729, 'sedm set dvacet devět'],
  [894, 'osm set devadesát čtyři'],
  [999, 'devět set devadesát devět'],
  [1000, 'tisíc'],
  [1001, 'tisíc jedna'],
  [1097, 'tisíc devadesát sedm'],
  [1104, 'tisíc sto čtyři'],
  [1243, 'tisíc dvě stě čtyřicet tři'],
  [2385, 'dva tisíce tři sta osmdesát pět'],
  [3766, 'tři tisíce sedm set šedesát šest'],
  [4196, 'čtyři tisíce sto devadesát šest'],
  [5846, 'pět tisíc osm set čtyřicet šest'],
  [6459, 'šest tisíc čtyři sta padesát devět'],
  [7232, 'sedm tisíc dvě stě třicet dva'],
  [8569, 'osm tisíc pět set šedesát devět'],
  [9539, 'devět tisíc pět set třicet devět'],
  [1_000_000, 'milion'],
  [1_000_001, 'milion jedna'],
  [4_000_000, 'čtyři miliony'],
  [10_000_000_000_000, 'deset bilionů'],
  [100_000_000_000_000, 'sto bilionů'],
  [2_000_000, 'dva miliony'],
  [5_000_000, 'pět milionů'],
  [1_000_000_000, 'miliarda'],
  [2_000_000_000, 'dvě miliardy'],
  // miliarda and the other -arda scale words are feminine: a count ending in
  // two takes "dvě", except in 12
  [22_000_000_000, 'dvacet dvě miliardy'],
  [202_000_000_000, 'dvě stě dvě miliardy'],
  [12_000_000_000, 'dvanáct miliard'],
  [2_002_002_002, 'dvě miliardy dva miliony dva tisíce dva'],
  [5_000_000_000, 'pět miliard'],
  [1_000_000_000_000, 'bilion'],
  [2_000_000_000_000, 'dva biliony'],
  [5_000_000_000_000, 'pět bilionů'],
  [1_000_000_000_000_000, 'biliarda'],
  [2_000_000_000_000_000, 'dvě biliardy'],
  [5_000_000_000_000_000, 'pět biliard'],
  [1_000_000_000_000_000_000n, 'trilion'],
  [2_000_000_000_000_000_000n, 'dva triliony'],
  [5_000_000_000_000_000_000n, 'pět trilionů'],
  [1_000_000_000_000_000_000_000n, 'triliarda'],
  [2_000_000_000_000_000_000_000n, 'dvě triliardy'],
  [5_000_000_000_000_000_000_000n, 'pět triliard'],
  [1_000_000_000_000_000_000_000_000n, 'kvadrilion'],
  [2_000_000_000_000_000_000_000_000n, 'dva kvadriliony'],
  [5_000_000_000_000_000_000_000_000n, 'pět kvadrilionů'],
  [2_000_000_000_000_000_000_000_000_000n, 'dvě kvadriliardy'],
]

/**
 * Ordinal number test cases
 * Format: [input, expected_output, options?]
 */
export const ordinal = [
  // Basic ordinals 1-9
  [1, 'první'],
  [2, 'druhý'],
  [3, 'třetí'],
  [4, 'čtvrtý'],
  [5, 'pátý'],
  [6, 'šestý'],
  [7, 'sedmý'],
  [8, 'osmý'],
  [9, 'devátý'],

  // Teens
  [10, 'desátý'],
  [11, 'jedenáctý'],
  [12, 'dvanáctý'],
  [13, 'třináctý'],
  [14, 'čtrnáctý'],
  [15, 'patnáctý'],
  [19, 'devatenáctý'],

  // Tens
  [20, 'dvacátý'],
  [21, 'dvacátý první'],
  [30, 'třicátý'],
  [42, 'čtyřicátý druhý'],
  [99, 'devadesátý devátý'],

  // Hundreds
  [100, 'stý'],
  [101, 'stý první'],
  [200, 'dvoustý'],
  [300, 'třístý'],
  [500, 'pětistý'],
  [121, 'stý dvacátý první'],
  [999, 'devítistý devadesátý devátý'],

  // The Internetová jazyková příručka writes each component as an ordinal:
  // https://prirucka.ujc.cas.cz/?id=791 (Členění čísel).
  [25, 'dvacátý pátý'],
  [150, 'stý padesátý'],
  [478, 'čtyřstý sedmdesátý osmý'],
  [1956, 'tisící devítistý padesátý šestý'],

  // Thousands
  [1000, 'tisící'],
  [1001, 'tisící první'],
  [1178, 'tisící stý sedmdesátý osmý'],
  [1999, 'tisící devítistý devadesátý devátý'],
  // See the Czech ordinal table in Slovenčina a čeština (#551).
  [2000, 'dvoutisící'],
  [5000, 'pětitisící'],
  [9000, 'devítitisící'],
  [10000, 'deset tisící'],

  // Millions
  [1000000, 'miliontý'],
  [2000000, 'dvoumiliontý'],
  [5000000, 'pětimiliontý'],
  [10_000_000, 'deset miliontý'],

  // Large numbers keep their existing scale prefixes and use an ordinal ending.
  [1_000_001, 'milion první'],
  [1_001_000, 'milion tisící'],
  [1_002_000, 'milion dvoutisící'],
  [1_002_003, 'milion dva tisíce třetí'],
  [2_500_000, 'dva miliony pět set tisící'],
  [1_000_000_001, 'miliarda první'],
  [123_456_789, 'sto dvacet tři miliony čtyři sta padesát šest tisíc sedmistý osmdesátý devátý'],

  // Every scale word has an ordinal form, up to the ceiling (#531)
  [1_000_000_000, 'miliardtý'],
  [10n ** 12n, 'biliontý'],
  [10n ** 15n, 'biliardtý'],
  [2n * 10n ** 18n, 'dva triliontý'],
  [10n ** 21n, 'triliardtý'],
  [10n ** 24n, 'kvadriliontý'],
  [10n ** 27n, 'kvadriliardtý'],
  [10n ** 27n + 1n, 'kvadriliarda první'],
]

/**
 * Currency test cases (Czech Koruna)
 * Format: [input, expected_output, options?]
 */
export const currency = [
  // Zero
  [0, 'nula korun'],

  // Whole koruny
  [1, 'jedna koruna'],
  [2, 'dvě koruny'],
  [3, 'tři koruny'],
  [4, 'čtyři koruny'],
  [5, 'pět korun'],
  [10, 'deset korun'],
  [21, 'dvacet jedna korun'],
  [42, 'čtyřicet dvě koruny'],
  [100, 'sto korun'],
  [1000, 'tisíc korun'],

  // Haléře only
  [0.01, 'jeden haléř'],
  [0.02, 'dva haléře'],
  [0.05, 'pět haléřů'],
  [0.25, 'dvacet pět haléřů'],
  [0.50, 'padesát haléřů'],
  [0.99, 'devadesát devět haléřů'],

  // Gender agreement: koruna is feminine (dvě), haléř is masculine (jeden for
  // exactly one; a compound ending in one keeps jedna with haléřů)
  [22, 'dvacet dvě koruny'],
  [12, 'dvanáct korun'],
  [102, 'sto dvě koruny'],
  [1002, 'tisíc dvě koruny'],
  [1000002, 'milion dvě koruny'],
  [2_000_000_000, 'dvě miliardy korun'],
  [0.21, 'dvacet jedna haléřů'],
  [0.31, 'třicet jedna haléřů'],
  [0.11, 'jedenáct haléřů'],
  [0.22, 'dvacet dva haléře'],
  [2.21, 'dvě koruny dvacet jedna haléřů'],

  // Koruny and haléře
  [1.01, 'jedna koruna jeden haléř'],
  [1.50, 'jedna koruna padesát haléřů'],
  [2.02, 'dvě koruny dva haléře'],
  [42.50, 'čtyřicet dvě koruny padesát haléřů'],
  [100.99, 'sto korun devadesát devět haléřů'],

  // Negative amounts
  [-1, 'mínus jedna koruna'],
  [-42.50, 'mínus čtyřicet dvě koruny padesát haléřů'],

  // Edge cases
  ['5.00', 'pět korun'],
]
