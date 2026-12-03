// ===== Афіша і пошук =====

// Заповнення списку дат у фільтрі
function fillDates() {
  for (var i = 0; i < dates.length; i++) {
    var option = document.createElement("option");
    option.textContent = dates[i];
    $("fd").appendChild(option);
  }
}

// Сеанси фільму з урахуванням фільтрів (формат, дата)
function getSessions(filmId, format, date) {
  var result = [];
  for (var i = 0; i < sessions.length; i++) {
    var s = sessions[i];
    if (s.filmId !== filmId) continue;
    if (format && s.format !== format) continue;
    if (date && s.date !== date) continue;
    result.push(s);
  }
  return result;
}

// Read: список фільмів
function renderFilms() {
  var query = $("fq").value.toLowerCase();
  var genre = $("fg").value;
  var format = $("ff").value;
  var date = $("fd").value;
  var html = "";

  for (var i = 0; i < films.length; i++) {
    var f = films[i];
    if (query && f.title.toLowerCase().indexOf(query) === -1) continue;
    if (genre && f.genre !== genre) continue;
    if (getSessions(f.id, format, date).length === 0) continue;

    html += '<div class="card">' +
      '<div class="poster" style="background:' + f.color + '">' + '</div>' +
      '<b>' + f.title + '</b>' +
      '<div><span class="tag">' + f.genre + '</span><span class="tag">' + f.age + '</span></div>' +
      '<p>' + f.duration + ' хв</p>' +
      '<button onclick="openFilm(' + f.id + ')">Сеанси</button>' +
      '</div>';
  }

  if (html === "") html = "<p>Нічого не знайдено за вашими фільтрами.</p>";
  $("films").innerHTML = html;
}

// ===== Картка фільму =====
function openFilm(id) {
  var f = findById(films, id);
  order.film = f;
  $("filmCrumb").textContent = f.title;

  $("filmInfo").innerHTML =
    '<div class="poster" style="background:' + f.color + '">' + '</div>' +
    '<h3>' + f.title + '</h3>' +
    '<p>' + f.desc + '</p>' +
    '<p><span class="tag">' + f.genre + '</span><span class="tag">' + f.duration + ' хв</span><span class="tag">' + f.age + '</span></p>' +
    '<button class="sec" onclick="alert(\'Тут відтворюється трейлер (прототип)\')">Трейлер</button>';

  var list = getSessions(id, $("ff").value, $("fd").value);
  var html = "";
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    html += '<div class="sess">' +
      '<div><b>' + s.date + ' · ' + s.time + '</b><br>' +
      '<span class="tag">' + s.format + '</span><span class="tag">' + s.hall + '</span></div>' +
      '<div>' + s.price + ' грн <button onclick="openSeats(' + s.id + ')">Обрати місця</button></div>' +
      '</div>';
  }
  $("sessions").innerHTML = html || "Сеансів немає";
  go("film");
}

// ===== Схема залу =====
function seatLabel(key) {
  var parts = key.split("-");
  return "Р" + parts[0] + " М" + parts[1];
}

function seatsText(keys) {
  var names = [];
  for (var i = 0; i < keys.length; i++) names.push(seatLabel(keys[i]));
  return names.join(", ");
}

function getTotal() {
  return Math.round(order.seats.length * order.session.price * (1 - order.discount));
}

function openSeats(id) {
  var s = findById(sessions, id);
  order.session = s;
  order.seats = [];
  order.discount = 0;
  $("seatsCrumb").textContent = order.film.title + " › " + s.date + " " + s.time + " › " + s.hall + ", " + s.format;

  var html = "";
  for (var r = 1; r <= ROWS; r++) {
    html += '<div class="seat-row"><i>' + r + '</i>';
    for (var c = 1; c <= COLS; c++) {
      var key = r + "-" + c;
      if (taken[id][key]) {
        html += '<button class="seat busy" disabled>' + c + '</button>';
      } else {
        html += '<button class="seat" onclick="toggleSeat(\'' + key + '\', this)">' + c + '</button>';
      }
    }
    html += '</div>';
  }
  $("hall").innerHTML = html;
  updateCart();
  go("seats");
}

// Вибір / скасування вибору місця
function toggleSeat(key, button) {
  var index = order.seats.indexOf(key);
  if (index >= 0) {
    order.seats.splice(index, 1);
    button.classList.remove("chosen");
  } else {
    if (order.seats.length >= 6) {
      alert("Не більше 6 місць в одному замовленні");
      return;
    }
    order.seats.push(key);
    button.classList.add("chosen");
  }
  updateCart();
}

function updateCart() {
  if (order.seats.length === 0) {
    $("cart").textContent = "Місця не обрано";
    $("sum").textContent = 0;
    $("toCheckout").disabled = true;
  } else {
    $("cart").textContent = seatsText(order.seats);
    $("sum").textContent = getTotal();
    $("toCheckout").disabled = false;
  }
}

