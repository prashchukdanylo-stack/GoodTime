# Документація схеми бази даних

## ERD
![image](../diagram.png)

## Опис таблиць

### Таблиця `player`
Призначення: Зберігає інформацію про облікові записи гравців.

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| id | UUID | PRIMARY KEY, NOT NULL | Ідентифікатор гравця |
| username | VARCHAR(100) | NOT NULL | Нікнейм гравця |
| email | VARCHAR(100) | UNIQUE, NOT NULL | Поштова адреса гравця |
| password | VARCHAR(67) | NOT NULL | Хеш пароля від облікового запису гравця |
| deleted_at | timestamptz | NULL | Дата й час видалення облікового запису |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Дата й час створення запису |
| updated_at | timestamptz | NOT NULL | Дата й час останнього оновлення запису |
| male_character_id | UUID | FOREIGN KEY(character.id ON DELETE SET NULL), NULL | Обраний чоловічий персонаж |
| female_character_id | UUID | FOREIGN KEY(character.id ON DELETE SET NULL), NULL | Обраний жіночий персонаж |

Індекси:
- `player_deleted_at_idx_4179a3b2` на `deleted_at` (для швидкого пошуку та фільтрації видалених/активних акаунтів)

Зв'язки:
- Один-до-багатьох з `game_session` (`player_id` -> `player.id`, `ON DELETE CASCADE`)
- Один-до-багатьох з `player_level_progress` (`player_id` -> `player.id`, `ON DELETE CASCADE`)
- Один-до-багатьох з `player_item` (`player_id` -> `player.id`, `ON DELETE CASCADE`)
- Багато-до-одного з `character` по `male_character_id` (`male_character_id` -> `character.id`, `ON DELETE SET NULL`)
- Багато-до-одного з `character` по `female_character_id` (`female_character_id` -> `character.id`, `ON DELETE SET NULL`)

---

### Таблиця `character`
Призначення: Зберігає довідник доступних ігрових персонажів.

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| id | UUID | PRIMARY KEY, NOT NULL | Ідентифікатор персонажа |
| name | VARCHAR(100) | UNIQUE, NOT NULL | Ім'я персонажа |
| gender | Gender (TEXT) | NOT NULL | Стать персонажа (`male`, `female`, `other`) |
| description | VARCHAR(255) | NOT NULL | Опис персонажа |

Індекси:
- Унікальний індекс на `name` (забезпечується обмеженням `UNIQUE`)

Зв'язки:
- Один-до-багатьох з `player` через `male_character_id` (`ON DELETE SET NULL`)
- Один-до-багатьох з `player` через `female_character_id` (`ON DELETE SET NULL`)

---

### Таблиця `level`
Призначення: Зберігає інформацію про ігрові рівні та локації.

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| id | INT (SERIAL) | PRIMARY KEY, NOT NULL | Ідентифікатор рівня |
| code | VARCHAR(100) | UNIQUE, NOT NULL | Унікальний програмний код рівня |
| title | VARCHAR(255) | NOT NULL | Назва рівня |
| district | VARCHAR(255) | NOT NULL | Район або локація у Відні |
| total_rounds | INT | NOT NULL, CHECK (total_rounds >= 1) | Загальна кількість раундів на рівні |
| is_active | BOOLEAN | NOT NULL, DEFAULT true | Прапорець доступності рівня у грі |

Індекси:
- Унікальний індекс на `code` (забезпечується обмеженням `UNIQUE`)

Зв'язки:
- Один-до-багатьох з `game_session` (`level_id` -> `level.id`, `ON DELETE RESTRICT`)
- Один-до-багатьох з `player_level_progress` (`level_id` -> `level.id`, `ON DELETE RESTRICT`)
- Один-до-багатьох з `item` (`level_id` -> `level.id`, `ON DELETE SET NULL`)

---

### Таблиця `game_session`
Призначення: Зберігає дані про ігрові сесії гравців на рівнях.

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| id | UUID | PRIMARY KEY, NOT NULL | Ідентифікатор ігрової сесії |
| player_id | UUID | FOREIGN KEY(player.id ON DELETE CASCADE), NOT NULL | Ідентифікатор гравця |
| level_id | INT | FOREIGN KEY(level.id ON DELETE RESTRICT), NOT NULL | Ідентифікатор рівня |
| status | SessionStatus (TEXT) | NOT NULL, DEFAULT 'in_progress' | Статус сесії (`in_progress`, `completed`, `abandoned`) |
| rounds_completed | INT | NOT NULL, DEFAULT 0, CHECK (rounds_completed >= 0) | Кількість пройдених раундів у сесії |
| won | BOOLEAN | NOT NULL, DEFAULT false | Результат сесії (чи виграв гравець) |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Дата й час початку сесії |
| updated_at | timestamptz | NOT NULL | Дата й час останнього оновлення сесії |

Індекси:
- `game_session_player_id_level_id_idx_02d62edd` на `(player_id, level_id)` (для пошуку сесій гравця на конкретному рівні)
- `game_session_level_id_created_at_idx_a88f0339` на `(level_id, created_at)` (для вибірки та сортування сесій за рівнем і часом створення)
- `game_session_level_id_idx_9ce36ea1` на `level_id` (для прискорення операцій/запитів за рівнем)

