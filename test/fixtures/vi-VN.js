/**
 * Cardinal number test cases
 * Format: [input, expected_output, options?]
 */
export const cardinal = [
  [0.01, 'không phẩy không một'],
  [0.007, 'không phẩy không không bảy'],
  [5.5, 'năm phẩy năm'],
  [17.42, 'mười bảy phẩy bốn mươi hai'],
  [27.312, 'hai mươi bảy phẩy ba trăm mười hai'],
  [53.486, 'năm mươi ba phẩy bốn trăm tám mươi sáu'],
  [300.42, 'ba trăm phẩy bốn mươi hai'],
  [4196.42, 'bốn nghìn một trăm chín mươi sáu phẩy bốn mươi hai'],

  [-17.42, 'âm mười bảy phẩy bốn mươi hai'],
  [-1, 'âm một'],
  [-20, 'âm hai mươi'],

  [0, 'không'],
  [1, 'một'],
  [2, 'hai'],
  [3, 'ba'],
  [11, 'mười một'],
  [12, 'mười hai'],
  [16, 'mười sáu'],
  [19, 'mười chín'],
  [20, 'hai mươi'],
  [21, 'hai mươi mốt'],
  [26, 'hai mươi sáu'],
  [28, 'hai mươi tám'],
  [30, 'ba mươi'],
  [31, 'ba mươi mốt'],
  [40, 'bốn mươi'],
  [44, 'bốn mươi bốn'],
  [50, 'năm mươi'],
  [55, 'năm mươi lăm'],
  [60, 'sáu mươi'],
  [67, 'sáu mươi bảy'],
  [70, 'bảy mươi'],
  [79, 'bảy mươi chín'],
  [89, 'tám mươi chín'],
  [95, 'chín mươi lăm'],
  [100, 'một trăm'],
  [101, 'một trăm lẻ một'],
  [199, 'một trăm chín mươi chín'],
  [203, 'hai trăm lẻ ba'],
  [287, 'hai trăm tám mươi bảy'],
  [312, 'ba trăm mười hai'],
  [356, 'ba trăm năm mươi sáu'],
  [400, 'bốn trăm'],
  [434, 'bốn trăm ba mươi bốn'],
  [578, 'năm trăm bảy mươi tám'],
  [689, 'sáu trăm tám mươi chín'],
  [729, 'bảy trăm hai mươi chín'],
  [894, 'tám trăm chín mươi bốn'],
  [999, 'chín trăm chín mươi chín'],
  [1000, 'một nghìn'],
  [1001, 'một nghìn không trăm lẻ một'],
  [1045, 'một nghìn không trăm bốn mươi lăm'],
  [1097, 'một nghìn không trăm chín mươi bảy'],
  [1104, 'một nghìn một trăm lẻ bốn'],
  [1243, 'một nghìn hai trăm bốn mươi ba'],
  [2385, 'hai nghìn ba trăm tám mươi lăm'],
  [3766, 'ba nghìn bảy trăm sáu mươi sáu'],
  [4196, 'bốn nghìn một trăm chín mươi sáu'],
  [5846, 'năm nghìn tám trăm bốn mươi sáu'],
  [6459, 'sáu nghìn bốn trăm năm mươi chín'],
  [7232, 'bảy nghìn hai trăm ba mươi hai'],
  [8569, 'tám nghìn năm trăm sáu mươi chín'],
  [9539, 'chín nghìn năm trăm ba mươi chín'],
  [1_000_000, 'một triệu'],
  [10_010, 'mười nghìn không trăm mười'],
  [1_000_001, 'một triệu không trăm lẻ một'],
  [1_000_100, 'một triệu một trăm'],
  [1_350_050, 'một triệu ba trăm năm mươi nghìn không trăm năm mươi'],
  [2_075_005, 'hai triệu không trăm bảy mươi lăm nghìn không trăm lẻ năm'],
  [2_076_244, 'hai triệu không trăm bảy mươi sáu nghìn hai trăm bốn mươi bốn'],
  [5_011_012, 'năm triệu không trăm mười một nghìn không trăm mười hai'],
  [4_000_000, 'bốn triệu'],
  [3_000_000_007, 'ba tỷ không trăm lẻ bảy'],
  [1_045_000_000, 'một tỷ không trăm bốn mươi lăm triệu'],
  [1_500_000_000_000, 'một nghìn năm trăm tỷ'],
  [10_000_000_000_000, 'mười nghìn tỷ'],
  [100_000_000_000_000, 'một trăm nghìn tỷ'],
  [436_059_742_000_000, 'bốn trăm ba mươi sáu nghìn không trăm năm mươi chín tỷ bảy trăm bốn mươi hai triệu'],
  [1_000_000_000_000_000n, 'một triệu tỷ'],
  [1_350_050_000_000_000n, 'một triệu ba trăm năm mươi nghìn không trăm năm mươi tỷ'],
  [2_279_735_577_000_000n, 'hai triệu hai trăm bảy mươi chín nghìn bảy trăm ba mươi lăm tỷ năm trăm bảy mươi bảy triệu'],
  [1_000_000_000_000_000_000n, 'một tỷ tỷ'],
  [18_446_744_073_709_551_615n, 'mười tám tỷ tỷ bốn trăm bốn mươi sáu triệu bảy trăm bốn mươi bốn nghìn không trăm bảy mươi ba tỷ bảy trăm lẻ chín triệu năm trăm năm mươi mốt nghìn sáu trăm mười lăm'],
]

