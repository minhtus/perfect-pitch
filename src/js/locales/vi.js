// Tiếng Việt. Same keys as en.js (missing keys fall back to English).
// Note names stay as letters (C, D, E …) to match the buttons and the staff; middle C is called C4.
// Vietnamese has no plural forms, so plural keys only need .other.
(function (root) {
  'use strict';
  const vi = {
    // Page
    'app.title': 'Perfect Pitch',
    'app.description': 'Ứng dụng luyện piano miễn phí: đọc nốt, đọc hợp âm và luyện tai nghe nốt, hợp âm.',
    'app.tabs': 'Bài tập',
    'lang.name': 'Tiếng Việt',
    'lang.label': 'Ngôn ngữ',

    // Tabs
    'tab.note': 'Đọc nốt',
    'tab.chord': 'Đọc hợp âm',
    'tab.hearnote': 'Nghe nốt',
    'tab.listen': 'Nghe hợp âm',

    // MIDI
    'midi.connected': '● Đã kết nối đàn',
    'midi.denied': '○ MIDI bị chặn',
    'midi.unsupported': '○ Không hỗ trợ MIDI',
    'midi.none': '○ Chưa kết nối đàn',
    'midi.detail.connected': 'Đã kết nối đàn: {names}',
    'midi.detail.denied': 'Quyền truy cập MIDI đã bị chặn',
    'midi.detail.unsupported': 'Trình duyệt này không hỗ trợ MIDI (hãy dùng Chrome hoặc Edge)',
    'midi.detail.none': 'Chưa kết nối đàn (vẫn có thể dùng phím trên màn hình)',

    // Settings
    'opt.clef': 'Khóa nhạc',
    'opt.clef.treble': 'Khóa Sol',
    'opt.clef.bass': 'Khóa Fa',
    'opt.clef.both': 'Cả hai',
    'opt.range': 'Âm vực',
    'opt.range.beginner': 'Quanh nốt C4',
    'opt.range.staff': 'Khuông nhạc',
    'opt.range.ledger': 'Khuông nhạc + 2 dòng kẻ phụ',
    'opt.range.wide': 'Khuông nhạc + 4 dòng kẻ phụ',
    'opt.octaves.other': '{count} quãng tám ({from}–{to})',
    'opt.answerBy': 'Trả lời bằng',
    'opt.answerBy.noteName': 'Tên nốt',
    'opt.answerBy.exactKey': 'Phím đàn',
    'opt.answerBy.chordName': 'Tên hợp âm',
    'opt.answerBy.exactKeys': 'Phím đàn',
    'opt.answerBy.chordType': 'Loại hợp âm',
    'opt.answerBy.exactChord': 'Tên hợp âm',
    'opt.accidentals': 'Thêm dấu ♯ ♭',
    'opt.chordTypes': 'Loại hợp âm',
    'opt.sevenths': 'Thêm hợp âm 7',
    'opt.inversions': 'Thêm thể đảo',
    'opt.playback': 'Kiểu phát',
    'opt.playback.block': 'Đánh cùng lúc',
    'opt.playback.arpeggio': 'Đánh rải',
    'opt.playback.both': 'Rải rồi đánh cùng lúc',

    // Music terms
    'quality.maj': 'Trưởng',
    'quality.min': 'Thứ',
    'quality.dim': 'Giảm',
    'quality.aug': 'Tăng',
    'quality.maj7': 'Trưởng 7',
    'quality.dom7': 'Bảy',
    'quality.min7': 'Thứ 7',
    'quality.hdim7': 'Thứ 7 giảm 5',
    'quality.dim7': 'Giảm 7',
    'inversion.0': 'Thể gốc',
    'inversion.1': 'Thể đảo 1',
    'inversion.2': 'Thể đảo 2',
    'inversion.3': 'Thể đảo 3',
    'clef.treble': 'khóa Sol',
    'clef.bass': 'khóa Fa',

    // Shared pieces
    'ui.either': '{a} hoặc {b}',
    'ui.chordRow': '{quality} (phím số {n})',
    'ui.checkChord': 'Kiểm tra',
    'piano.key': 'Phím đàn {midi}',

    // Scoreboard
    'score.correct': 'Đúng {value}',
    'score.streak': 'Chuỗi {value}',
    'score.best': 'Kỷ lục {value}',

    // Progress panel
    'stats.title': 'Tiến độ của bạn',
    'stats.answered': 'Đã trả lời',
    'stats.accuracy': 'Độ chính xác',
    'stats.avgTime': 'Thời gian TB',
    'stats.today': 'Hôm nay',
    'stats.bestStreak': 'Chuỗi dài nhất',
    'stats.seconds': '{value} giây',
    'stats.needsWork': 'Cần luyện thêm (sẽ xuất hiện thường xuyên hơn)',
    'stats.rightWrong': '{right}✓ {wrong}✗',
    'stats.empty': 'Các câu bạn trả lời sai sẽ hiện ở đây.',
    'stats.reset': 'Xóa tiến độ',
    'stats.resetConfirm': 'Bấm thêm lần nữa để xóa tiến độ bài này',

    // Answer feedback
    'feedback.right': '✓ {answer}',
    'feedback.wrong': '✗ Đáp án đúng: {answer}',
    'feedback.wrongGiven': '✗ Đáp án đúng: {answer} ({given})',
    'feedback.youSaid': 'bạn chọn {answer}',
    'feedback.youPressed': 'bạn bấm {answer}',

    // Read notes
    'note.prompt.key': 'Bấm phím này',
    'note.hint.key': 'Bấm đúng phím ở đúng quãng tám, trên bàn phím bên dưới hoặc trên đàn của bạn. C4 là nốt C ở giữa đàn.',
    'note.hint.name': 'Trả lời bằng các nút, bàn phím máy tính (C D E F G A B; Shift + chữ cái = ♯), hoặc bấm nốt đó ở quãng tám bất kỳ trên bàn phím bên dưới hay trên đàn của bạn.',
    'note.item': '{note} ({clef})',

    // Read chords
    'chord.prompt.key': 'Bấm các phím này',
    'chord.hint.key': 'Bấm đúng các nốt đang hiển thị, ở đúng quãng tám: chọn các phím bên dưới rồi bấm Kiểm tra (hoặc Enter), hoặc chơi trên đàn của bạn.',
    'chord.hint.name': 'Bấm vào tên hợp âm. Dùng bàn phím máy tính: gõ số thứ tự hàng (1 = hàng trên cùng), rồi chữ cái (Shift + chữ cái = ♯). Chơi hợp âm ở quãng tám bất kỳ trên bàn phím bên dưới hoặc trên đàn cũng được tính.',
    'chord.youSaid': 'bạn chọn {root} {quality}',
    'chord.item': '{chord}, {clef}',
    'chord.itemInv': '{chord} ({inversion}), {clef}',

    // Hear notes / Hear chords
    'hear.start': '▶ Bắt đầu',
    'hear.again': '↻ Nghe lại',
    'hear.reference': 'Nghe C4',
    'hear.referenceTitle': 'Nghe nốt C4 để làm mốc',
    'hear.correct': 'Nghe đáp án',
    'hear.yours': 'Nghe lựa chọn',
    'hear.yoursTitle': 'Nghe {answer}',
    'hear.next': 'Tiếp theo →',
    'hear.idle': 'Bấm Bắt đầu, nghe rồi trả lời.',
    'hear.ask.notes': 'Đây là nốt gì?',
    'hear.ask.exact': 'Đây là hợp âm gì?',
    'hear.ask.type': 'Hợp âm này thuộc loại nào?',
    'hear.hint.type': 'Space = nghe lại · phím số = trả lời · Enter = tiếp theo',
    'hear.hint.exact': 'Bấm vào tên hợp âm (bàn phím máy tính: số hàng, rồi chữ cái), tìm hợp âm trên bàn phím bên dưới rồi bấm Kiểm tra, hoặc chơi trên đàn của bạn. Space = nghe lại.',
    'hear.hint.noteKey': 'Bấm đúng phím vừa nghe, ở đúng quãng tám, trên bàn phím bên dưới hoặc trên đàn của bạn (C4 là nốt C ở giữa đàn). Space = nghe lại.',
    'hear.hint.noteName': 'Chọn tên nốt (gõ C D E F G A B; Shift + chữ cái = ♯), hoặc bấm nốt đó ở quãng tám bất kỳ trên bàn phím bên dưới hay trên đàn. Space = nghe lại.',
    'hear.yourKeys': 'các phím bạn chọn',
    'hear.yourPlaying': 'các nốt bạn chơi',
    'hear.item': '{quality}',
    'hear.itemInv': '{quality} ({inversion})',
    'hear.itemExact': '{item}, theo tên hợp âm',
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = vi;
  else root.I18n.add('vi', vi);
})(typeof window !== 'undefined' ? window : this);
