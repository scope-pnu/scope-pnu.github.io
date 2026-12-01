// 상단 "메뉴" 버튼: 누르면 세로 목록을 열고 닫음 (바깥 클릭 · Esc로 닫힘)
(function () {
  var btn = document.querySelector(".menu__btn");
  var list = document.getElementById("menu-list");
  if (!btn || !list) return;
  function setOpen(open) {
    list.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  }
  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    setOpen(list.hidden);
  });
  document.addEventListener("click", function (e) {
    if (!list.hidden && !list.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setOpen(false);
  });
})();
