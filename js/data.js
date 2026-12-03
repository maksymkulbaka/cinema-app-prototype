// ===== Допоміжні функції =====
function $(id) {
  return document.getElementById(id);
}

function findById(list, id) {
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) return list[i];
  }
  return null;
}

// ===== Тестові дані (Mock Data) =====

// Фільми
var films = [
  { id: 1, title: "Зоряний шлях", genre: "Фантастика", duration: 132, age: "12+", color: "#2b5aa8", desc: "Екіпаж дослідників вирушає до краю галактики." },
  { id: 2, title: "Сміх крізь сльози", genre: "Комедія", duration: 104, age: "6+", color: "#c76b1f", desc: "Родинна комедія про незвичайне весілля." },
  { id: 3, title: "Тиша", genre: "Драма", duration: 118, age: "16+", color: "#6a4a8c", desc: "Історія про вибір і відповідальність." },
  { id: 4, title: "Лісові друзі", genre: "Мультфільм", duration: 86, age: "0+", color: "#2e8b57", desc: "Мультфільм про пригоди лісових мешканців." }
];

// Сеанси
var dates = ["04.12", "05.12", "06.12"];
var times = [
  { time: "11:30", format: "2D", hall: "Зал 1", price: 120 },
  { time: "15:00", format: "3D", hall: "Зал 2", price: 160 },
  { time: "19:30", format: "IMAX", hall: "Зал 3", price: 220 }
];
var sessions = [];
var sessionCounter = 1;
for (var f = 0; f < films.length; f++) {
  for (var d = 0; d < dates.length; d++) {
    for (var t = 0; t < times.length; t++) {
      // частину сеансів пропускаємо, щоб розклад був різним
      if ((films[f].id + d + t) % 4 === 0) continue;
      sessions.push({
        id: sessionCounter++,
        filmId: films[f].id,
        date: dates[d],
        time: times[t].time,
        format: times[t].format,
        hall: times[t].hall,
        price: times[t].price
      });
    }
  }
}

// Зал: 6 рядів по 10 місць
var ROWS = 6;
var COLS = 10;

// Зайняті місця: taken[id сеансу]["ряд-місце"] = true
var taken = {};
for (var i = 0; i < sessions.length; i++) {
  var s = sessions[i];
  taken[s.id] = {};
  for (var n = 0; n < 14; n++) {
    var row = 1 + (s.id * 7 + n * 5) % ROWS;
    var col = 1 + (s.id * 3 + n * 7) % COLS;
    taken[s.id][row + "-" + col] = true;
  }
}

// Промокоди
var promos = { CINEMA10: 0.10 };

// Користувачі
var users = [
  { name: "Максим", email: "test@mail.com", password: "123456" }
];

// Замовлення (одне вже є для тесту)
var orders = [
  { id: "TCK-0900", owner: "test@mail.com", film: "Тиша", when: "01.12 19:30",
    sessionId: null, seatKeys: [], seats: "Р3 М4", sum: 160, status: "Використане" }
];
var nextOrderNumber = 1001;

// ===== Поточний стан =====
var user = null;      // авторизований користувач
var order = {         // замовлення, яке оформлюється зараз
  film: null,
  session: null,
  seats: [],
  discount: 0,
  id: "",
  email: "",
  sum: 0
};
