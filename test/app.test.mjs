// www/app.js에서 문자 해석 코드를 그대로 꺼내 시험한다
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../www/app.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert(i >= 0 && j > i, a); return html.slice(i, j); };
const src = cut("const COL=['", 'const won=') + cut('const okDate=', 'function amount(')
  + "let cats=DEF,learn={},fc='';const cat=id=>cats.find(c=>c.id===id);" + cut('function guess(', 'const vis=') + cut('const JUNK=', 'let smR=[]') + ';return{readSms,cat}';
const { readSms, cat } = new Function(src)();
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
console.log('문자 해석 시험 통과');
