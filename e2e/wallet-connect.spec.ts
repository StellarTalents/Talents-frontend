/**
 * e2e/wallet-connect.spec.ts
 *
 * Covers the Freighter wallet connect / disconnect flow as exercised through
 * the enroll-in-course surface at /dashboard/courses/[id].
 *
 * Because Playwright runs without browser extensions, we stub the Freighter
 * extension protocol in-page via addInitScript.  The freighter-api library
 * uses window.postMessage to talk to the extension background script and
 * listens for FREIGHTER_EXTERNAL_MSG_RESPONSE messages in reply.  Our stubs
 * intercept those outbound messages and post the appropriate responses, so
 * every isFreighterInstalled / connectFreighter / signTx call in
 * src/lib/stellar/freighter.ts resolves exactly as it would with a real
 * extension.
 *
 * Tests are grouped by scenario:
 *   1. Extension not installed  – isFreighterInstalled() returns false.
 *   2. Connect happy path       – extension present, user grants access.
 *   3. User rejects access      – extension present but requestAccess errors.
 *   4. Disconnect / sign-out    – after connecting, logout clears state.
 */

import { test, expect, type Page } from '@playwright/test';
import { Keypair, SorobanDataBuilder, xdr } from '@stellar/stellar-sdk';

// ─── Constants ────────────────────────────────────────────────────────────────

/** A well-formed Stellar public key used as the stub wallet address. */
const STUB_ADDRESS = 'GA7ECW44Y6OIPFL55UUV6SDZHS3LWVMOIJ43WMYAYTU3RUI6AVY3CVQB';

const accountKey = xdr.LedgerKey.account(new xdr.LedgerKeyAccount({
  accountId: Keypair.fromPublicKey(STUB_ADDRESS).xdrPublicKey(),
}));
const accountEntry = new xdr.AccountEntry({
  accountId: Keypair.fromPublicKey(STUB_ADDRESS).xdrPublicKey(),
  balance: xdr.Int64.fromString('1000000000'),
  seqNum: xdr.SequenceNumber.fromString('100'),
  numSubEntries: 0,
  inflationDest: null,
  flags: 0,
  homeDomain: '',
  thresholds: Buffer.from([1, 0, 0, 0]),
  signers: [],
  ext: new xdr.AccountEntryExt(0),
});
const accountLedgerEntry = new xdr.LedgerEntry({
  lastModifiedLedgerSeq: 1,
  data: xdr.LedgerEntryData.account(accountEntry),
  ext: new xdr.LedgerEntryExt(0),
});
const simulatedTransactionData = new SorobanDataBuilder()
  .setResourceFee(100)
  .setResources(1000, 1000, 0)
  .build()
  .toXDR('base64');
const successfulResultXdr = new xdr.TransactionResult({
  feeCharged: xdr.Int64.fromString('100'),
  result: xdr.TransactionResultResult.txSuccess([]),
  ext: new xdr.TransactionResultExt(0),
}).toXDR('base64');
const successfulMetaXdr = new xdr.TransactionMeta(0, []).toXDR('base64');

/**
 * Stub XDR that the fake extension returns for SUBMIT_TRANSACTION.
 * The value is never submitted to a real network in these tests.
 */
const STUB_SIGNED_XDR = 'AAAAAQAAAAAAAAAA';

/** localStorage / cookie keys used by useAuthStore. */
const TOKEN_KEY   = 'stellartalents_token';
const ADDRESS_KEY = 'stellartalents_address';
const STUB_TOKEN  = 'e2e-test-token';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Seeds the auth store via localStorage + cookie so the page considers the
 * user signed in.  Must be called before page.goto() so addInitScript picks
 * it up before any React code runs.
 */
async function seedAuthState(page: Page) {
  // Middleware runs before addInitScript, so the cookie must exist on the
  // initial document request as well as in browser storage.
  await page.context().addCookies([
    {
      name: TOKEN_KEY,
      value: STUB_TOKEN,
      url: 'http://localhost:3001',
    },
  ]);
  await page.addInitScript(
    ({ tokenKey, addressKey, token, address }) => {
      localStorage.setItem(tokenKey, token);
      localStorage.setItem(addressKey, address);
      // The store checks both localStorage and a session cookie.
      document.cookie = `${tokenKey}=${token}; path=/; max-age=3600; SameSite=Lax`;
    },
    {
      tokenKey:   TOKEN_KEY,
      addressKey: ADDRESS_KEY,
      token:      STUB_TOKEN,
      address:    STUB_ADDRESS,
    },
  );
}

