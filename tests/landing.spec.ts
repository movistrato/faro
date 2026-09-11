import { test, expect } from '@playwright/test';

test.describe('Sanity & Authentication Boundaries', () => {

  test('Deve carregar a Landing Page e exibir o título e vibração do Faro', async ({ page }) => {
    await page.goto('/');

    // The header shows "Faro" as the brand name in all locales
    await expect(page.getByText('faro', { exact: false })).toHaveCount(1);

    // Portuguese default hero title: "O jeito grátis, divertido e eficaz de aprender um idioma!"
    await expect(page.getByText('aprender um idioma', { exact: false })).toBeVisible();
  });

  test('Deve navegar para o onboarding ao clicar em Começar', async ({ page }) => {
    // Dismiss the intro overlay so it doesn't intercept pointer events
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'myduolingo-preferences',
        JSON.stringify({
          state: { hasSeenIntroOverlay: true },
          version: 0,
        })
      );
    });

    await page.goto('/');

    // In case the overlay is still animating or visible, dismiss via Skip
    const skipBtn = page.getByRole('button', { name: /Saltar|Skip/i });
    if (await skipBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await skipBtn.click();
    }

    const comecarBtn = page.getByRole('link', { name: /Comece agora|Start now/i });
    await expect(comecarBtn.first()).toBeVisible({ timeout: 8000 });
    await comecarBtn.first().click();

    // Should navigate to onboarding (public route)
    await expect(page).toHaveURL(/\/onboarding/, { timeout: 10000 });
  });

});
