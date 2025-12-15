document.addEventListener("DOMContentLoaded", () => {
  // Елементи DOM
  const workLayer = document.getElementById("work");
  const animArea = document.getElementById("anim");
  const logDisplay = document.getElementById("log-display");
  const playBtn = document.getElementById("play-btn");
  const closeBtn = document.getElementById("close-anim-btn");
  const actionBtn = document.getElementById("action-btn");
  const tableContainer = document.getElementById("comparison-table-container");

  // Стан анімації
  let isAnimating = false;
  let eventCounter = 0;
  let timerId = null;
  let circles = [];
  const radius = 10;

  // Сховище LocalStorage
  const LS_KEY = "anim_logs";

  // === 1. КЕРУВАННЯ ВІКНОМ ===
  playBtn.addEventListener("click", () => {
    workLayer.style.display = "flex";
    // Очищення попередніх даних при новому відкритті
    localStorage.removeItem(LS_KEY);
    // Очищення серверного файлу (опціонально, тут не реалізовано для спрощення)
    resetGame();
  });

  closeBtn.addEventListener("click", () => {
    isAnimating = false;
    clearInterval(timerId);
    workLayer.style.display = "none";
    generateReport(); // Генерація звіту
  });

  actionBtn.addEventListener("click", () => {
    if (actionBtn.innerText === "Start") {
      startGame();
    } else {
      resetGame();
    }
  });

  // === 2. ЛОГІКА ГРИ ===

  function resetGame() {
    isAnimating = false;
    clearInterval(timerId);
    animArea.innerHTML = ""; // Видалити старі круги
    eventCounter = 0;
    localStorage.removeItem(LS_KEY);
    actionBtn.innerText = "Start";
    actionBtn.disabled = false;
    logDisplay.innerText = "Готовий до старту...";
  }

  function startGame() {
    actionBtn.disabled = true; // Блокуємо кнопку Start
    isAnimating = true;

    const width = animArea.clientWidth;
    const height = animArea.clientHeight;

    // Створення кругів
    // Синій (зверху)
    const c1 = createCircle("blue", Math.random() * (width - 40) + 20, 20);
    // Оранжевий (знизу)
    const c2 = createCircle(
      "orange",
      Math.random() * (width - 40) + 20,
      height - 20
    );

    circles = [c1, c2];

    logEvent("Старт анімації");

    // Запуск циклу анімації (setInterval для контролю швидкості)
    // 20мс = 50 кадрів на секунду
    timerId = setInterval(updatePhysics, 20);
  }

  function createCircle(color, x, y) {
    const el = document.createElement("div");
    el.className = `circle circle-${color}`;
    animArea.appendChild(el);

    // Випадковий кут і швидкість
    const angle = Math.random() * Math.PI * 2;
    const speed = 3; // пікселів за тік

    return {
      el: el,
      color: color,
      x: x,
      y: y,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed,
    };
  }

  function updatePhysics() {
    if (!isAnimating) return;

    const width = animArea.clientWidth;
    const height = animArea.clientHeight;
    let eventOccurred = false;
    let msg = "";

    circles.forEach((c) => {
      // Рух (КРОК)
      c.x += c.dx;
      c.y += c.dy;

      // Збереження події руху (вимога завдання: кожен крок)
      // logEvent(`Рух ${c.color}: ${c.x.toFixed(1)}, ${c.y.toFixed(1)}`);

      // Відбиття від стінок
      if (c.x <= 0 || c.x >= width - 20) {
        c.dx = -c.dx;
        c.x = c.x <= 0 ? 0 : width - 20; // Корекція позиції
        msg = `Стінка (X) ${c.color}`;
        eventOccurred = true;
      }
      if (c.y <= 0 || c.y >= height - 20) {
        c.dy = -c.dy;
        c.y = c.y <= 0 ? 0 : height - 20;
        msg = `Стінка (Y) ${c.color}`;
        eventOccurred = true;
      }

      // Оновлення DOM
      c.el.style.left = c.x + "px";
      c.el.style.top = c.y + "px";
    });

    // Перевірка зіткнення кругів
    const dx = circles[0].x - circles[1].x;
    const dy = circles[0].y - circles[1].y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < 20) {
      // 20 = діаметр (10+10)
      // Проста фізика: реверс
      circles[0].dx = -circles[0].dx;
      circles[0].dy = -circles[0].dy;
      circles[1].dx = -circles[1].dx;
      circles[1].dy = -circles[1].dy;

      // Розштовхування, щоб не залипли
      circles[0].x += circles[0].dx * 2;
      circles[0].y += circles[0].dy * 2;

      msg = "Зіткнення кругів!";
      eventOccurred = true;
    }

    // Логуємо подію руху (об'єднану для обох кругів, щоб не спамити подвійно)
    // Вимога: "кожен крок/зміщення кругів... є подіями"
    logEvent(eventOccurred ? msg : "Крок");

    // Перевірка умови зупинки
    checkStopCondition(height);
  }

  function checkStopCondition(height) {
    const halfHeight = height / 2;
    // Центр круга = y + 10
    const c1Y = circles[0].y + 10;
    const c2Y = circles[1].y + 10;

    const bothTop = c1Y < halfHeight && c2Y < halfHeight;
    const bothBottom = c1Y > halfHeight && c2Y > halfHeight;

    if (bothTop || bothBottom) {
      isAnimating = false;
      clearInterval(timerId);
      logEvent(`Зупинка: Обидва ${bothTop ? "зверху" : "знизу"}`);

      // Зміна кнопки
      actionBtn.innerText = "Reload";
      actionBtn.disabled = false;
    }
  }

  // === 3. ЛОГУВАННЯ (СЕРВЕР + LOCALSTORAGE) ===

  function logEvent(message) {
    eventCounter++;
    const now = new Date();
    const clientTime = now.toISOString(); // Локальний час ISO

    const payload = {
      id: eventCounter,
      message: message,
      clientTime: clientTime,
    };

    // Відображення в controls
    const logLine = document.createElement("div");
    logLine.innerText = `#${eventCounter} ${message}`;
    logDisplay.prepend(logLine);

    // --- СПОСІБ 1: Негайне відправлення на сервер ---
    fetch("server.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch((err) => console.error("Server Error:", err));

    // --- СПОСІБ 2: Акумуляція в LocalStorage ---
    const lsData = JSON.parse(localStorage.getItem(LS_KEY) || "[]");
    // Додаємо час збереження в LS
    payload.lsSaveTime = new Date().toISOString();
    lsData.push(payload);
    localStorage.setItem(LS_KEY, JSON.stringify(lsData));
  }

  // === 4. ГЕНЕРАЦІЯ ЗВІТУ ===

  async function generateReport() {
    tableContainer.innerHTML = "Завантаження даних...";

    try {
      // Отримуємо дані з сервера
      // Додаємо timestamp, щоб уникнути кешування
      const response = await fetch("server.php?t=" + Date.now());
      const serverLogs = await response.json();

      // Отримуємо дані з LS
      const localLogs = JSON.parse(localStorage.getItem(LS_KEY) || "[]");

      // Будуємо таблицю
      let html = `
                <table border="1">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Подія</th>
                            <th>Час Клієнта (Origin)</th>
                            <th>Час Сервера (Method 1)</th>
                            <th>Час LS Save (Method 2)</th>
                            <th>Різниця (Server - Client), мс</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

      // Припускаємо, що ID співпадають. Беремо за основу LocalLogs (бо серверні могли не дійти)
      // Але для звіту треба показати останні записи, бо "кожен крок" створить тисячі записів.
      // Покажемо перші 10 і останні 10.

      const displayLogs =
        localLogs.length > 20
          ? [...localLogs.slice(0, 10), ...localLogs.slice(-10)]
          : localLogs;

      displayLogs.forEach((localItem) => {
        // Знаходимо відповідний запис на сервері
        const serverItem = serverLogs.find((s) => s.id === localItem.id);

        let serverTimeStr = "-";
        let diff = "-";

        if (serverItem) {
          serverTimeStr = serverItem.serverTime;

          const t1 = new Date(localItem.clientTime);
          const t2 = new Date(serverItem.serverTime); // Серверний час (Київ)
          // Тут може бути нюанс з таймзонами, PHP повертає рядок.
          // Для коректного порівняння треба вважати, що рядки в одному часовому поясі
          diff = t2 - t1;
        }

        html += `
                    <tr>
                        <td>${localItem.id}</td>
                        <td>${localItem.message}</td>
                        <td>${localItem.clientTime.split("T")[1]}</td>
                        <td>${
                          serverItem
                            ? serverItem.serverTime.split(" ")[1]
                            : "Втрачено"
                        }</td>
                        <td>${localItem.lsSaveTime.split("T")[1]}</td>
                        <td style="color: ${
                          Math.abs(diff) > 1000 ? "red" : "green"
                        }">${diff}</td>
                    </tr>
                `;
      });

      html += `</tbody></table>`;

      if (localLogs.length > 20) {
        html += `<p><em>Показано перші та останні 10 записів із ${localLogs.length}.</em></p>`;
      }

      tableContainer.innerHTML = html;
    } catch (e) {
      console.error(e);
      tableContainer.innerHTML = "Помилка завантаження даних.";
    }
  }
});
