// 금액·날짜 형식은 이 파일에서만 정한다.
const F = {
  won: (n) => `${Number(n).toLocaleString('ko-KR')}원`,
  digits: (n) => Number(n).toLocaleString('ko-KR'),
  today() {
    const d = new Date();
    const p = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  },
};