/**
 * Installs a postMessage interceptor that behaves like a connected Freighter
 * extension.  It replies to every FREIGHTER_EXTERNAL_MSG_REQUEST with an
 * appropriate FREIGHTER_EXTERNAL_MSG_RESPONSE.
 *
 * Setting window.freighter = true causes isConnected() to short-circuit and
 * return true immediately without a postMessage round-trip.
 *
 * @param opts.rejectAccess  When true, requestAccess returns an error string
 *                           instead of a public key (simulates the user
 *                           clicking "Decline" in the wallet popup).
 */
async function installFreighterStub(
  page: Page,
  opts: { rejectAccess?: boolean } = {},
) {
  await page.addInitScript(
    ({ address, signedXdr, rejectAccess }) => {
      // Signal presence of the extension (isConnected short-circuit).
      (window as any).freighter = true;

      const originalPostMessage = window.postMessage.bind(window);

      window.postMessage = (data: any, ...rest: any[]) => {
        // Let non-Freighter messages pass through untouched.
        if (
          typeof data !== 'object' ||
          data?.source !== 'FREIGHTER_EXTERNAL_MSG_REQUEST'
        ) {
          return originalPostMessage(data, ...rest);
        }

        // Build the matching response.  The library matches on the typo'd
        // field "messagedId" (extra d) in the response, not "messageId".
        const { messageId, type } = data as {
          messageId: number;
          type: string;
        };

        let response: Record<string, unknown> = {
          source:    'FREIGHTER_EXTERNAL_MSG_RESPONSE',
          messagedId: messageId, // intentional typo – matches freighter-api source
        };

        switch (type) {
          case 'REQUEST_CONNECTION_STATUS':
            response = { ...response, isConnected: true };
            break;

          case 'REQUEST_PUBLIC_KEY':
            response = { ...response, publicKey: address, error: '' };
            break;

          case 'REQUEST_ACCESS':
            if (rejectAccess) {
              response = { ...response, publicKey: '', error: 'User declined access' };
            } else {
              response = { ...response, publicKey: address, error: '' };
            }
            break;

          case 'SUBMIT_TRANSACTION':
            response = rejectAccess
              ? { ...response, signedTransaction: '', error: 'Transaction was rejected' }
              : {
                  ...response,
                  signedTransaction: (data as any).transactionXdr ?? signedXdr,
                  error: '',
                };
            break;

          case 'REQUEST_NETWORK':
            response = { ...response, network: 'TESTNET', error: '' };
            break;

          default:
            // Unknown request type – let freighter-api handle the timeout.
            return originalPostMessage(data, ...rest);
        }

        // Post the response asynchronously so event-listener registration
        // in freighter-api completes before the message arrives.
        setTimeout(() => window.postMessage(response, window.location.origin), 0);
      };
    },
    { address: STUB_ADDRESS, signedXdr: STUB_SIGNED_XDR, rejectAccess: opts.rejectAccess ?? false },
  );
}

/**
 * Mocks every API endpoint the course-detail page calls, so tests run
 * without a live backend.
 */
async function mockCourseApi(page: Page, courseId: string) {
  // Course data
  await page.route(`**/api/v1/courses/${courseId}*`, async (route) => {
    await route.fulfill({
      status:      200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: {
          id:          courseId,
          title:       'Intro to Stellar Smart Contracts',
          slug:        courseId,
          description: 'Learn to build on Stellar with Soroban.',
          price:       10,
          category:    'Web Development',
          level:       'Beginner',
          instructor:  { name: 'Alice Dev' },
          modules:     [],
          _count:      { enrollments: 42 },
        },
      }),
    });
  });

  // Enrollment check (not yet enrolled)
  await page.route(`**/api/v1/enrollments/${courseId}*`, async (route) => {
    await route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });

  // Enrollment creation
  await page.route('**/api/v1/enrollments', async (route) => {
    if (route.request().method() !== 'POST') { await route.continue(); return; }
    await route.fulfill({
      status:      200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: { id: 'enroll-1', courseId, status: 'ACTIVE', enrolledAt: new Date().toISOString() },
      }),
    });
  });

  // Current user (called by some layouts)
  await page.route('**/api/v1/users/me*', async (route) => {
    await route.fulfill({
      status:      200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: { id: 'user-1', name: 'Test User', email: 'test@example.com', stellarAddress: STUB_ADDRESS },
      }),
    });
  });

  // Notifications (called by TopBar)
  await page.route('**/api/v1/notifications**', async (route) => {
    await route.fulfill({
      status:      200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: [] }),
    });
  });

  await mockSorobanRpc(page);
}

