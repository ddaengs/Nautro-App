import { test, expect } from '@playwright/test'

const APP_URL = 'https://ddaengs.github.io/Nautro-App/'

function hasTestCredentials() {
  return Boolean(process.env.SMOKE_TEST_EMAIL && process.env.SMOKE_TEST_PASSWORD)
}

async function openApp(page) {
  // Действие: открыть опубликованное приложение.
  await page.goto(APP_URL, { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: 'Наутро', exact: true })).toBeVisible()
}

async function loginWithTestAccount(page) {
  // Значения берутся только из env и не печатаются/не сохраняются в коде.
  const username = process.env.SMOKE_TEST_EMAIL
  const password = process.env.SMOKE_TEST_PASSWORD

  // Если показан экран регистрации, переключаемся на вход.
  const toLogin = page.getByRole('link', { name: 'Войти' })
  if (await toLogin.isVisible().catch(() => false)) {
    await toLogin.click()
  }

  await page.getByLabel('Имя пользователя').fill(username)
  await page.getByLabel('Пароль').fill(password)
  await page.getByRole('button', { name: 'Войти' }).click()

  // Ожидаемый результат: открыт основной экран приложения.
  await expect(page.getByText('прогноз на утро', { exact: false })).toBeVisible({ timeout: 15_000 })
}

test.describe('Nautro smoke (prod)', () => {
  test('SMOKE-1: страница открывается и виден заголовок "Наутро"', async ({ page }) => {
    await openApp(page)

    // Ожидаемый результат: заголовок и подзаголовок видимы (страница не пустая).
    await expect(page.getByText('вечер → рассвет')).toBeVisible()
  })

  test('SMOKE-2: вход с тестовым аккаунтом открывает основной экран', async ({ page }) => {
    test.skip(!hasTestCredentials(), 'Нужны SMOKE_TEST_EMAIL и SMOKE_TEST_PASSWORD.')

    await openApp(page)
    await loginWithTestAccount(page)

    // Ожидаемый результат: видны элементы основного экрана вечера.
    await expect(page.getByRole('button', { name: 'Добавить' })).toBeVisible()
    await expect(page.getByText('Добавить напиток')).toBeVisible()
  })

  test('SMOKE-3: добавить напиток, завершить вечер и увидеть запись в истории', async ({ page }) => {
    test.skip(!hasTestCredentials(), 'Нужны SMOKE_TEST_EMAIL и SMOKE_TEST_PASSWORD.')

    await openApp(page)
    await loginWithTestAccount(page)

    // Если прошлый вечер уже завершён, начинаем новый.
    const newEveningBtn = page.getByRole('button', { name: 'Начать новый вечер' })
    if (await newEveningBtn.isVisible().catch(() => false)) {
      await newEveningBtn.click()
      await expect(page.getByText('Добавить напиток')).toBeVisible()
    }

    // Действие: добавить напиток (дефолтные значения формы).
    await page.getByRole('button', { name: 'Добавить', exact: true }).click()

    // Ожидаемый результат: напиток появился в списке "За вечер".
    await expect(page.getByText('За вечер')).toBeVisible()
    await expect(page.getByRole('button', { name: /Удалить:/ }).first()).toBeVisible()

    // Действие: завершить вечер (с подтверждением).
    await page.getByRole('button', { name: 'Завершить вечер' }).click()
    await page.getByRole('button', { name: 'Да, завершить' }).click()
    await expect(page.getByText('Всё, что было — уже в истории.')).toBeVisible()

    // Действие: открыть историю.
    await page.getByRole('button', { name: 'История вечеров' }).click()

    // Ожидаемый результат: в истории есть хотя бы одна запись.
    await expect(page.getByText(/Всего:\s*[1-9]/)).toBeVisible({ timeout: 10_000 })
  })
})
