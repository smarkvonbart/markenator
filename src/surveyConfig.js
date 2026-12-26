// ============================================================================
// GOOGLE SHEETS SURVEY ENDPOINT CONFIG
// ============================================================================
// Чтобы ответы из раздела «ОПРОС» прилетали прямо в твою Google Таблицу:
// 1. Создай Google Таблицу (например, "Markenator — Опрос сайта").
// 2. В меню таблицы открой: Расширения -> Apps Script.
// 3. Вставь код из файла docs/google-sheets-survey-script.gs и нажми:
//    Начать развёртывание -> Новое развёртывание -> Веб-приложение
//    (Выполнять от имени: Меня, У кого есть доступ: Все).
// 4. Скопируй полученный URL (https://script.google.com/macros/s/.../exec)
//    и вставь его ниже вместо пустой строки.

export const SURVEY_CONFIG = {
  spreadsheetId: '1KfI1DsbmbPOTJlq4LMeYKsJy9URQLrE2I9C_LyhnPRE',
  googleSheetsWebAppUrl: 'https://script.google.com/macros/s/AKfycbzXqlPKdyHfp-FaaQ-FQO6q63yP0TLtSCNtbKaGFo8KSlUgIixxPF5clneRyNEZsrdz/exec',
};
