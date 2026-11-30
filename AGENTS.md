# AGENTS.md

Инструкции для любых агентов (Claude Code, Codex, Cursor и др.), работающих с этим репозиторием. Краткая версия для Claude Code — в `CLAUDE.md`.

## Проект

`youtube-download` — юзерскрипт для `www.youtube.com`: сохраняет текущий кадр, обложку, видео до 720p и дорожку звука, отдельно работает в Shorts. Стек: Vite 6 + vite-plugin-monkey, ES-модули, mp4box.js, встроенный `node:test`.

Документация:

- `README.md` — английский README для пользователей; `README.ru.md`, `README.de.md`, `README.es.md`, `README.fr.md`, `README.it.md`, `README.pl.md`, `README.pt-BR.md`, `README.tr.md`, `README.uk.md` — переводы. Любое изменение README вносить во весь комплект и обновлять переключатель языков в шапке.
- `docs/ARCHITECTURE.md` — устройство модулей (русский).
- `docs/DEVELOPMENT.md` — сборка, локальная проверка, отладка, чек-лист и выпуск (английский).
- `CONTRIBUTING.md` — правила и процесс pull request (английский).
- `SECURITY.md` — политика безопасности (английский).
- `THIRD_PARTY_LICENSES` — уведомления зависимостей; проверяется `npm run check:licenses`.

## Команды

| Команда | Что делает |
| --- | --- |
| `npm install` | Устанавливает зависимости |
| `npm run dev` | Dev-сервер Vite для юзерскрипта |
| `npm run lint` | ESLint (`recommended` + правила на ошибки рантайма) по `src/`, `test/`, `scripts/` и `vite.config.js`; предупреждений нет — только ошибки |
| `npm test` | Все тесты (`node --test`, файлы в `test/`) |
| `npm run check:i18n` | Паритет ключей en/ru |
| `npm run check:version` | Совпадение версии в constants/package.json/package-lock |
| `npm run check:licenses` | `THIRD_PARTY_LICENSES` совпадает с `package-lock.json` |
| `npm run build` | `npm run lint`, затем сборка в `dist/` + копия артефактов в корень (без линта — `npm run build:assets`) |
| `npm run verify:artifacts` | sha256 корневых артефактов и `dist/` |
| `npm run ci` | lint → test → i18n → version → licenses → build → verify |

Перед завершением работы обязателен `npm run ci`. Он же — гейт GitHub Actions (`.github/workflows/ci.yml`) на каждый push и pull request в `main`.

## Версии — обязательно

Любое изменение, которое пользователь увидит или получит в сборке, требует новой версии. Не оставляйте старую версию «на потом».

Поднимать одновременно:

1. `src/core/constants.js` — `VERSION` (единственный источник для метаданных и UI).
2. `package.json` — `version`.
3. `package-lock.json` — `version` в корне и в `packages[""]`.
4. `CHANGELOG.md` — новая секция по Keep a Changelog с фактической датой.

Затем `npm run check:version` и `npm run build`: `@version` в `youtube-download.meta.js` берётся из `VERSION`. `vite.config.js` импортирует константу — не хардкодьте версию в конфиге.

Semver: patch — исправление, minor — новая возможность или заметное изменение поведения, major — ломающее изменение. Тег релиза — `vX.Y.Z`; по такому тегу workflow `release.yml` собирает артефакты и публикует GitHub release с секцией из `CHANGELOG.md`.

## Правила кода

