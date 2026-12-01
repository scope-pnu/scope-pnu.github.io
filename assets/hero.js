// 첫 화면 그림: 경로 그리기 + 컨테이너 쌓기를 무한 반복 재생
// 한 바퀴(약 4 s) + 완성 화면 유지(약 3.4 s) 뒤에 흐려졌다가 처음부터 다시 시작함
(function () {
  var art = document.querySelector(".art");
  if (!art || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var CYCLE_MS = 8000, FADE_MS = 650;
  setInterval(function () {
    art.classList.add("fade");
    setTimeout(function () {
      art.classList.remove("play");
      void art.offsetWidth;                 // 애니메이션을 처음 상태로 되돌림
      art.classList.add("play");
      art.classList.remove("fade");
    }, FADE_MS);
  }, CYCLE_MS);
})();
