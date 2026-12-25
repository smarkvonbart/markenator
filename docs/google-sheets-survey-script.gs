/**
 * Google Apps Script для приёма ответов опроса по блогу с сайта Markenator (GitHub Pages)
 * прямо в Google Таблицу.
 *
 * Как подключить за 60 секунд:
 * 1. Открой свою Google Таблицу -> Расширения -> Apps Script.
 * 2. Удали всё и вставь этот код -> Сохрани (Ctrl+S).
 * 3. Нажми «Начать развёртывание» -> «Новое развёртывание».
 * 4. Тип: «Веб-приложение».
 *    - Выполнять от имени: «От моего имени»
 *    - У кого есть доступ: «Все» (Anyone)
 * 5. Нажми «Начать развёртывание», выдай доступ и скопируй URL.
 * 6. Вставь этот URL в src/surveyConfig.js -> googleSheetsWebAppUrl.
 */

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Дата и время',
        'Откуда узнал про блог',
        'Какого контента больше',
        'Лучший формат роликов',
        'Чего не хватает в блоге',
        'Оценка (1-10)',
        'Идея / Сообщение Марку',
        'Устройство',
      ]);
      sheet.getRange(1, 1, 1, 8).setFontWeight('bold');
    }

    var data = JSON.parse(e.postData.contents);

    sheet.appendRow([
      new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Kaliningrad' }),
      data.source || '',
      data.reelsTopic || '',
      data.format || '',
      data.missing || '',
      data.rating || '',
      data.comment || '',
      data.device || '',
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ready', app: 'Markenator Blog Survey' }))
    .setMimeType(ContentService.MimeType.JSON);
}
