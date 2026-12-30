/**
 * Cardinal number test cases
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  [0.01, 'null komma null en'],
  [1.007, 'en komma null null syv'],
  [1.7, 'en komma syv'],
  [17.42, 'sytten komma førtito'],
  [27.312, 'tjuesyv komma tre hundre og tolv'],
  [53.486, 'femtitre komma fire hundre og åttiseks'],
  [300.42, 'tre hundre komma førtito'],
  [4196.42, 'fire tusen, ett hundre og nittiseks komma førtito'],

  [-17.42, 'minus sytten komma førtito'],
  [-1, 'minus en'],
  [-20, 'minus tjue'],

  [0, 'null'],
  [1, 'en'],
  [2, 'to'],
  [3, 'tre'],
  [11, 'elleve'],
  [12, 'tolv'],
  [16, 'seksten'],
  [19, 'nitten'],
  [20, 'tjue'],
  [21, 'tjueen'],
  [26, 'tjueseks'],
  [28, 'tjueåtte'],
  [30, 'tretti'],
  [31, 'trettien'],
  [40, 'førti'],
  [44, 'førtifire'],
  [50, 'femti'],
  [55, 'femtifem'],
  [60, 'seksti'],
  [67, 'sekstisyv'],
  [70, 'sytti'],
  [79, 'syttini'],
  [89, 'åttini'],
  [95, 'nittifem'],
  [100, 'ett hundre'],
  [101, 'ett hundre og en'],
  [199, 'ett hundre og nittini'],
  [203, 'to hundre og tre'],
  [287, 'to hundre og åttisyv'],
  [356, 'tre hundre og femtiseks'],
  [400, 'fire hundre'],
  [434, 'fire hundre og trettifire'],
  [578, 'fem hundre og syttiåtte'],
  [689, 'seks hundre og åttini'],
  [729, 'syv hundre og tjueni'],
  [894, 'åtte hundre og nittifire'],
  [999, 'ni hundre og nittini'],
  [1000, 'ett tusen'],
  [1001, 'ett tusen og en'],
  [1097, 'ett tusen og nittisyv'],
  [1104, 'ett tusen, ett hundre og fire'],
  [1243, 'ett tusen, to hundre og førtitre'],
  [2385, 'to tusen, tre hundre og åttifem'],
  [3766, 'tre tusen, syv hundre og sekstiseks'],
  [4196, 'fire tusen, ett hundre og nittiseks'],
  [5846, 'fem tusen, åtte hundre og førtiseks'],
  [6459, 'seks tusen, fire hundre og femtini'],
  [7232, 'syv tusen, to hundre og trettito'],
  [8569, 'åtte tusen, fem hundre og sekstini'],
  [9539, 'ni tusen, fem hundre og trettini'],
  [1_000_000, 'en million'],
  [1_000_001, 'en million og en'],
  [2_000_000, 'to millioner'],
  [4_000_000, 'fire millioner'],
  [21_000_000, 'tjueen millioner'],
  [1_000_000_000, 'en milliard'],
  [2_000_000_000, 'to milliarder'],
  [1_002_000_000, 'en milliard to millioner'],
  [10_000_000_000_000, 'ti billioner'],
  [100_000_000_000_000, 'ett hundre billioner'],
  [1_000_000_000_000_000_000n, 'en trillion'],
  [2_000_000_000_000_000_000n, 'to trillioner'],
  [10n ** 21n, 'en trilliard'],
  [10n ** 24n, 'en kvadrillion'],
  [10n ** 27n, 'en kvadrilliard'],
  [2n * 10n ** 27n, 'to kvadrilliarder'],
  [21000, 'tjueen tusen'],
  [101000, 'ett hundre og ett tusen'],
  [121000, 'ett hundre og tjueen tusen'],
]

/**
 * Ordinal number test cases
 * Format: [input, expected_output, options?]
 */
export const ordinal = [
  // Special forms 1-12
  [1, 'første'],
  [2, 'andre'],
  [3, 'tredje'],
  [4, 'fjerde'],
  [5, 'femte'],
  [6, 'sjette'],
  [7, 'sjuende'],
  [8, 'åttende'],
  [9, 'niende'],
  [10, 'tiende'],
  [11, 'ellevte'],
  [12, 'tolvte'],

  // Teens and tens
  [13, 'trettende'],
  [14, 'fjortende'],
  [18, 'attende'],
  [19, 'nittende'],
  [20, 'tjuende'],
  [30, 'trettiende'],
  [40, 'førtiende'],
  [90, 'nittiende'],

  // Only the last element takes the ordinal form
  [21, 'tjueførste'],
  [22, 'tjueandre'],
  [23, 'tjuetredje'],
  [42, 'førtiandre'],
  [57, 'femtisjuende'],
  [99, 'nittiniende'],

  // Hundreds
  [100, 'ett hundrede'],
  [101, 'ett hundre og første'],
  [111, 'ett hundre og ellevte'],
  [120, 'ett hundre og tjuende'],
  [200, 'to hundrede'],

  // Thousands
  [1000, 'ett tusende'],
  [1001, 'ett tusen og første'],
  [1020, 'ett tusen og tjuende'],
  [2000, 'to tusende'],

  // Millions and up
  [1_000_000, 'en millionte'],
  [1_000_001, 'en million og første'],
  [2_000_000, 'to millionte'],
  [2_000_001, 'to millioner og første'],
  [2_000_000_000, 'to milliardte'],
  [1_002_000_000, 'en milliard to millionte'],
  [2_001_000_000, 'to milliarder en millionte'],
  [1_000_000_000_000_000_000n, 'en trillionte'],
]

/**
 * Currency test cases (Norwegian Krone)
 * Format: [input, expected_output, options?]
 */
export const currency = [
  // Zero
  [0, 'null kroner'],

  // Whole kroner
  [1, 'en krone'],
  [2, 'to kroner'],
  [5, 'fem kroner'],
  [10, 'ti kroner'],
  [21, 'tjueen kroner'],
  [42, 'førtito kroner'],
  [100, 'ett hundre kroner'],
  [1000, 'ett tusen kroner'],
  [1_000_000, 'en million kroner'],
  [2_000_000, 'to millioner kroner'],

  // Øre only
  [0.01, 'en øre'],
  [0.25, 'tjuefem øre'],
  [0.50, 'femti øre'],
  [0.99, 'nittini øre'],

  // Kroner and øre
  [1.01, 'en krone og en øre'],
  [1.50, 'en krone og femti øre'],
  [42.50, 'førtito kroner og femti øre'],
  [100.99, 'ett hundre kroner og nittini øre'],

  // Negative amounts
  [-1, 'minus en krone'],
  [-42.50, 'minus førtito kroner og femti øre'],

  // Edge cases
  ['5.00', 'fem kroner'],
]
