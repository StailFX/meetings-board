# Реплика · Доска поручений и общие UI-компоненты

Владелец зоны — участник 3. Репозиторий соответствует приложению BroJS `meetings-board`.

## Устройство проекта

- [Архитектура и разбор сценариев для защиты](docs/architecture.md)
- [Что проверяют тесты и какие ошибки они обнаруживают](docs/testing.md)

## Локальный запуск

Из корня этого репозитория на Node 22.12+ выполните `npm ci` и `npm run dev`. Превью открывается на http://localhost:5175. Исходники экрана в `src/`, точка входа BroJS — `src/entry.tsx`. Для проверки запустите `npm run typecheck`, `npm test` и `npm run build:prod`. Результат — System.register в `dist/index.js`.

В превью выберите демороль «Анна» и примите поручение «Отправить смету». После обновления оно остаётся в колонке «К работе». Ссылка «К цитате» открывает исходный сегмент `t1-s`. Данные превью хранятся в IndexedDB браузера.

Оболочка передаёт `route`, `actor` (исполнителя из текущего сеанса), `navigate` и `services` с операциями над поручениями в `mount(element, context)`. Ссылка на цитату передаёт в `navigate` путь `/sources/:meetingId/segments/:segmentId`. В production за данные и полномочия отвечает переданный оболочкой сервис.

Рабочая база — ветка `develop`. Для задачи создайте свою ветку и откройте pull request в develop. Общие контракты согласуйте с владельцем оболочки; секреты сервиса агента остаются на сервере.

[ТЗ и дизайн команды](https://telegra.ph/Porucheniya-iz-vstrech--arhitektura-proekta-12-10) · [Оболочка](https://github.com/StailFX/meetings-intake) · [Протокол](https://github.com/StailFX/meetings-protocol) · [Доска](https://github.com/StailFX/meetings-board) · [Сводка](https://github.com/StailFX/meetings-followup)
