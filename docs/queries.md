# Документація складних запитів

### Запит 1: Рейтинг гравців по рівнях (getLevelLeaderboard)

* **Бізнес-питання:** Хто показує найкращі результати по кожному активному рівні, скільки спроб і перемог зробив гравець, який його середній прогрес по раундам і яке місце він посідає в рейтингу рівня.

* **SQL-запит:** 
``` text
WITH player_level_stats AS (
  SELECT
    l.id AS "levelId",
    l.title AS "levelTitle",
    l.district AS "district",
    p.id AS "playerId",
    COALESCE(p.username, 'Anonymous') AS "playerName",
    COUNT(gs.id)::int AS "attempts",
    SUM(CASE WHEN gs.won THEN 1 ELSE 0 END)::int AS "wins",
    ROUND(AVG(gs.rounds_completed), 2)::float AS "avgRounds",
    MAX(gs.created_at) AS "lastPlayedAt"
  FROM game_session gs
  JOIN player p ON gs.player_id = p.id
  JOIN level l ON gs.level_id = l.id
  WHERE p.deleted_at IS NULL
    AND l.is_active = true
    AND gs.status <> 'in_progress'
    AND ($1 OR l.id = $2)
  GROUP BY l.id, l.title, l.district, p.id, p.username
),
ranked_stats AS (
  SELECT
    *,
    DENSE_RANK() OVER (
      PARTITION BY "levelId"
      ORDER BY "wins" DESC, "avgRounds" DESC, "attempts" DESC
    )::int AS "rankInLevel"
  FROM player_level_stats
)
SELECT *
FROM ranked_stats
WHERE ($3 OR "rankInLevel" <= $4)
ORDER BY "levelId" ASC, "rankInLevel" ASC, "attempts" DESC, "lastPlayedAt" DESC
LIMIT $5; -- $5 = safeLimit при фільтрі за levelId, або 500 для загального рейтингу всіх рівнів
```
* **Пояснення:** 
1. Два послідовні CTE (player_level_stats та ranked_stats): спочатку рахується агрегована статистика по кожній парі «гравець — рівень», а потім на неї накладається ранжування.
2. JOIN таблиць game_session, player та level: поєднує ігрові спроби з профілем гравця та метаданими рівня (назвою й локацією).
3. Фільтрація у WHERE: враховує лише активних гравців (p.deleted_at IS NULL), активні рівні (l.is_active = true), завершені/залишені сесії (gs.status <> 'in_progress') та опціональний фільтр за конкретним levelId.
4. Агрегації та умовний підрахунок (COUNT, SUM ... CASE WHEN, ROUND(AVG(...), 2), MAX): обчислює загальну кількість спроб, кількість перемог, середню кількість пройдених раундів і дату останньої сесії, підставляючи 'Anonymous', якщо username не задано.
5. Віконна функція DENSE_RANK(): формує рейтинг гравців у межах кожного рівня (PARTITION BY "levelId") за кількістю перемог, середніми раундами та спробами, без «склеювання» рядків і без пропусків у номерах місць при однаковому рейтингу.
6. Обмеження вибірки (`rankInLevel` і `LIMIT`): при запиті без конкретного `levelId` повертається до топ-N (`$4`) гравців по кожному активному рівню (з верхньою межею `500` рядків), а при виборі конкретного рівня обмежується загальна кількість рядків через `safeLimit`.
* **Приклад виводу:**
| levelId | levelTitle | district | playerId | playerName | attempts | wins | avgRounds | lastPlayedAt | rankInLevel |
|---------|------------|----------|----------|------------|----------|------|-----------|--------------|-------------|
| 1 | Prater Challenge | Leopoldstadt | 0194...01 | danya | 6 | 5 | 4.67 | 2026-12-10T18:20:00Z | 1 |
| 1 | Prater Challenge | Leopoldstadt | 0194...02 | Anonymous | 4 | 3 | 3.50 | 2026-12-09T14:05:00Z | 2 |
| 2 | Albertina Puzzle | Innere Stadt | 0194...01 | danya | 3 | 3 | 5.00 | 2026-12-12T21:10:00Z | 1 |