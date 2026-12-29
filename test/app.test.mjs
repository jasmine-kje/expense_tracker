// www/app.js에서 문자 해석 코드를 그대로 꺼내 시험한다
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../www/app.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert(i >= 0 && j > i, a); return html.slice(i, j); };
const src = cut("const COL=['", 'const won=') + cut('const okDate=', 'function amount(')
  + "let cats=DEF,learn={},fc='';const cat=id=>cats.find(c=>c.id===id),subOf=(c,s)=>cat(c)?.subs.find(x=>x.id===s);"
  + cut('function guess(', 'const vis=') + cut('const JUNK=', 'let smR=[]')
  + ';return{readSms,cat,classify,cardOf,wayFor,shopOf,set:o=>{if(o.AR)AR=o.AR.map(norm);if(o.learn)learn=o.learn;if(o.pay)pay=o.pay}}';
const { readSms, cat, classify, cardOf, wayFor, shopOf, set } = new Function(src)();
const at = new Date(2026, 11, 28, 15).getTime();
const cases = [
  ['[Web발신]\n신한카드(1234)승인 홍*동 12,000원(일시불)12/28 14:05 스타벅스강남점 누적340,000원', '2026-12-28', 12000, '스타벅스강남점', '카페'],
  ['[Web발신]\nKB국민카드1234승인\n홍*동님\n45,300원 일시불\n12/27 19:20\n이마트 성수점\n누적1,240,000원', '2026-12-27', 45300, '이마트 성수점', '식재료비'],
  ['[Web발신]\n삼성1234승인 홍*동\n8,900원 일시불\n12/26 08:11 GS25역삼점\n누적340,000원', '2026-12-26', 8900, 'GS25역삼점', '식비'],
  ['[Web발신]\n현대카드 M 승인\n홍*동\n120,000원 3개월\n12/24 11:00\n(주)무신사\n누적500,000원', '2026-12-24', 120000, '무신사', '의류'],
  ['[Web발신]\n[KB]12/20 14:05\n1234**567\n쿠팡이츠\n체크카드출금\n21,500\n잔액100,000', '2026-12-20', 21500, '쿠팡이츠', '외식비'],
  ['₩2,000 결제 완료\n주식회사 아성다이소', '2026-12-28', 2000, '아성다이소', '생활용품'],
  ['[신한카드(1234)승인] 홍*동\n- 승인금액: 2,000원(일시불)\n- 승인일시: 12/28 20:41\n- 가맹점명: 아성다이소\n- 누적금액: 340,000원', '2026-12-28', 2000, '아성다이소', '생활용품'],
  ['삼성월렛\n5,600원 결제 메가커피', '2026-12-28', 5600, '메가커피', '카페'],
];
for (const [t, d, a, m, sub] of cases) {
  const e = readSms(t, at).out[0];
  assert.deepEqual([e.d, e.a, e.m, cat(e.c)?.subs.find(s => s.id === e.s)?.name], [d, a, m, sub], t);
}
assert.equal(readSms('[Web발신]\n인증번호 [123456]', at).out.length, 0);
assert.match(readSms('[Web발신]\n신한카드(1234)취소 12,000원 12/28 스타벅스', at).out[0].no, /취소/);
assert.equal(readSms('신한카드(1234)승인 9,000원 12/31 23:50 택시', new Date(2027, 0, 1, 0, 5).getTime()).out[0].d, '2026-12-31');
// 카드 알아보기
assert.deepEqual(cardOf('[신한카드(3434)승인] 홍*동'), { iss: '신한', no: '3434' });
assert.deepEqual(cardOf('KB국민카드1234승인'), { iss: 'KB국민', no: '1234' });
assert.deepEqual(cardOf('삼성1234승인 홍*동'), { iss: '삼성', no: '1234' });
assert.equal(cardOf('현대카드 M 승인').iss, '현대');
assert.equal(cardOf('₩2,000 결제 완료\n삼성전자 서비스').iss, '');
for (const [n, t] of [['CU 역삼점', 'conv'], ['GS25역삼', 'conv'], ['쿠팡이츠', 'deliv'], ['할머니국밥', 'food'], ['CUBE', '']]) assert.equal(shopOf(n), t, n);

