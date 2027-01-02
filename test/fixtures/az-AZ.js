/**
 * Cardinal number test cases
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  [0.01, 'sıfır nöqtə sıfır bir'],
  [1.007, 'bir nöqtə sıfır sıfır yeddi'],
  [1.7, 'bir nöqtə yeddi'],
  [5.5, 'beş nöqtə beş'],
  [17.42, 'on yeddi nöqtə qırx iki'],
  [27.312, 'iyirmi yeddi nöqtə üç yüz on iki'],
  [53.486, 'əlli üç nöqtə dörd yüz səksən altı'],
  [300.42, 'üç yüz nöqtə qırx iki'],
  [4196.42, 'dörd min yüz doxsan altı nöqtə qırx iki'],

  [-17.42, 'mənfi on yeddi nöqtə qırx iki'],
  [-1, 'mənfi bir'],
  [-20, 'mənfi iyirmi'],
  [-1.7, 'mənfi bir nöqtə yeddi'],

  [0, 'sıfır'],
  [1, 'bir'],
  [2, 'iki'],
  [3, 'üç'],
  [9, 'doqquz'],
  [10, 'on'],
  [11, 'on bir'],
  [12, 'on iki'],
  [16, 'on altı'],
  [19, 'on doqquz'],
  [20, 'iyirmi'],
  [21, 'iyirmi bir'],
  [26, 'iyirmi altı'],
  [28, 'iyirmi səkkiz'],
  [30, 'otuz'],
  [31, 'otuz bir'],
  [40, 'qırx'],
  [44, 'qırx dörd'],
  [50, 'əlli'],
  [55, 'əlli beş'],
  [60, 'altmış'],
  [67, 'altmış yeddi'],
  [70, 'yetmiş'],
  [79, 'yetmiş doqquz'],
  [89, 'səksən doqquz'],
  [95, 'doxsan beş'],
  [100, 'yüz'],
  [101, 'yüz bir'],
  [103, 'yüz üç'],
  [110, 'yüz on'],
  [111, 'yüz on bir'],
  [123, 'yüz iyirmi üç'],
  [199, 'yüz doxsan doqquz'],
  [203, 'iki yüz üç'],
  [287, 'iki yüz səksən yeddi'],
  [356, 'üç yüz əlli altı'],
  [400, 'dörd yüz'],
  [434, 'dörd yüz otuz dörd'],
  [578, 'beş yüz yetmiş səkkiz'],
  [689, 'altı yüz səksən doqquz'],
  [729, 'yeddi yüz iyirmi doqquz'],
  [894, 'səkkiz yüz doxsan dörd'],
  [999, 'doqquz yüz doxsan doqquz'],
  [1000, 'min'],
  [1001, 'min bir'],
  [1010, 'min on'],
  [1011, 'min on bir'],
  [1097, 'min doxsan yeddi'],
  [1100, 'min yüz'],
  [1104, 'min yüz dörd'],
  [1110, 'min yüz on'],
  [1243, 'min iki yüz qırx üç'],
  [2341, 'iki min üç yüz qırx bir'],
  [2385, 'iki min üç yüz səksən beş'],
  [3766, 'üç min yeddi yüz altmış altı'],
  [4196, 'dörd min yüz doxsan altı'],
  [5846, 'beş min səkkiz yüz qırx altı'],
  [6459, 'altı min dörd yüz əlli doqquz'],
  [7232, 'yeddi min iki yüz otuz iki'],
  [8569, 'səkkiz min beş yüz altmış doqquz'],
  [9539, 'doqquz min beş yüz otuz doqquz'],
  [10_000, 'on min'],
  [10_010, 'on min on'],
  [10_100, 'on min yüz'],
  [10_110, 'on min yüz on'],
  [11_000, 'on bir min'],
  [35_000, 'otuz beş min'],
  [116_331, 'yüz on altı min üç yüz otuz bir'],
  [116_330, 'yüz on altı min üç yüz otuz'],
  [500_000, 'beş yüz min'],
  [501_000, 'beş yüz bir min'],
  [1_000_000, 'bir milyon'],
  [1_000_001, 'bir milyon bir'],
  [1_000_111, 'bir milyon yüz on bir'],
  [4_000_000, 'dörd milyon'],
  [100_001_000, 'yüz milyon min'],
  [100_001_001, 'yüz milyon min bir'],
  [100_010_000, 'yüz milyon on min'],
  [100_010_001, 'yüz milyon on min bir'],
  [100_011_000, 'yüz milyon on bir min'],
  [100_011_001, 'yüz milyon on bir min bir'],
  [101_011_001, 'yüz bir milyon on bir min bir'],
  [101_011_010, 'yüz bir milyon on bir min on'],
  [111_000_111, 'yüz on bir milyon yüz on bir'],
  [111_001_111, 'yüz on bir milyon min yüz on bir'],
  [111_111_111, 'yüz on bir milyon yüz on bir min yüz on bir'],
  [1_000_000_000, 'bir milyard'],
  [1_101_011_010, 'bir milyard yüz bir milyon on bir min on'],
  [1_234_567_890, 'bir milyard iki yüz otuz dörd milyon beş yüz altmış yeddi min səkkiz yüz doxsan'],
  [101_101_011_010, 'yüz bir milyard yüz bir milyon on bir min on'],
  [1_000_000_000_001, 'bir trilyon bir'],
  [10_000_000_000_000, 'on trilyon'],
  [100_000_000_000_000, 'yüz trilyon'],
  [1_000_000_000_000_000n, 'bir kvadrilyon'],
  [1_000_000_000_000_000_000n, 'bir kvintilyon'],
]

/**
 * Ordinal number test cases
 * Format: [input, expected_output, options?]
 */
