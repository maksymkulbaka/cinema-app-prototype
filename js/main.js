// ===== Навігація між екранами =====
function go(name) {
  var screens = document.querySelectorAll(".screen");
  for (var i = 0; i < screens.length; i++) {
    screens[i].classList.remove("active");
  }
  $(name).classList.add("active");

  if (name === "cabinet") renderCabinet();
  window.scrollTo(0, 0);
}

// ===== Запуск =====
fillDates();
renderFilms();
go("home");