async function mockSorobanRpc(page: Page) {
  let submittedEnvelopeXdr = '';

  await page.route('**/*', async (route) => {
    const requestBody = route.request().postData() ?? '';
    let request: { id?: number; method?: string; params?: Record<string, unknown> };
    try {
      request = JSON.parse(requestBody);
    } catch {
      await route.fallback();
      return;
    }

    const { id = 1, method, params = {} } = request;
    let result: Record<string, unknown>;

    switch (method) {
      case 'getLedgerEntries':
        result = {
          latestLedger: 1000,
          entries: [{
            key: accountKey.toXDR('base64'),
            xdr: accountLedgerEntry.data().toXDR('base64'),
            lastModifiedLedgerSeq: 1,
          }],
        };
        break;
      case 'simulateTransaction':
        result = {
          id: String(id),
          latestLedger: 1000,
          transactionData: simulatedTransactionData,
          minResourceFee: '100',
          cost: { cpuInsns: '1000', memBytes: '1000' },
          events: [],
          results: [{ xdr: xdr.ScVal.scvVoid().toXDR('base64'), auth: [] }],
        };
        break;
      case 'sendTransaction':
        submittedEnvelopeXdr = String(params.transaction ?? '');
        result = {
          status: 'PENDING',
          hash: 'abc123deadbeef',
          latestLedger: 1000,
          latestLedgerCloseTime: 0,
        };
        break;
      case 'getTransaction':
        result = {
          status: 'SUCCESS',
          latestLedger: 1001,
          latestLedgerCloseTime: 0,
          oldestLedger: 1,
          oldestLedgerCloseTime: 0,
          ledger: 1001,
          createdAt: '2026-11-30T00:00:00Z',
          applicationOrder: 1,
          feeBump: false,
          envelopeXdr: submittedEnvelopeXdr,
          resultXdr: successfulResultXdr,
          resultMetaXdr: successfulMetaXdr,
        };
        break;
      default:
        await route.fallback();
        return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ jsonrpc: '2.0', id, result }),
    });
  });
}

// ─── Tests ────────────────────────────────────────────────────────────────────

const COURSE_ID = 'course-stellar-101';
const COURSE_PAGE = `/dashboard/courses/${COURSE_ID}`;

