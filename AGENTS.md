# AGENTS.md

Инструкции для любых агентов (Claude Code, Codex, Cursor и др.), работающих с этим репозиторием. Краткая версия для Claude Code — в `CLAUDE.md`.

## Проект

`youtube-download` — юзерскрипт для `www.youtube.com`: сохраняет текущий кадр, обложку, видео до 720p и дорожку звука, отдельно работает в Shorts. Стек: Vite 6 + vite-plugin-monkey, ES-модули, mp4box.js, встроенный `node:test`. Пользовательская документация — `README.md`, устройство модулей — `docs/ARCHITECTURE.md`.

## Команды

| Команда | Что делает |
| --- | --- |
| `npm install` | Устанавливает зависимости |
| `npm run dev` | Dev-сервер Vite для юзерскрипта |
| `npm test` | Все тесты (`node --test`) |
| `npm run check:i18n` | Паритет ключей en/ru |
| `npm run check:version` | Совпадение версии в constants/package.json/package-lock |
| `npm run build` | Сборка в `dist/` + копия артефактов в корень |
| `npm run verify:artifacts` | sha256 корневых артефактов и `dist/` |
| `npm run ci` | test → i18n → version → build → verify |

Перед завершением работы обязателен `npm run ci`.

## Версии — обязательно

Любое изменение, которое пользователь увидит или получит в сборке, требует новой версии. Не оставляйте старую версию «на потом».

Поднимать одновременно:

1. `src/core/constants.js` — `VERSION` (единственный источник для метаданных и UI).
2. `package.json` — `version`.
3. `package-lock.json` — `version` в корне и в `packages[""]`.
4. `CHANGELOG.md` — новая секция по Keep a Changelog с фактической датой.

Затем `npm run check:version` и `npm run build`: `@version` в `youtube-download.meta.js` берётся из `VERSION`. `vite.config.js` импортирует константу — не хардкодьте версию в конфиге.

Semver: patch — исправление, minor — новая возможность или заметное изменение поведения, major — ломающее изменение.

## Правила кода

- Логика — в маленьких модулях; чистые функции в `src/utils/*` и `src/ui/menu-model.js` тестируются в Node без DOM.
- TDD: сначала падающий тест (`node --test tests/<file>.test.js`), затем минимальная реализация, затем весь `npm test`. Для DOM-кода тестов нет — перечисляйте ручную проверку в отчёте.
- Все селекторы YouTube — только в `SEL` (`src/core/constants.js`), чтобы правка разметки была в одном файле.
- Ошибки — `makeError(ERR.*)` с кодами `YD-####`. Новый код добавляется в `ERR`, в `errorMessageKey` (`src/ui/menu-model.js`) и в обе локали.
- Сеть — только через `src/core/http.js` (GM_xmlhttpRequest, Range-чанки, прогресс, отмена).
- Тексты интерфейса — только через `t('key')`; ключи добавлять одновременно в `src/i18n/en.js` и `src/i18n/ru.js`.
- Стили меню живут в Shadow DOM (`src/styles/menu.css.js`); стили кнопок на странице — `src/styles/launcher.css.js`. Классы и id — с префиксом `yd-`.
- YouTube включает Trusted Types: `innerHTML`, `outerHTML` и `insertAdjacentHTML` запрещены. Строить DOM только узлами (`createElement`, `createElementNS`, `append`); для иконок есть `iconElement()`. Это проверяет `tests/trusted-types.test.js`.
- Комментарии и код — на английском; README, CHANGELOG, docs — на русском.
- Не обходить `signatureCipher` и DRM: неподдерживаемые потоки отключаются с пояснением, а не «почти работают».

## Артефакты

`youtube-download.user.js` и `youtube-download.meta.js` в корне — результат `npm run build` (копия из `dist/`). Вручную их не редактировать. После изменения исходников — пересобрать и проверить `npm run verify:artifacts`.

## Git и документация

- `docs/superpowers/` — локальные материалы, лежит в `.gitignore`; не коммитить.
- Коммиты и пуши — только по явной просьбе пользователя.
- Перед релизом — ручной чек-лист из `README.md`: видео, Shorts, кадр и копирование, 360p напрямую, 720p со склейкой, отмена, темы, RU/EN, SPA-переходы.

## Чего не делать

- Не добавлять зависимости без необходимости: в рантайме только `mp4box`.
- Не менять `@match`, `@grant`, `@connect` без обсуждения — это расширение прав.
- Не обещать поддержку мобильного веба (`m.youtube.com`): её нет.