/**
 * Ordinal number test cases
 * Format: [input, expected_output, options?]
 */
export const ordinal = [
  // Special cases: 1st uses "nhất" and 4th uses "tư"
  [1, 'thứ nhất'],
  [4, 'thứ tư'],

  // Regular ordinals use cardinal
  [2, 'thứ hai'],
  [3, 'thứ ba'],
  [5, 'thứ năm'],
  [6, 'thứ sáu'],
  [7, 'thứ bảy'],
  [8, 'thứ tám'],
  [9, 'thứ chín'],
  [10, 'thứ mười'],

  // Teens
  [11, 'thứ mười một'],
  [12, 'thứ mười hai'],
  [15, 'thứ mười lăm'],
  [19, 'thứ mười chín'],

  // Tens with special forms
  [20, 'thứ hai mươi'],
  [21, 'thứ hai mươi mốt'],
  [25, 'thứ hai mươi lăm'],
  [30, 'thứ ba mươi'],
  [42, 'thứ bốn mươi hai'],
  [55, 'thứ năm mươi lăm'],
  [99, 'thứ chín mươi chín'],

  // Hundreds
  [100, 'thứ một trăm'],
  [101, 'thứ một trăm lẻ một'],
  [200, 'thứ hai trăm'],

  // Thousands
  [1000, 'thứ một nghìn'],
  [1001, 'thứ một nghìn không trăm lẻ một'],

  // Millions
  [1000000, 'thứ một triệu'],
  [1_000_001, 'thứ một triệu không trăm lẻ một'],
  [1_500_000_000_000, 'thứ một nghìn năm trăm tỷ'],
]

/**
 * Currency test cases (Vietnamese Dong)
 * Format: [input, expected_output, options?]
 */
export const currency = [
  // Zero
  [0, 'không đồng'],

  // Whole amounts
  [1, 'một đồng'],
  [2, 'hai đồng'],
  [5, 'năm đồng'],
  [10, 'mười đồng'],
  [21, 'hai mươi mốt đồng'],
  [55, 'năm mươi lăm đồng'],
  [100, 'một trăm đồng'],
  [101, 'một trăm lẻ một đồng'],
  [1000, 'một nghìn đồng'],
  [1001, 'một nghìn không trăm lẻ một đồng'],
  [10000, 'mười nghìn đồng'],
  [100000, 'một trăm nghìn đồng'],
  [1000000, 'một triệu đồng'],
  [1_005_000, 'một triệu không trăm lẻ năm nghìn đồng'],
  [1_150_195_000_000, 'một nghìn một trăm năm mươi tỷ một trăm chín mươi lăm triệu đồng'],

  // Negative amounts
  [-1, 'âm một đồng'],
  [-1000, 'âm một nghìn đồng'],

  // Edge cases (decimals rounded)
  ['5.00', 'năm đồng'],
]