// ===== Оформлення замовлення =====
var timerId = null;
var secondsLeft = 600;   // 10 хвилин на оформлення

function startCheckout() {
  // оформлення тільки для авторизованого глядача
  if (!user) {
    afterLogin = "checkout";
    $("loginErr").textContent = "Для оформлення замовлення увійдіть або зареєструйтеся";
    go("login");
    return;
  }

  // перевірка: чи не зайняли місце, поки глядач вибирав
  for (var i = 0; i < order.seats.length; i++) {
    if (taken[order.session.id][order.seats[i]]) {
      alert("Місце вже зайняте. Оберіть інше.");
      openSeats(order.session.id);
      return;
    }
  }

  startTimer();
  $("cn").value = user.name;
  $("ce").value = user.email;
  $("promo").value = "";
  $("promoMsg").textContent = "";
  $("checkoutErr").textContent = "";
  showSummary();
  go("checkout");
}

function startTimer() {
  secondsLeft = 600;
  clearInterval(timerId);
  timerId = setInterval(tick, 1000);
  tick();
}

function tick() {
  var m = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  var s = String(secondsLeft % 60).padStart(2, "0");
  $("timer").textContent = m + ":" + s;

  if (secondsLeft <= 0) {
    clearInterval(timerId);
    order.seats = [];
    alert("Час блокування минув. Місця повернуто до продажу.");
    go("home");
    return;
  }
  secondsLeft--;
}

function showSummary() {
  var s = order.session;
  $("summary").innerHTML =
    '<b>' + order.film.title + '</b><br>' +
    s.date + ' ' + s.time + ', ' + s.hall + ', ' + s.format + '<br>' +
    'Місця: ' + seatsText(order.seats) + '<br>' +
    'Знижка: ' + Math.round(order.discount * 100) + '%' +
    '<h3>До сплати: ' + getTotal() + ' грн</h3>';
}

function applyPromo() {
  var code = $("promo").value.trim().toUpperCase();
  if (code === "") return;

  if (promos[code]) {
    order.discount = promos[code];
    $("promoMsg").className = "err ok-text";
    $("promoMsg").textContent = "Промокод застосовано";
  } else {
    order.discount = 0;
    $("promoMsg").className = "err";
    $("promoMsg").textContent = "Промокод недійсний або прострочений";
  }
  showSummary();
}

function isEmail(text) {
  return /^\S+@\S+\.\S+$/.test(text);
}

// Create: створення замовлення зі статусом "Очікує оплати"
function createOrder() {
  var name = $("cn").value.trim();
  var phone = $("cp").value.trim().replace(/[\s()-]/g, "");
  var email = $("ce").value.trim();

  if (name.length < 2) { $("checkoutErr").textContent = "Вкажіть ім'я"; return; }
  if (!/^\+?\d{10,13}$/.test(phone)) { $("checkoutErr").textContent = "Некоректний номер телефону"; return; }
  if (!isEmail(email)) { $("checkoutErr").textContent = "Некоректний e-mail"; return; }
  $("checkoutErr").textContent = "";

  order.id = "TCK-" + nextOrderNumber++;
  order.email = email;
  order.sum = getTotal();

  $("bill").innerHTML =
    '<b>Рахунок ' + order.id + '</b><br>' +
    'Статус: «Очікує оплати»<br>' +
    order.film.title + ', ' + order.session.date + ' ' + order.session.time + '<br>' +
    'Місця: ' + seatsText(order.seats) +
    '<h3>' + order.sum + ' грн</h3>';
  $("payErr").textContent = "";
  go("pay");
}

// Delete: скасування замовлення до оплати
function cancelOrder() {
  clearInterval(timerId);
  order.seats = [];
  alert("Замовлення скасовано. Місця повернуто до продажу.");
  go("home");
}

// ===== Оплата =====
function doPay(success) {
  if (!success) {
    $("payErr").textContent = "Оплата відхилена банком. Замовлення залишається неоплаченим.";
    return;
  }

  clearInterval(timerId);
  var s = order.session;

  // місця стають зайнятими
  for (var i = 0; i < order.seats.length; i++) {
    taken[s.id][order.seats[i]] = true;
  }

  // зберігаємо замовлення зі статусом "Оплачене"
  var record = {
    id: order.id,
    owner: user.email,
    film: order.film.title,
    when: s.date + " " + s.time,
    sessionId: s.id,
    seatKeys: order.seats.slice(),
    seats: seatsText(order.seats),
    sum: order.sum,
    status: "Оплачене"
  };
  orders.unshift(record);

  $("ticketMail").textContent = order.email;
  $("ticketBox").innerHTML =
    '<div class="qr"></div>' +
    '<div><b>' + record.film + '</b><br>' +
    record.when + ' · ' + s.hall + ' · ' + s.format + '<br>' +
    'Місця: ' + record.seats + '<br>' +
    'Код: <b>' + record.id + '</b><br>' +
    'Статус: ' + record.status + '</div>';
  go("ticket");
}