export const ordinal = [
  // Special forms for 1-10
  [1, 'birinci'],
  [2, 'ikinci'],
  [3, 'üçüncü'],
  [4, 'dördüncü'],
  [5, 'beşinci'],
  [6, 'altıncı'],
  [7, 'yeddinci'],
  [8, 'səkkizinci'],
  [9, 'doqquzuncu'],
  [10, 'onuncu'],

  // Teens (vowel harmony)
  [11, 'on birinci'],
  [12, 'on ikinci'],
  [15, 'on beşinci'],
  [16, 'on altıncı'],
  [17, 'on yeddinci'],
  [19, 'on doqquzuncu'],

  // Tens
  [20, 'iyirminci'],
  [21, 'iyirmi birinci'],
  [22, 'iyirmi ikinci'],
  [30, 'otuzuncu'],
  [40, 'qırxıncı'],
  [50, 'əllinci'],
  [60, 'altmışıncı'],
  [70, 'yetmişinci'],
  [80, 'səksəninci'],
  [90, 'doxsanıncı'],

  // Hundreds
  [100, 'yüzüncü'],
  [101, 'yüz birinci'],
  [200, 'iki yüzüncü'],

  // Thousands
  [1000, 'mininci'],
  [1001, 'min birinci'],
  [1002, 'min ikinci'],

  // Scale words
  [1_000_000, 'bir milyonuncu'],
  [1_000_000_000, 'bir milyardıncı'],
]

/**
 * Currency test cases (Azerbaijani Manat)
 * Format: [input, expected_output, options?]
 */
export const currency = [
  // Zero
  [0, 'sıfır manat'],

  // Whole manat
  [1, 'bir manat'],
  [2, 'iki manat'],
  [5, 'beş manat'],
  [10, 'on manat'],
  [21, 'iyirmi bir manat'],
  [42, 'qırx iki manat'],
  [100, 'yüz manat'],
  [1000, 'min manat'],
  [2_000_000_000, 'iki milyard manat'],

  // Qəpik only
  [0.01, 'bir qəpik'],
  [0.25, 'iyirmi beş qəpik'],
  [0.50, 'əlli qəpik'],
  [0.99, 'doxsan doqquz qəpik'],

  // Manat and qəpik
  [1.01, 'bir manat bir qəpik'],
  [1.50, 'bir manat əlli qəpik'],
  [42.50, 'qırx iki manat əlli qəpik'],
  [100.99, 'yüz manat doxsan doqquz qəpik'],

  // Negative amounts
  [-1, 'mənfi bir manat'],
  [-42.50, 'mənfi qırx iki manat əlli qəpik'],

  // Edge cases
  ['5.00', 'beş manat'],
]
