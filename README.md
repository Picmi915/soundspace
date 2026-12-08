# Soundspace — музична платформа

Мінімалістичний музичний вебзастосунок у стилі SoundCloud. Інтерфейс адаптований для комп'ютера й телефона.

## Що вже є
- Головна сторінка, бібліотека, пошук, улюблене.
- Створення плейлистів і додавання треків до них.
- Завантаження аудіофайлів з пристрою та відтворення через HTML Audio.
- Компактний плеєр, гучність, перемикання треків.
- Світла й темна теми.
- Підготовлена інтеграція Supabase Auth.
- Демонстраційні записи — це лише приклади інтерфейсу, не справжні аудіозаписи.

## Запуск локально
Потрібен Node.js 20 або новіший.

```bash
npm install
npm run dev
```

Відкрий адресу, яку покаже Vite (зазвичай http://localhost:5173).

## Підключення акаунтів і хмарного зберігання
1. Створи власний проєкт у Supabase.
2. У налаштуваннях проєкту скопіюй Project URL та anon/public key.
3. Створи файл `.env` у корені проєкту за зразком `.env.example`.
4. Заповни `VITE_SUPABASE_URL` та `VITE_SUPABASE_ANON_KEY`.
5. У Supabase увімкни Email Auth.

**Важливо:** у цій стартовій версії Supabase Auth підключений для реєстрації та входу, але синхронізація треків і плейлистів із базою та завантаження в Supabase Storage ще потребують налаштування схеми й політик доступу. Не зберігай секретний service_role key у фронтенді.

## Публікація на GitHub Pages
1. Створи репозиторій GitHub з назвою `music-platform`.
2. Завантаж файли проєкту в репозиторій.
3. У `vite.config.js` заміни `/music-platform/` на `/<назва-твого-репозиторію>/`, якщо назва інша.
4. У GitHub відкрий Settings → Pages → Build and deployment → GitHub Actions.
5. Додай workflow `.github/workflows/deploy.yml` (нижче) і зроби push у гілку `main`.

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Для Supabase env-змінних у GitHub Actions додай secrets `VITE_SUPABASE_URL` та `VITE_SUPABASE_ANON_KEY` і передай їх у крок `npm run build` через `env`. Публічний anon key можна використовувати у браузері лише разом із правильно налаштованими Row Level Security policies.

## Поточні обмеження
- Завантажені файли використовують тимчасові URL браузера: після перезавантаження сторінки їх потрібно додати знову. Для постійного зберігання треба завершити інтеграцію Supabase Storage.
- Плейлисти й уподобання зараз зберігаються локально в браузері.
- Зовнішні посилання не перетворюються на аудіофайли. Для сервісів на кшталт SoundCloud/YouTube слід використовувати їхні офіційні embed/player механізми та дотримуватися правил сервісу.
- Не завантажуй музику, на яку не маєш прав або дозволу.

## Android APK
Потрібні Node.js 20+ та Android Studio з Android SDK.

```bash
npm install
npx cap add android   # виконується лише один раз
npm run build:android
npm run open:android
```

У Android Studio дочекайся Gradle Sync, потім обери **Build → Build Bundle(s) / APK(s) → Build APK(s)**. APK з'явиться у `android/app/build/outputs/apk/debug/`. Для публічного розповсюдження створи підписаний release APK через **Build → Generate Signed Bundle / APK**.

## Windows EXE-інсталятор
Потрібен Windows 10/11 та Node.js 20+.

```powershell
npm install
npm run build:windows
```

Інсталятор буде створено в папці `release/` як `Soundspace-Setup-1.0.0.exe`.

## Важливо про готові файли
Цей архів містить вихідний код та налаштування збірки APK/EXE, а не вже скомпільовані інсталятори. Для APK потрібен Android SDK/Android Studio; для Windows EXE найнадійніше виконати збірку на Windows. Не публікуй секретний Supabase service-role key у застосунку.