Зв'язки:
- Багато-до-одного з `player` (`player_id` -> `player.id`, `ON DELETE CASCADE`)
- Багато-до-одного з `level` (`level_id` -> `level.id`, `ON DELETE RESTRICT`)

---

### Таблиця `player_level_progress`
Призначення: Зберігає прогрес кожного гравця по окремих рівнях.

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| id | UUID | PRIMARY KEY, NOT NULL | Ідентифікатор запису прогресу |
| player_id | UUID | FOREIGN KEY(player.id ON DELETE CASCADE), UNIQUE(player_id, level_id), NOT NULL | Ідентифікатор гравця |
| level_id | INT | FOREIGN KEY(level.id ON DELETE RESTRICT), UNIQUE(player_id, level_id), NOT NULL | Ідентифікатор рівня |
| max_round_reached | INT | NOT NULL, DEFAULT 0, CHECK (max_round_reached >= 0) | Максимальний досягнутий раунд на рівні |
| is_completed | BOOLEAN | NOT NULL, DEFAULT false | Чи повністю пройдений рівень |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Дата й час створення запису прогресу |
| updated_at | timestamptz | NOT NULL | Дата й час останнього оновлення прогресу |

Індекси:
- Унікальний індекс/обмеження на `(player_id, level_id)` (гарантує один запис прогресу на пару гравець–рівень)
- `player_level_progress_level_id_idx_9ce36ea1` на `level_id` (для запитів за рівнем)

Зв'язки:
- Багато-до-одного з `player` (`player_id` -> `player.id`, `ON DELETE CASCADE`)
- Багато-до-одного з `level` (`level_id` -> `level.id`, `ON DELETE RESTRICT`)

---

### Таблиця `item`
Призначення: Зберігає каталог ігрових предметів.

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| id | UUID | PRIMARY KEY, NOT NULL | Ідентифікатор предмета |
| level_id | INT | FOREIGN KEY(level.id ON DELETE SET NULL), NULL | Рівень, до якого прив'язаний предмет |
| name | VARCHAR(100) | UNIQUE, NOT NULL | Назва предмета |
| description | VARCHAR(255) | NOT NULL | Опис предмета |

Індекси:
- Унікальний індекс на `name` (забезпечується обмеженням `UNIQUE`)
- `item_level_id_idx_9ce36ea1` на `level_id` (для пошуку предметів за рівнем)

Зв'язки:
- Багато-до-одного з `level` (`level_id` -> `level.id`, `ON DELETE SET NULL`)
- Один-до-багатьох з `player_item` (`item_id` -> `item.id`, `ON DELETE RESTRICT`)

---

### Таблиця `player_item`
Призначення: Зберігає предмети в інвентарі гравців та їхню кількість.

Стовпці:
| Стовпець | Тип | Обмеження | Опис |
|----------|-----|-----------|------|
| id | UUID | PRIMARY KEY, NOT NULL | Ідентифікатор запису в інвентарі |
| player_id | UUID | FOREIGN KEY(player.id ON DELETE CASCADE), UNIQUE(player_id, item_id), NOT NULL | Ідентифікатор гравця |
| item_id | UUID | FOREIGN KEY(item.id ON DELETE RESTRICT), UNIQUE(player_id, item_id), NOT NULL | Ідентифікатор предмета |
| quantity | INT | NOT NULL, DEFAULT 1, CHECK (quantity > 0) | Кількість одиниць предмета у гравця |
| acquired_at | timestamptz | NOT NULL, DEFAULT now() | Дата й час отримання предмета |

Індекси:
- Унікальний індекс/обмеження на `(player_id, item_id)` (гарантує відсутність дублів одного предмета в інвентарі одного гравця)
- `player_item_player_id_idx_9eca16c7` на `player_id` (для швидкого отримання інвентарю гравця)
- `player_item_item_id_idx_4b8ce5fb` на `item_id` (для запитів за предметом)

Зв'язки:
- Багато-до-одного з `player` (`player_id` -> `player.id`, `ON DELETE CASCADE`)
- Багато-до-одного з `item` (`item_id` -> `item.id`, `ON DELETE RESTRICT`)

## Рішення щодо дизайну

* **Чому обрали таку структуру:** я розділив довідники, акаунти і дані самого ігрового процесу. Окремо зберігаю історію кожної сесії, поточний прогрес та предмети гравця, щоб не перевантажувати запити й легко контролювати видалення даних та обмеження.
* **Нормалізація:** схема приведена до `3NF` - кожне поле атомарне, немає дублювання даних, немає транзитивних залежностей.
* **Компроміси:** 
    * У таблицях зв'язків зробили звичайний `id` (`UUID`), а унікальність пари задали через `UNIQUE` - так простіше працювати через ORM.
    * Зберігаємо прогрес окремо від сесій, щоб швидше відкривати рівні, хоча при зміні прогресу треба оновлювати обидві таблиці.
    * Для `Gender` та `SessionStatus` взяли текст та обмеження через CHECK замість окремих enum типів у постгресі, тому що так простіше додавати значення в майбутньому.
    * Задані обмеження довжини з varchar та deleted_at для м'якого видалення гравців.
* **Стратегія індексування:**
окрім первинних та унікальних ключів, я додав індекси на зовнішні ключі часті фільтри/сортування (`game_session` по гравцю, рівню й даті, `player` по `deleted_at`) щоб вибірки та джоїни працювали швидко.