- Логика — в маленьких модулях; чистые функции в `src/utils/*` и `src/ui/menu-model.js` тестируются в Node без DOM.
- TDD: сначала падающий тест (`node --test test/<file>.test.js`), затем минимальная реализация, затем весь `npm test`. Для DOM-кода тестов нет — перечисляйте ручную проверку в отчёте.
- Все селекторы YouTube — только в `SEL` (`src/core/constants.js`), чтобы правка разметки была в одном файле.
- Ошибки — `makeError(ERR.*)` с кодами `YD-####`. Новый код добавляется в `ERR`, в `errorMessageKey` (`src/ui/menu-model.js`) и в обе локали.
- Сеть — только через `src/core/http.js` (GM_xmlhttpRequest, Range-чанки, прогресс, отмена) и `src/core/media.js` (перехват медиаURL, PO-токен, обход 403).
- Тексты интерфейса — только через `t('key')`; ключи добавлять одновременно в `src/i18n/en.js` и `src/i18n/ru.js`.
- Стили меню живут в Shadow DOM (`src/styles/menu.css.js`); стили кнопок на странице — `src/styles/launcher.css.js`. Классы и id — с префиксом `yd-`.
- YouTube включает Trusted Types: `innerHTML`, `outerHTML` и `insertAdjacentHTML` запрещены. Строить DOM только узлами (`createElement`, `createElementNS`, `append`); для иконок есть `iconElement()`. Это проверяет `test/trusted-types.test.js`.
- Комментарии и код — на английском; `CHANGELOG.md`, `AGENTS.md`, `CLAUDE.md` и `docs/ARCHITECTURE.md` — на русском; `README.md`, `CONTRIBUTING.md`, `docs/DEVELOPMENT.md`, `SECURITY.md` — на английском.
- Не обходить `signatureCipher` и DRM: неподдерживаемые потоки отключаются с пояснением, а не «почти работают».

## Самопроверка перед завершением

Ошибка 1.8.4 (`logWarn is not defined` в ветке фолбэка) прошла сборку и smoke-тесты: необъявленное имя всплывает только при исполнении ветки. Чтобы это не повторилось:

- Перечитать `git diff` целиком перед отчётом и перед `npm run ci`.
- Каждое вызванное имя сверить с импортом или объявлением в том же файле. Это ловит `npm run lint` (`no-undef`), но `node --check`, Vite и smoke-тесты — нет.
- Любая новая ветка (`catch`, фолбэк, отмена, disabled-путь) должна исполниться хотя бы в одном тесте. Если без браузера нельзя — стабилизировать `GM_xmlhttpRequest`, `fetch`, `document` и написать тест; ручная проверка — только для того, что действительно не выполняется в Node.
- `npm run lint` обязателен перед завершением: он статически ловит вызов неимпортированного хелпера и опечатки в глобалах. Ошибка линтера — реальный `ReferenceError` в рантайме, а не шум.
- `npm run build` сам запускает линт и падает **до** Vite при любом нарушении. Собирать в обход можно только через `npm run build:assets` — это разрешено лишь внутри `ci`, где линт уже прошёл.
- Не писать «готово», пока новая ветка не подтверждена тестом или явной ручной проверкой в отчёте.

## Артефакты

`youtube-download.user.js` и `youtube-download.meta.js` в корне — результат `npm run build` (копия из `dist/`). Вручную их не редактировать. После изменения исходников — пересобрать и проверить `npm run verify:artifacts`.

## Зависимости и лицензии

- Не добавлять зависимости без необходимости: в рантайме только `mp4box`.
- Новая зависимость или обновление версии существующей требует обновить `THIRD_PARTY_LICENSES` и прогнать `npm run check:licenses`.
- Не менять `@match`, `@grant`, `@connect` без обсуждения — это расширение прав, и это изменение уровня безопасности.

## Git и документация

- `docs/superpowers/` — локальные материалы, лежит в `.gitignore`; не коммитить.
- Коммиты и пуши — только по явной просьбе пользователя.
- Ветки — от `main`, префикс по смыслу: `feat/…`, `fix/…`, `docs/…`, `chore/…`.
- Перед релизом — ручной чек-лист из `docs/DEVELOPMENT.md`: кнопка, меню, кадр, обложка, 360p, 720p со склейкой, отмена, темы, RU/EN, SPA-переходы, логи.

## Чего не делать

- Не обещать поддержку мобильного веба (`m.youtube.com`): её нет.
- Не хардкодить версию в `vite.config.js` или в README.
- Не коммитить `dist/`, `node_modules/` и `docs/superpowers/`.