// 규칙: 큰 카테고리는 규칙이, 세부는 구매처와 기록이 고른다
const T = (id, o) => ({ id, on: true, ...o });
const work = T('a', { t: 'time', day: 'wd', from: '07:00', to: '18:00', c: 'p', s: '' }), rest = T('z', { t: 'rest', c: 'l', s: '' });
const is = (m, d, tm, want, card = {}) => { const x = classify({ k: 'out', iss: '', no: '', m, d, tm, ...card }); assert.equal(x.c + '/' + x.s, want, [m, d, tm].join(' ')); };
const MON = '2026-12-28', SAT = '2026-12-26';
set({ AR: [rest, work], learn: {} });
is('아성다이소', MON, '13:00', 'p/p2'); is('아성다이소', MON, '20:41', 'l/l2'); is('아성다이소', SAT, '13:00', 'l/l2');
is('아성다이소', MON, '07:00', 'p/p2'); is('아성다이소', MON, '18:00', 'l/l2'); is('모르는집', MON, '13:00', 'p/');
set({ AR: [T('n', { t: 'time', day: 'all', from: '22:00', to: '06:00', c: 'p', s: 'p5' }), rest] });
is('x', MON, '02:00', 'p/p5'); is('x', MON, '12:00', 'l/');
const c34 = { iss: '신한', no: '3434' };
set({ AR: [T('s', { t: 'shop', kind: 'conv', c: 'p', s: 'p0' }), T('c', { t: 'card', ...c34, c: 'h', s: '' }), work, rest] });
is('GS25역삼', SAT, '13:00', 'p/p0', c34); is('무신사', MON, '13:00', 'h/', c34); is('무신사', MON, '13:00', 'p/p2', { iss: '신한', no: '9999' });
set({ AR: [{ ...work, on: false }], learn: { 모르는집: { c: 'l', s: 'l1', n: 3, h: { 'wdd|p|p1': 1, 'wed|l|l1': 2 } } } });
is('모르는집', MON, '13:00', 'p/p1'); is('모르는집', SAT, '13:00', 'l/l1');
set({ AR: [T('g', { t: 'rest', c: '없음', s: '' })], learn: {} }); is('스타벅스', MON, '9:00', 'p/p1');

// 조건 함께 쓰기와 금액
const am = a => ({ ...c34, a });
set({ AR: [T('m', { day: { k: 'we', dows: [] }, card: c34, amt: { min: 50000, max: 0 }, c: 'h', s: '' }), rest] });
is('x', SAT, '13:00', 'h/', am(50000)); is('x', SAT, '13:00', 'l/', am(49999)); is('x', MON, '13:00', 'l/', am(90000)); is('x', SAT, '13:00', 'l/', { a: 90000 });
set({ AR: [rest, T('m', { amt: { min: 10000, max: 20000 }, time: { from: '07:00', to: '18:00' }, c: 'p', s: 'p5' })] });
is('x', SAT, '13:00', 'p/p5', { a: 20000 }); is('x', SAT, '13:00', 'l/', { a: 20001 }); is('x', SAT, '19:00', 'l/', { a: 15000 });

// 지출 방식
set({ pay: { on: true, cards: { '삼성|1111': 'y' }, list: [{ id: 'x', name: '신한카드' }, { id: 'x2', name: '신한카드 3434' }, { id: 'y', name: '현금' }] } });
assert.deepEqual([wayFor('신한', '3434'), wayFor('신한', '1'), wayFor('삼성', '1111'), wayFor('현대', '')], ['x2', 'x', 'y', '']);
console.log('문자 해석, 자동 분류 시험 통과');
