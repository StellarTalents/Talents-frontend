import { test, expect, type Page } from '@playwright/test';

const course = {
  id: 'course-react-fundamentals',
  title: 'React Fundamentals for Beginners',
  category: 'Web Development',
  level: 'Beginner',
  language: 'English',
  price: 49.99,
  thumbnailUrl: null,
  instructor: { name: 'Sarah Chen', stellarAddress: 'GABC123...', avatarUrl: null },
};

async function seedCart(page: Page) {
  await page.addInitScript((cartCourse) => {
    localStorage.setItem(
      'stellartalents_cart',
      JSON.stringify({
        state: {
          items: [
            {
              courseId: cartCourse.id,
              course: cartCourse,
              addedAt: '2025-01-01T00:00:00.000Z',
            },
          ],
        },
        version: 0,
      }),
    );
    localStorage.setItem(
      'stellartalents-cookie-consent',
      JSON.stringify({
        acceptedAt: Date.now(),
        preferences: { necessary: true, analytics: false, marketing: false },
        version: 'v1',
      }),
    );
  }, course);
}

async function seedAuthenticatedSession(page: Page) {
  await page.context().addCookies([
    {
      name: 'stellartalents_token',
      value: 'enrollment-e2e-token',
      url: 'http://localhost:3001',
    },
  ]);
  await page.addInitScript(() => {
    localStorage.setItem('stellartalents_token', 'enrollment-e2e-token');
    localStorage.setItem('stellartalents_address', 'GTESTSTUDENT');
    localStorage.setItem(
      'stellartalents-cookie-consent',
      JSON.stringify({
        acceptedAt: Date.now(),
        preferences: { necessary: true, analytics: false, marketing: false },
        version: 'v1',
      }),
    );
  });
}

test.describe('Course Enrollment Flow', () => {
  test('signed-out learners are prompted to sign in before enrolling', async ({ page }) => {
    await page.goto('/courses/react-fundamentals');

    await expect(page.getByRole('heading', { name: /react fundamentals/i, level: 1 })).toBeVisible();
    const signInLink = page.getByRole('link', { name: /sign in to enroll/i });
    await expect(signInLink).toHaveAttribute('href', '/auth/login');
  });

  test('promo codes update the checkout total', async ({ page }) => {
    await seedCart(page);
    await page.goto('/checkout');

    await expect(page.getByRole('heading', { name: 'Review your order' })).toBeVisible();
    await expect(page.getByText(course.title)).toBeVisible();
    await page.getByPlaceholder(/enter promo code/i).fill('LEARN10');
    await page.getByRole('button', { name: 'Apply' }).click();

    await expect(page.getByText(/LEARN10.*10% discount applied/i)).toBeVisible();
    await expect(page.getByText('Discount (10%)')).toBeVisible();
    await expect(page.getByText('$46.24')).toBeVisible();
  });

  test('checkout advances from order review to payment', async ({ page }) => {
    await seedCart(page);
    await page.goto('/checkout');

    await expect(page.getByRole('heading', { name: 'Review your order' })).toBeVisible();
    await page.getByRole('button', { name: /continue to payment/i }).click();

    await expect(page.getByRole('heading', { name: 'Payment' })).toBeVisible();
    await expect(page.getByText(course.title)).toBeVisible();
  });

  test('enrolled courses appear on the learner dashboard', async ({ page }) => {
    await seedAuthenticatedSession(page);
    await page.route('**/api/v1/enrollments/my*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            data: [
              {
                id: 'enrollment-e2e',
                studentId: 'student-e2e',
                courseId: course.id,
                status: 'ACTIVE',
                progressPercent: 33,
                enrolledAt: '2025-01-01T00:00:00.000Z',
                course,
              },
            ],
            meta: { total: 1, page: 1, limit: 100, totalPages: 1 },
          },
        }),
      });
    });

    await page.goto('/dashboard/my-courses');
    await expect(page.getByRole('heading', { name: 'My Courses' })).toBeVisible();
    await expect(page.getByText(course.title)).toBeVisible();
  });

  test('course detail shows course information and the sign-in enrollment link', async ({ page }) => {
    await page.goto('/courses/react-fundamentals');

    await expect(page.getByRole('heading', { name: /react fundamentals/i, level: 1 })).toBeVisible();
    await expect(page.getByText('Sarah Chen')).toBeVisible();
    await expect(page.getByText('$49.99')).toBeVisible();
    await expect(page.getByText('Web Development')).toBeVisible();
    await expect(page.getByRole('link', { name: /sign in to enroll/i })).toBeVisible();
  });
});

test.describe('Course Listing', () => {
  test('courses page loads and displays course cards', async ({ page }) => {
    await page.goto('/courses');

    await expect(page.getByRole('heading', { name: /browse courses/i })).toBeVisible();
    await expect(page.getByText(course.title)).toBeVisible();
  });
});

test.describe('Dashboard', () => {
  test('dashboard prompts signed-out visitors to log in', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/);
    await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();
  });
});
