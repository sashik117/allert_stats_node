# nr-contrib-alert-stats

Node-RED вузол для обчислення статистики повітряних тривог із масиву даних API [alerts.in.ua](https://alerts.in.ua).

## Встановлення

```bash
npm install ~/path/to/nr-contrib-alert-stats
```

або з GitHub:

```bash
cd ~/.node-red
npm install https://github.com/YOUR_USERNAME/nr-contrib-alert-stats
```

## Опис вузла

**alert-stats** приймає масив тривог і повертає статистику:

| Поле | Опис |
|------|------|
| `count` | Кількість тривог |
| `totalDuration` | Загальна тривалість (сек) |
| `minDuration` | Мінімальна тривалість (сек) |
| `maxDuration` | Максимальна тривалість (сек) |
| `avgDuration` | Середня тривалість (сек) |
| `totalDays` | Загальна тривалість (дні) |
| `minMinutes` | Мінімальна тривалість (хв) |
| `maxHours` | Максимальна тривалість (год) |
| `avgMinutes` | Середня тривалість (хв) |

## Налаштування

- **Location UID** — фільтр за регіоном (наприклад `11` = Закарпатська область)
- **Мін. тривалість** — мінімальна тривалість тривоги в секундах
- **Формат виводу** — `object` або `string`

## Приклад використання

```
[inject] → [alert-stats] → [debug]
```

Вхідні дані (`msg.payload`):
```json
[
  {
    "location_uid": "11",
    "started_at": "2024-01-14T10:30:33.000Z",
    "finished_at": "2024-01-14T10:57:05.000Z"
  }
]
```

Вихідні дані:
```json
{
  "count": 1,
  "avgMinutes": 27,
  "maxHours": 1,
  "totalDays": 1
}
```

## Ліцензія

MIT
