import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractLotteryCode,
  buildCaixaBolaoUrl,
  getDaysForGame,
  getGamesForDay,
  generateSvgQrCode,
  normalizeScheduleData,
  formatDayBadgeLabel,
  DAYS_OF_WEEK,
  SCHEDULE_DATA
} from './lottery';

test('extractLotteryCode correctly identifies and normalizes 6 digits from Caixa URLs and inputs', () => {
  // Test full 6-digit URL
  assert.equal(
    extractLotteryCode('https://www.loteriasonline.caixa.gov.br/silce-web/#/bolao-caixa/124832'),
    '124832'
  );
  // Test URL with trailing slash and leading zeros
  assert.equal(
    extractLotteryCode('https://www.loteriasonline.caixa.gov.br/silce-web/#/bolao-caixa/009876/'),
    '009876'
  );
  // Test legacy 4-digit URL padded to 6 digits
  assert.equal(
    extractLotteryCode('https://www.loteriasonline.caixa.gov.br/silce-web/#/bolao-caixa/4832'),
    '004832'
  );
  // Test raw 6-digit and 4-digit codes
  assert.equal(extractLotteryCode('654321'), '654321');
  assert.equal(extractLotteryCode('  1234  '), '001234');
  // Fallback default
  assert.equal(extractLotteryCode(''), '004832');
});

test('buildCaixaBolaoUrl produces the official Caixa URL with 6-digit code', () => {
  assert.equal(
    buildCaixaBolaoUrl('124832'),
    'https://www.loteriasonline.caixa.gov.br/silce-web/#/bolao-caixa/124832'
  );
  assert.equal(
    buildCaixaBolaoUrl('https://site.com/bolao-caixa/005521'),
    'https://www.loteriasonline.caixa.gov.br/silce-web/#/bolao-caixa/005521'
  );
  assert.equal(
    buildCaixaBolaoUrl('4832'),
    'https://www.loteriasonline.caixa.gov.br/silce-web/#/bolao-caixa/004832'
  );
});

test('SCHEDULE_DATA complies with official Caixa lottery days and includes Domingo', () => {
  assert.ok(DAYS_OF_WEEK.includes('Domingo'));
  assert.deepEqual(getGamesForDay('Domingo'), []);

  // Segunda: Lotofácil, Quina, Dupla Sena, Lotomania, Super Sete
  assert.deepEqual(getGamesForDay('Segunda'), [
    'Lotofácil', 'Quina', 'Dupla Sena', 'Lotomania', 'Super Sete'
  ]);

  // Terça: Mega-Sena, Lotofácil, Quina, Timemania, Dia de Sorte
  assert.deepEqual(getGamesForDay('Terça'), [
    'Mega-Sena', 'Lotofácil', 'Quina', 'Timemania', 'Dia de Sorte'
  ]);

  // Quarta: Lotofácil, Quina, +Milionária, Dupla Sena, Lotomania, Super Sete, Federal
  assert.deepEqual(getGamesForDay('Quarta'), [
    'Lotofácil', 'Quina', '+Milionária', 'Dupla Sena', 'Lotomania', 'Super Sete', 'Federal'
  ]);

  // Quinta: Mega-Sena, Lotofácil, Quina, Timemania, Dia de Sorte
  assert.deepEqual(getGamesForDay('Quinta'), [
    'Mega-Sena', 'Lotofácil', 'Quina', 'Timemania', 'Dia de Sorte'
  ]);

  // Sexta: Lotofácil, Quina, Dupla Sena, Lotomania, Super Sete
  assert.deepEqual(getGamesForDay('Sexta'), [
    'Lotofácil', 'Quina', 'Dupla Sena', 'Lotomania', 'Super Sete'
  ]);

  // Sábado: Mega-Sena, Lotofácil, Quina, +Milionária, Timemania, Dia de Sorte, Federal
  assert.deepEqual(getGamesForDay('Sábado'), [
    'Mega-Sena', 'Lotofácil', 'Quina', '+Milionária', 'Timemania', 'Dia de Sorte', 'Federal'
  ]);
});

test('normalizeScheduleData preserves Domingo games and backfills missing Domingo', () => {
  const legacy = { Segunda: ['Lotofácil'] };
  const normalized = normalizeScheduleData(legacy);
  assert.deepEqual(normalized['Domingo'], []);
  assert.deepEqual(normalized['Segunda'], ['Lotofácil']);

  const withSunday = normalizeScheduleData({ ...SCHEDULE_DATA, Domingo: ['Mega-Sena'] });
  assert.deepEqual(getGamesForDay('Domingo', withSunday), ['Mega-Sena']);
  assert.deepEqual(getDaysForGame('Mega-Sena', withSunday), ['Terça', 'Quinta', 'Sábado', 'Domingo']);
});

test('formatDayBadgeLabel formats weekdays with -feira and keeps Sábado/Domingo clean', () => {
  assert.equal(formatDayBadgeLabel('Segunda'), 'Segunda-feira');
  assert.equal(formatDayBadgeLabel('Sábado'), 'Sábado');
  assert.equal(formatDayBadgeLabel('Domingo'), 'Domingo');
});

test('getDaysForGame correctly retrieves all draw days for each game', () => {
  const megaDays = getDaysForGame('Mega-Sena');
  assert.deepEqual(megaDays, ['Terça', 'Quinta', 'Sábado']);

  const federalDays = getDaysForGame('Federal');
  assert.deepEqual(federalDays, ['Quarta', 'Sábado']);

  const milionariaDays = getDaysForGame('+Milionária');
  assert.deepEqual(milionariaDays, ['Quarta', 'Sábado']);

  const duplaSenaDays = getDaysForGame('Dupla Sena');
  assert.deepEqual(duplaSenaDays, ['Segunda', 'Quarta', 'Sexta']);
});

test('generateSvgQrCode creates valid transparent SVG for CorelDRAW', () => {
  const matrix = [
    [true, false],
    [false, true]
  ];
  const svg = generateSvgQrCode('test', '#003366', matrix);
  assert.ok(svg.includes('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes('fill="none"')); // Transparent background
  assert.ok(svg.includes('fill="#003366"'));
  assert.ok(svg.includes('viewBox="0 0 48 48"'));
});
