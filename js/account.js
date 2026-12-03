// ===== Вхід / реєстрація =====
var registerMode = false;
var afterLogin = "";   // куди перейти після входу

function toggleRegister() {
  registerMode = !registerMode;
  $("nameBlock").classList.toggle("hidden", !registerMode);
  $("confirmBlock").classList.toggle("hidden", !registerMode);
  $("loginPass2").value = "";
  $("loginTitle").textContent = registerMode ? "Реєстрація" : "Вхід";
  $("loginBtn").textContent = registerMode ? "Зареєструватися" : "Увійти";
  $("loginToggle").textContent = registerMode ? "У мене є акаунт" : "Реєстрація";
  $("loginErr").textContent = "";
}

function doAuth() {
  var email = $("loginEmail").value.trim();
  var pass = $("loginPass").value;
  var pass2 = $("loginPass2").value;
  var name = $("regName").value.trim();

  if (!isEmail(email)) { $("loginErr").textContent = "Некоректний e-mail"; return; }
  if (pass.length < 6) { $("loginErr").textContent = "Пароль має містити щонайменше 6 символів"; return; }

  var found = null;
  for (var i = 0; i < users.length; i++) {
    if (users[i].email === email) found = users[i];
  }

  if (registerMode) {
    // Create: реєстрація нового користувача
    if (name.length < 2) { $("loginErr").textContent = "Вкажіть ім'я"; return; }
    if (pass !== pass2) { $("loginErr").textContent = "Паролі не збігаються"; return; }
    if (found) { $("loginErr").textContent = "Користувач з таким e-mail вже існує"; return; }
    found = { name: name, email: email, password: pass };
    users.push(found);
  } else {
    // вхід: перевірка e-mail і пароля
    if (!found || found.password !== pass) { $("loginErr").textContent = "Невірний e-mail або пароль"; return; }
  }

  user = found;
  $("loginErr").textContent = "";
  $("userName").textContent = user.name;
  $("authLink").textContent = "Вийти";

  // якщо входили під час оформлення - повертаємось до нього
  if (afterLogin === "checkout" && order.seats.length > 0) {
    afterLogin = "";
    startCheckout();
  } else {
    afterLogin = "";
    go("cabinet");
  }
}

function logout() {
  user = null;
  $("userName").textContent = "";
  $("authLink").textContent = "Увійти";
  go("home");
}

function onAuthLinkClick() {
  if (user) logout();
  else go("login");
}

// ===== Особистий кабінет =====

// Read: історія замовлень поточного користувача
function renderCabinet() {
  if (!user) {
    $("cabUser").textContent = "";
    $("cabTable").innerHTML = '<p>Увійдіть, щоб побачити історію покупок.</p><button onclick="go(\'login\')">Увійти</button>';
    return;
  }

  $("cabUser").textContent = user.name + " · " + user.email;

  var html = '<table><tr><th>Код</th><th>Фільм</th><th>Сеанс</th><th>Місця</th><th>Сума</th><th>Статус</th><th></th></tr>';
  for (var i = 0; i < orders.length; i++) {
    var o = orders[i];
    if (o.owner !== user.email) continue;
    html += '<tr><td>' + o.id + '</td><td>' + o.film + '</td><td>' + o.when + '</td><td>' +
      o.seats + '</td><td>' + o.sum + '</td><td>' + o.status + '</td><td>';
    if (o.status === "Оплачене") {
      html += '<button class="sec" onclick="showQr(\'' + o.id + '\')">QR-код</button> ';
      html += '<button class="sec" onclick="refund(\'' + o.id + '\')">Повернути</button>';
    }
    html += '</td></tr>';
  }
  html += '</table>';
  $("cabTable").innerHTML = html;
}

// Вікно з QR-кодом оплаченого квитка
function showQr(id) {
  var o = findById(orders, id);
  $("qrBody").innerHTML =
    '<div class="qr"></div>' +
    '<p><b>' + o.film + '</b><br>' + o.when + '<br>Місця: ' + o.seats + '<br>Код: <b>' + o.id + '</b></p>';
  $("qrModal").classList.remove("hidden");
}

function closeQr() {
  $("qrModal").classList.add("hidden");
}

// Update: повернення квитка (статус -> "Повернене", місця звільняються)
function refund(id) {
  if (!confirm("Повернути квиток і кошти?")) return;

  var o = findById(orders, id);
  o.status = "Повернене";
  if (o.sessionId) {
    for (var i = 0; i < o.seatKeys.length; i++) {
      delete taken[o.sessionId][o.seatKeys[i]];
    }
  }
  renderCabinet();
  alert("Квиток повернено, кошти повернуться на картку, місця звільнено.");
}

// ===== Контролер =====

// Update: перевірка квитка (статус -> "Використане")
function scanTicket() {
  var code = $("scanInput").value.trim().toUpperCase();
  var o = findById(orders, code);
  var html;

  if (!o) {
    html = '<div class="no">Квиток не знайдено. У вході відмовлено.</div>';
  } else if (o.status === "Оплачене") {
    o.status = "Використане";
    html = '<div class="ok">Квиток дійсний: ' + o.film + ', ' + o.when + ', ' + o.seats + '. Прохід дозволено.</div>';
  } else {
    html = '<div class="no">Квиток недійсний (статус: ' + o.status + '). У вході відмовлено.</div>';
  }
  $("scanResult").innerHTML = html;
}
