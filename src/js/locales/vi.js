// Tiếng Việt. Same keys as en.js (missing keys fall back to English).
// Note names stay as letters (C, D, E …) to match the buttons and the staff; "Đô giữa" = middle C.
// Vietnamese has no plural forms, so plural keys only need .other.
(function (root) {
  'use strict';
  const vi = {
    // Page
    'app.title': 'Perfect Pitch',
    'app.description': 'Luyện piano miễn phí: đọc nốt và hợp âm, luyện tai nghe nốt và hợp âm.',
    'app.tabs': 'Bài tập',
    'lang.name': 'Tiếng Việt',
    'lang.label': 'Ngôn ngữ',

    // Tabs
    'tab.note': 'Đọc nốt',
    'tab.chord': 'Đọc hợp âm',
    'tab.hearnote': 'Nghe nốt',
    'tab.listen': 'Nghe hợp âm',

    // MIDI
    'midi.connected': '● Đã nối đàn',
    'midi.denied': '○ MIDI bị chặn',
    'midi.unsupported': '○ Không hỗ trợ MIDI',
    'midi.none': '○ Chưa nối đàn',
    'midi.detail.connected': 'Đã nối đàn: {names}',
    'midi.detail.denied': 'Quyền truy cập MIDI bị chặn',
    'midi.detail.unsupported': 'Trình duyệt này không hỗ trợ MIDI (hãy dùng Chrome hoặc Edge)',
    'midi.detail.none': 'Chưa nối đàn (vẫn dùng được phím trên màn hình)',

    // Settings
    'opt.clef': 'Khóa nhạc',
    'opt.clef.treble': 'Khóa Sol',
    'opt.clef.bass': 'Khóa Fa',
    'opt.clef.both': 'Cả hai',
    'opt.range': 'Âm vực',
    'opt.range.beginner': 'Thế tay Đô giữa',
    'opt.range.staff': 'Khuông nhạc',
    'opt.range.ledger': 'Khuông + 2 dòng kẻ phụ',
    'opt.range.wide': 'Khuông + 4 dòng kẻ phụ',
    'opt.octaves.other': '{count} quãng tám ({from}–{to})',
    'opt.answerBy': 'Trả lời bằng',
    'opt.answerBy.noteName': 'Tên nốt',
    'opt.answerBy.exactKey': 'Đúng phím',
    'opt.answerBy.chordName': 'Tên hợp âm',
    'opt.answerBy.exactKeys': 'Đúng các phím',
    'opt.answerBy.chordType': 'Loại hợp âm',
    'opt.answerBy.exactChord': 'Đúng hợp âm',
    'opt.accidentals': '♯ và ♭',
    'opt.chordTypes': 'Loại hợp âm',
    'opt.inversions': 'Thể đảo',
    'opt.playback': 'Cách chơi',
    'opt.playback.block': 'Cùng lúc',
    'opt.playback.arpeggio': 'Rải',
    'opt.playback.both': 'Rải, rồi cùng lúc',

    // Music terms
    'quality.maj': 'Trưởng',
    'quality.min': 'Thứ',
    'quality.dim': 'Giảm',
    'quality.aug': 'Tăng',
    'quality.maj7': 'Bảy trưởng',
    'quality.dom7': 'Bảy át',
    'quality.min7': 'Bảy thứ',
    'quality.hdim7': 'Bảy nửa giảm',
    'quality.dim7': 'Bảy giảm',
    'inversion.0': 'Thể gốc',
    'inversion.1': 'Thể đảo 1',
    'inversion.2': 'Thể đảo 2',
    'inversion.3': 'Thể đảo 3',
    'clef.treble': 'khóa Sol',
    'clef.bass': 'khóa Fa',

    // Shared pieces
    'ui.either': '{a} hoặc {b}',
    'ui.chordRow': '{quality} (phím {n})',
    'ui.checkChord': 'Kiểm tra',
    'piano.key': 'Phím đàn {midi}',

    // Scoreboard
    'score.correct': '{value} đúng',
    'score.streak': 'chuỗi {value}',
    'score.best': 'kỷ lục {value}',

    // Progress panel
    'stats.title': 'Tiến độ của bạn',
    'stats.answered': 'Đã trả lời',
    'stats.accuracy': 'Độ chính xác',
    'stats.avgTime': 'Thời gian TB',
    'stats.today': 'Hôm nay',
    'stats.bestStreak': 'Chuỗi dài nhất',
    'stats.seconds': '{value} giây',
    'stats.needsWork': 'Cần luyện thêm (hiện thường hơn)',
    'stats.rightWrong': '{right}✓ {wrong}✗',
    'stats.empty': 'Những câu trả lời sai sẽ hiện ở đây.',
    'stats.reset': 'Xóa tiến độ',
    'stats.resetConfirm': 'Bấm lần nữa để xóa tiến độ của bài này',

    // Answer feedback
    'feedback.right': '✓ {answer}',
    'feedback.wrong': '✗ Đáp án là {answer}',
    'feedback.wrongGiven': '✗ Đáp án là {answer} ({given})',
    'feedback.youSaid': 'bạn chọn {answer}',
    'feedback.youPressed': 'bạn bấm {answer}',

    // Read notes
    'note.prompt.key': 'Bấm phím này',
    'note.hint.key': 'Bấm đúng phím, đúng quãng tám, trên bàn phím bên dưới hoặc trên đàn của bạn. Đô giữa được ghi là C4.',
    'note.hint.name': 'Trả lời bằng các nút, bàn phím máy tính (C D E F G A B; Shift + chữ = ♯), hoặc phím ở quãng tám bất kỳ bên dưới / trên đàn của bạn.',
    'note.item': '{note} ({clef})',

    // Read chords
    'chord.prompt.key': 'Bấm các phím này',
    'chord.hint.key': 'Bấm đúng các nốt hiển thị, đúng quãng tám: chọn phím bên dưới rồi bấm Kiểm tra (hoặc Enter), hoặc chơi trên đàn của bạn.',
    'chord.hint.name': 'Bấm vào tên hợp âm. Bàn phím: số hàng (1 = hàng trên cùng), rồi chữ cái (Shift + chữ = ♯). Chơi hợp âm trên phím bên dưới hoặc trên đàn, ở quãng tám bất kỳ, cũng được tính.',
    'chord.youSaid': 'bạn chọn {root} {quality}',
    'chord.item': '{chord}, {clef}',
    'chord.itemInv': '{chord} ({inversion}), {clef}',

    // Hear notes / Hear chords
    'hear.start': '▶ Bắt đầu',
    'hear.again': '↻ Nghe lại',
    'hear.reference': 'Nốt C mẫu',
    'hear.referenceTitle': 'Nghe Đô giữa để định hướng',
    'hear.correct': 'Nghe đáp án',
    'hear.yours': 'Nghe của bạn',
    'hear.yoursTitle': 'Nghe {answer}',
    'hear.next': 'Tiếp →',
    'hear.idle': 'Bấm Bắt đầu, lắng nghe, rồi trả lời.',
    'hear.ask.notes': 'Đây là nốt gì?',
    'hear.ask.exact': 'Đây là hợp âm gì?',
    'hear.ask.type': 'Đây là loại hợp âm gì?',
    'hear.hint.type': 'Space = nghe lại · phím số = trả lời · Enter = tiếp',
    'hear.hint.exact': 'Bấm vào tên hợp âm (bàn phím: số hàng, rồi chữ cái). Hoặc tìm hợp âm trên phím bên dưới rồi bấm Kiểm tra, hoặc chơi trên đàn của bạn. Space = nghe lại.',
    'hear.hint.noteKey': 'Bấm đúng phím bạn nghe, đúng quãng tám, trên phím bên dưới hoặc trên đàn (Đô giữa = C4). Space = nghe lại.',
    'hear.hint.noteName': 'Gọi tên nốt (phím C D E F G A B; Shift + chữ = ♯) hoặc bấm nốt đó ở quãng tám bất kỳ bên dưới / trên đàn. Space = nghe lại.',
    'hear.yourKeys': 'các phím bạn chọn',
    'hear.yourPlaying': 'những gì bạn chơi',
    'hear.item': '{quality}',
    'hear.itemInv': '{quality} ({inversion})',
    'hear.itemExact': '{item}, đúng hợp âm',
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = vi;
  else root.I18n.add('vi', vi);
})(typeof window !== 'undefined' ? window : this);