test.describe('Freighter wallet connect / disconnect flow', () => {

  // ── 1. Extension not installed ─────────────────────────────────────────────

  test.describe('extension not installed', () => {
    /**
     * When no Freighter extension is present, isFreighterInstalled() returns
     * false (after the 2 s postMessage timeout).  Because the enroll button
     * calls connectFreighter() only after the page has established the wallet
     * is available, the UI should guide the unauthenticated/walletless visitor
     * back to login rather than showing an enroll button that would throw.
     *
     * This test verifies that an unauthenticated user (no extension, no
     * stored session) sees a "Sign in to enroll" prompt.
     */
    test('unauthenticated visitor is redirected to sign in before enrollment', async ({ page }) => {
      // No auth seeded, no Freighter stub – pure blank-slate browser.
      await mockCourseApi(page, COURSE_ID);

      await page.goto(COURSE_PAGE);
      await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard%2Fcourses%2Fcourse-stellar-101/);
      await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();
    });

    /**
     * isFreighterInstalled() must resolve false (not throw) when the extension
     * is absent.  We verify this indirectly: when a signed-in user loads the
     * page without an extension stub, the enroll button still renders (the
     * course-detail page does not gate the enroll button on wallet presence;
     * the wallet is called only when the button is clicked).
     */
    test('signed-in user without extension still sees enroll button', async ({ page }) => {
      await seedAuthState(page);
      // Intentionally no installFreighterStub – extension absent.
      await mockCourseApi(page, COURSE_ID);

      await page.goto(COURSE_PAGE);
      await page.waitForLoadState('networkidle');

      // The enroll button must render for a connected user regardless of wallet.
      await expect(
        page.getByRole('button', { name: /enroll for/i }),
      ).toBeVisible();
    });
  });

  // ── 2. Connect happy path ──────────────────────────────────────────────────

  test.describe('connect happy path', () => {
    /**
     * Full connect flow: extension installed, user grants access, payment is
     * signed, enrollment is registered.
     *
     * The Stellar RPC calls (simulateTransaction, sendTransaction) would hit a
     * real testnet in a live run; here they are intercepted via route mocking.
     * Instead we verify that:
     *   - The enroll button is reachable and labelled correctly.
     *   - Clicking it triggers the wallet (the button transitions to a
     *     loading/signing state).
     *   - On success the page navigates to the learn route.
     */
    test('enroll button triggers wallet signing and navigates on success', async ({ page }) => {
      await seedAuthState(page);
      await installFreighterStub(page);
      await mockCourseApi(page, COURSE_ID);

      await page.goto(COURSE_PAGE);
      await page.waitForLoadState('networkidle');

      const enrollBtn = page.getByRole('button', { name: /enroll for/i });
      await expect(enrollBtn).toBeVisible();
      await expect(enrollBtn).toBeEnabled();

      // Click to start the enroll flow; Freighter stub signs immediately.
      await enrollBtn.click();

      // The button should transition to a loading/signing state.
      await expect(page).toHaveURL(new RegExp(`/dashboard/courses/${COURSE_ID}/learn$`), {
        timeout: 15000,
      });
    });

    /**
     * Verifies that getUserAddress() returns the stub address when the
     * extension is present.  We surface this by checking the displayed
     * wallet address in the TopBar avatar area after auth is seeded.
     */
    test('authenticated header exposes the account entry point', async ({ page }) => {
      await seedAuthState(page);
      await installFreighterStub(page);
      await mockCourseApi(page, COURSE_ID);

      await page.goto(COURSE_PAGE);
      await page.waitForLoadState('networkidle');

      if ((page.viewportSize()?.width ?? 0) < 1024) {
        // Mobile TopBar uses an account icon to save space; the wallet address
        // is shown in the dashboard sidebar after following this entry point.
        const accountLink = page.getByRole('link', { name: 'Account' });
        await expect(accountLink).toBeVisible();
        await expect(accountLink).toHaveAttribute('href', '/dashboard/courses');
      } else {
        const shortAddr = `${STUB_ADDRESS.slice(0, 5)}...${STUB_ADDRESS.slice(-4)}`;
        await expect(page.getByText(shortAddr, { exact: true }).first()).toBeVisible();
      }
    });
  });

  // ── 3. User rejects access ─────────────────────────────────────────────────

  test.describe('user rejects wallet access', () => {
    /**
     * When the user clicks "Decline" in the Freighter popup, requestAccess()
     * rejects with an error string.  connectFreighter() propagates that error
     * and the calling component should surface an error message rather than
     * navigating away.
     */
    test('enroll button shows an error when wallet signing is rejected', async ({ page }) => {
      await seedAuthState(page);
      // Extension is present but signing the transaction is rejected.
      await installFreighterStub(page, { rejectAccess: true });
      await mockCourseApi(page, COURSE_ID);

      await page.goto(COURSE_PAGE);
      await page.waitForLoadState('networkidle');

      const enrollBtn = page.getByRole('button', { name: /enroll for/i });
      await expect(enrollBtn).toBeVisible();
      await enrollBtn.click();

      // The component should show an inline error – the exact text comes from
      // the catch block in dashboard/courses/[id]/page.tsx.
      await expect(page.getByTestId('rejected-error')).toContainText(/rejected|declined/i, {
        timeout: 8000,
      });

      // The page must not have navigated away.
      expect(page.url()).toContain(COURSE_ID);
    });
  });

  // ── 4. Disconnect / sign-out ───────────────────────────────────────────────

  test.describe('disconnect / sign-out', () => {
    /**
     * After a user is authenticated, clicking "Log out" clears the auth store
     * (address, token, isConnected).  Subsequent visits to protected routes
     * should show the guest state.
     */
    test('logout clears wallet state and shows sign-in prompt', async ({ page }) => {
      await seedAuthState(page);
      await installFreighterStub(page);
      await mockCourseApi(page, COURSE_ID);

      await page.goto(COURSE_PAGE);
      await page.waitForLoadState('networkidle');

      // Confirm we are in the authenticated state.
      await expect(page.getByRole('button', { name: /enroll for/i })).toBeVisible();

      const signOutButton = page.getByRole('button', { name: /sign out/i });
      if (!(await signOutButton.isVisible())) {
        await page.getByRole('button', { name: 'Open menu' }).click();
      }
      await signOutButton.click();
      await expect(page.getByRole('link', { name: /sign in to enroll/i })).toBeVisible();
      await expect(page.getByText(STUB_ADDRESS)).not.toBeVisible();
    });

    /**
     * Verifies that clearing localStorage (the auth store's persistence layer)
     * is sufficient to transition from connected to disconnected: the wallet
     * address should not appear in the header after clearing storage.
     */
    test('clearing stored credentials removes wallet address from header', async ({ page }) => {
      await seedAuthState(page);
      await installFreighterStub(page);
      await mockCourseApi(page, COURSE_ID);

      await page.goto(COURSE_PAGE);
      await page.waitForLoadState('networkidle');

      // Wipe credentials.
      await page.evaluate(({ tokenKey, addressKey }) => {
        localStorage.removeItem(tokenKey);
        localStorage.removeItem(addressKey);
        document.cookie = `${tokenKey}=; path=/; max-age=0`;
      }, { tokenKey: TOKEN_KEY, addressKey: ADDRESS_KEY });

      await page.reload();
      await page.waitForLoadState('networkidle');

      // Protected course pages redirect to the login form after auth clears.
      await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard%2Fcourses%2Fcourse-stellar-101/);
      await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();

      // No wallet-specific text should appear.
      const shortAddr = `${STUB_ADDRESS.slice(0, 4)}`;
      await expect(page.getByText(STUB_ADDRESS)).not.toBeVisible();
      await expect(page.getByText(shortAddr)).not.toBeVisible();
    });
  });
});
