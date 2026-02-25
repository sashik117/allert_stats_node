// node-red-contrib-alert-stats
// Вузол для обчислення статистики повітряних тривог
// Отримує масив тривог і повертає статистику: кількість, мін/макс/середня тривалість
// Документація Node-RED: https://nodered.org/docs/creating-nodes/first-node

module.exports = function (RED) {

    // Конструктор вузла
    // Викликається при кожному створенні екземпляру вузла в редакторі
    // Документація: https://nodered.org/docs/creating-nodes/node-js#node-constructor
    function AlertStatsNode(config) {
        RED.nodes.createNode(this, config);

        // Зчитуємо налаштування з діалогу конфігурації
        this.locationUid  = config.locationUid  || "";
        this.outputFormat = config.outputFormat || "object";
        this.minDuration  = parseInt(config.minDuration) || 0;

        var node = this;

        // Встановлюємо початковий статус вузла
        node.status({ fill: "grey", shape: "ring", text: "очікування даних" });

        // Обробка вхідного повідомлення
        // Документація: https://nodered.org/docs/creating-nodes/node-js#receiving-messages
        node.on("input", function (msg, send, done) {

            // Підтримка старих версій Node-RED (< 1.0)
            // Документація: https://nodered.org/docs/creating-nodes/node-js#sending-messages
            send = send || function () { node.send.apply(node, arguments); };

            try {
                var data = msg.payload;

                // Перевіряємо що вхідні дані є масивом
                if (!Array.isArray(data)) {
                    node.warn("Очікується масив тривог. Отримано: " + typeof data);
                    node.status({ fill: "yellow", shape: "ring", text: "невірний формат" });
                    done();
                    return;
                }

                // Фільтруємо по location_uid якщо задано
                var filtered = data;
                if (node.locationUid && node.locationUid !== "") {
                    filtered = data.filter(function (item) {
                        return String(item.location_uid) === String(node.locationUid);
                    });
                }

                // Залишаємо тільки завершені тривоги (є finished_at)
                var completed = filtered.filter(function (item) {
                    return item.finished_at && item.started_at;
                });

                if (completed.length === 0) {
                    node.warn("Немає завершених тривог після фільтрації");
                    node.status({ fill: "yellow", shape: "dot", text: "0 тривог" });
                    done();
                    return;
                }

                // Обчислення тривалості кожної тривоги в секундах
                var durations = completed.map(function (item) {
                    var start = new Date(item.started_at).getTime();
                    var end   = new Date(item.finished_at).getTime();
                    return Math.ceil((end - start) / 1000);
                });

                // Фільтруємо по мінімальній тривалості
                if (node.minDuration > 0) {
                    durations = durations.filter(function (d) {
                        return d >= node.minDuration;
                    });
                }

                if (durations.length === 0) {
                    node.warn("Всі тривоги коротше мінімальної тривалості " + node.minDuration + "с");
                    node.status({ fill: "yellow", shape: "ring", text: "немає даних" });
                    done();
                    return;
                }

                // Обчислення статистики
                var total   = durations.reduce(function (a, b) { return a + b; }, 0);
                var minDur  = Math.min.apply(null, durations);
                var maxDur  = Math.max.apply(null, durations);
                var avgDur  = Math.ceil(total / durations.length);

                // Будуємо результат
                var stats = {
                    count:           durations.length,
                    totalDuration:   total,
                    minDuration:     minDur,
                    maxDuration:     maxDur,
                    avgDuration:     avgDur,
                    // Зручні значення для дашборду
                    totalDays:       Math.ceil(total / 86400),
                    minMinutes:      Math.ceil(minDur / 60),
                    maxHours:        Math.ceil(maxDur / 3600),
                    avgMinutes:      Math.ceil(avgDur / 60),
                    locationUid:     node.locationUid || "all"
                };

                // Формуємо вихідне повідомлення залежно від формату
                var output;
                if (node.outputFormat === "string") {
                    output = [
                        "Тривог: "         + stats.count,
                        "Мін: "            + stats.minMinutes  + " хв",
                        "Макс: "           + stats.maxHours    + " год",
                        "Середня: "        + stats.avgMinutes  + " хв",
                        "Загалом: "        + stats.totalDays   + " дн"
                    ].join(" | ");
                } else {
                    output = stats;
                }

                // Оновлюємо статус вузла
                node.status({
                    fill:  "green",
                    shape: "dot",
                    text:  stats.count + " тривог | avg " + stats.avgMinutes + " хв"
                });

                msg.payload = output;
                msg.stats   = stats; // завжди додаємо об'єкт статистики
                send(msg);

            } catch (err) {
                node.status({ fill: "red", shape: "ring", text: "помилка" });
                node.error("AlertStats error: " + err.message, msg);
            }

            done();
        });

        // Очищаємо статус при закритті/видаленні вузла
        node.on("close", function () {
            node.status({});
        });
    }

    // Реєструємо тип вузла в Node-RED
    // Документація: https://nodered.org/docs/creating-nodes/node-js#registering-the-node-type
    RED.nodes.registerType("alert-stats", AlertStatsNode);
};
