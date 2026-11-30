# Claude Code — YouTube Download

Полные правила проекта — в `AGENTS.md`; при расхождении приоритет у него. Ниже обязательный минимум.

## Перед изменениями

- Прочитать `AGENTS.md`, `docs/ARCHITECTURE.md` и затронутые модули.
- Для логики — TDD: падающий тест (`node --test test/<file>.test.js`) → минимальная реализация → весь `npm test`.
- Для DOM-кода тестов нет: после изменений перечислить ручную проверку в отчёте.

## Версия — не забывать

При любом пользовательском изменении поднять версию одновременно:

1. `src/core/constants.js` — `VERSION`;
2. `package.json` — `version`;
3. `package-lock.json` — `version` в корне и в `packages[""]`;
4. `CHANGELOG.md` — новая секция (английский, Keep a Changelog, с датой).

`vite.config.js` берёт версию из константы. Проверка: `npm run check:version`.

## Завершение работы

Запустить `npm run ci` (тесты, i18n, версия, лицензии, сборка, артефакты) и пересобрать корневые `youtube-download.user.js` / `youtube-download.meta.js`. В отчёте отделить автоматические проверки от ручных (живой YouTube, DOM).

## Документация и git

- README — комплектом: `README.md` (английский) и переводы `README.<lang>.md` (`ru`, `de`, `es`, `fr`, `it`, `pl`, `pt-BR`, `tr`, `uk`); переключатель языков в шапке обновлять вместе с ними.
- `docs/superpowers/` — в `.gitignore`, не коммитить.
- Коммиты и пуши — только по просьбе пользователя.
- Селекторы YouTube — только в `SEL`; строки UI — только через `t()` с ключами в обоих словарях.
- Trusted Types: никакого `innerHTML`/`insertAdjacentHTML` — только DOM-узлы и `iconElement()`. Это проверяет тест.
- Новая зависимость — обновить `THIRD_PARTY_LICENSES` и прогнать `npm run check:licenses`.
