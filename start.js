// 맥(파일 저장)에서는 화면 사본을 두지 않는다. 휴대폰 배포판만 오프라인용으로 등록한다.
App.start().then(() => {
  if (DB.mode === 'idb' && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
});
// 저장 공간이 부족할 때 브라우저가 기록을 지우지 않도록 요청
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
