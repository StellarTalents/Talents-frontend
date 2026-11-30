import { test, expect, type ViewportSize } from '@playwright/test';

test.describe('RevenueChart Visual Regression @visual', () => {
  const viewports: Record<string, ViewportSize> = {
    'extra-small': { width: 320, height: 667 },
    'small': { width: 375, height: 667 },
    'tablet': { width: 768, height: 1024 },
    'desktop': { width: 1024, height: 800 },
  };

  test.beforeEach(async ({ context, page }) => {
    // /dashboard/* is gated by middleware on the session cookie
    await context.addCookies([
      { name: 'stellartalents_token', value: 'visual-test-token', url: 'http://localhost:3001' },
    ]);

    // The dashboard's demo revenue generator uses Math.random(). Keep visual
    // output stable across runs and machines.
    await page.addInitScript(() => {
      Math.random = () => 0.5;
    });

    await page.route('**/api/v1/users/me/instructor-stats', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            totalCourses: 5,
            totalStudents: 342,
            totalRevenue: 120000,
            courses: [],
          },
        }),
      });
    });

  });

  for (const [viewportName, viewportSize] of Object.entries(viewports)) {
    test(`revenue chart renders correctly at ${viewportName} viewport (${viewportSize.width}x${viewportSize.height})`, async ({
      page,
    }) => {
      await page.setViewportSize(viewportSize);

      await page.goto('/dashboard/instructor');
      await expect(page.getByRole('heading', { name: 'Instructor Dashboard', level: 1 })).toBeVisible();
      await expect(page.getByRole('application')).toBeVisible();

      const suffix = `${viewportName}-${viewportSize.width}x${viewportSize.height}`;
      await expect(page).toHaveScreenshot(`revenue-chart-${suffix}.png`, {
        fullPage: false,
        animations: 'disabled',
      });
    });
  }
});
