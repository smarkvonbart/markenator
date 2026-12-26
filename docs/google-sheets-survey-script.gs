/**
 * Google Apps Script для приёма ответов опроса И анонимной статистики посещений
 * с сайта https://markenator.cv прямо в Google Таблицу (листы «Ответы» и «Посещения»).
 */

function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var data = JSON.parse(e.postData.contents);
    var now = new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Kaliningrad' });

    if (data.type === 'visit') {
      var vSheet = ss.getSheetByName('Посещения') || ss.insertSheet('Посещения');
      if (vSheet.getLastRow() === 0) {
        vSheet.appendRow([
          'Дата и время',
          'Событие',
          'Раздел / Деталь',
          'Откуда пришёл',
          'Устройство',
          'Экран',
          'Сессия',
        ]);
        vSheet.getRange(1, 1, 1, 7).setFontWeight('bold');
      }
      vSheet.appendRow([
        now,
        data.event || 'Открытие сайта',
        data.detail || '/',
        data.referrer || 'Прямой заход',
        data.device || '',
        data.screen || '',
        data.session || '',
      ]);
    } else {
      var sheet = ss.getSheetByName('Ответы') || ss.getActiveSheet();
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
      sheet.appendRow([
        now,
        data.source || '',
        data.reelsTopic || '',
        data.format || '',
        data.missing || '',
        data.rating || '',
        data.comment || '',
        data.device || '',
      ]);
    }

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
    .createTextOutput(JSON.stringify({ status: 'ready', app: 'Markenator Analytics & Survey' }))
    .setMimeType(ContentService.MimeType.JSON);
}
