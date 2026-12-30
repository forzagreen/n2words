/**
 * Cardinal number test cases
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  [0, 'noll'],
  [1, 'ett'],
  [2, 'två'],
  [10, 'tio'],
  [11, 'elva'],
  [14, 'fjorton'],
  [20, 'tjugo'],
  [21, 'tjugoett'],
  [99, 'nittionio'],
  [100, 'hundra'],
  // Numbers below a million are one word, without "och"
  [101, 'hundraett'],
  [115, 'hundrafemton'],
  [200, 'tvåhundra'],
  [349, 'trehundrafyrtionio'],
  [1000, 'tusen'],
  [1001, 'tusenett'],
  [1234, 'tusentvåhundratrettiofyra'],
  [2000, 'tvåtusen'],
  [2007, 'tvåtusensju'],
  [2535, 'tvåtusenfemhundratrettiofem'],
  // "ett" loses a t before "tusen"
  [21000, 'tjugoettusen'],
  [101000, 'hundraettusen'],
  [250000, 'tvåhundrafemtiotusen'],
  [1000000, 'en miljon'],
  [1000001, 'en miljon ett'],
  [2000000, 'två miljoner'],
  [2500000, 'två miljoner femhundratusen'],
  [11000000, 'elva miljoner'],
  [21000000, 'tjugoen miljoner'],
  [101000000, 'hundraen miljoner'],
  [1000000000, 'en miljard'],
  [21000000000, 'tjugoen miljarder'],
  [3000000000, 'tre miljarder'],
  [2000000000000, 'två biljoner'],
  [5000000000000000, 'fem biljarder'],
  [2000000000000000000n, 'två triljoner'],
  [-5, 'minus fem'],
  ['3.05', 'tre komma noll fem'],
]

/**
 * Ordinal number test cases
 * Format: [input, expected_output, options?]
 */
export const ordinal = [
  // Special forms 1-12
  [1, 'första'],
  [2, 'andra'],
  [3, 'tredje'],
  [4, 'fjärde'],
  [5, 'femte'],
  [6, 'sjätte'],
  [7, 'sjunde'],
  [8, 'åttonde'],
  [9, 'nionde'],
  [10, 'tionde'],
  [11, 'elfte'],
  [12, 'tolfte'],

  // Regular forms
  [13, 'trettonde'],
  [14, 'fjortonde'],
  [15, 'femtonde'],
  [19, 'nittonde'],
  [20, 'tjugonde'],
  [21, 'tjugoförsta'],
  [22, 'tjugoandra'],
  [30, 'trettionde'],
  [42, 'fyrtioandra'],
  [99, 'nittionionde'],

  // Hundreds
  [100, 'hundrade'],
  [101, 'hundraförsta'],
  [110, 'hundrationde'],
  [121, 'hundratjugoförsta'],
  [150, 'hundrafemtionde'],
  [200, 'tvåhundrade'],

  // Thousands
  [1000, 'tusende'],
  [1001, 'tusenförsta'],
  [1013, 'tusentrettonde'],
  [2000, 'tvåtusende'],
  [21000, 'tjugoettusende'],

  // Millions and above: singular stem + -te when the scale word ends the number
  [1000000, 'en miljonte'],
  [2000000, 'två miljonte'],
  [2500000, 'två miljoner femhundratusende'],
  [1000000000, 'en miljardte'],
]

/**
 * Currency test cases (Swedish Krona)
 * Format: [input, expected_output, options?]
 */
export const currency = [
  // Zero
  [0, 'noll kronor'],

  // Whole kronor
  [1, 'en krona'],
  [2, 'två kronor'],
  [5, 'fem kronor'],
  [10, 'tio kronor'],
  [21, 'tjugoett kronor'],
  [42, 'fyrtiotvå kronor'],
  [100, 'hundra kronor'],
  [1000, 'tusen kronor'],
  [2535, 'tvåtusenfemhundratrettiofem kronor'],
  [2000000, 'två miljoner kronor'],
  [21000000, 'tjugoen miljoner kronor'],

  // Öre only
  [0.01, 'ett öre'],
  [0.25, 'tjugofem öre'],
  [0.50, 'femtio öre'],
  [0.99, 'nittionio öre'],

  // Kronor and öre
  [1.01, 'en krona och ett öre'],
  [1.50, 'en krona och femtio öre'],
  [42.50, 'fyrtiotvå kronor och femtio öre'],
  [100.99, 'hundra kronor och nittionio öre'],

  // Negative amounts
  [-1, 'minus en krona'],
  [-42.50, 'minus fyrtiotvå kronor och femtio öre'],

  // Edge cases
  ['5.00', 'fem kronor'],
]
