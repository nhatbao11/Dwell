import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import { chromium } from 'playwright';

const web = process.env.WEB_TEST_URL || 'http://localhost:3001';
const messages = new Set([
  'Bước 6: Kiểm tra mục báo lỗi.',
  'Cần tài khoản Người thuê.',
  'Cần tài khoản Chủ nhà.',
  'Đã xác nhận lịch xem.',
]);
const paths = execFileSync('rg', ['-l', 'notify\\(', 'apps/web/src'], { encoding: 'utf8' })
  .trim()
  .split('\n');
for (const path of paths) {
  const source = ts.createSourceFile(
    path,
    await readFile(path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const collect = (node) => {
    if (ts.isStringLiteral(node)) messages.add(node.text);
    else ts.forEachChild(node, collect);
  };
  const walk = (node) => {
    if (ts.isCallExpression(node) && node.expression.getText(source) === 'notify') {
      const input = node.arguments[0];
      if (input && ts.isObjectLiteralExpression(input)) {
        const message = input.properties.find((p) => p.name?.getText(source) === 'message');
        if (message && ts.isPropertyAssignment(message)) collect(message.initializer);
      }
    }
    ts.forEachChild(node, walk);
  };
  walk(source);
}
const errors = ts.createSourceFile(
  'errors.ts',
  await readFile('apps/web/src/lib/errors.ts', 'utf8'),
  ts.ScriptTarget.Latest,
  true,
);
const collectErrors = (node) => {
  if (ts.isVariableDeclaration(node) && node.name.getText(errors) === 'ERROR_MESSAGES') {
    for (const property of node.initializer.properties) {
      if (ts.isStringLiteral(property.initializer)) messages.add(property.initializer.text);
    }
  }
  ts.forEachChild(node, collectErrors);
};
collectErrors(errors);

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-sandbox'],
});
try {
  for (const width of [320, 375, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 } });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.route('**/api/auth/session', (route) =>
      route.fulfill({ status: 401, json: { success: false } }),
    );
    await page.route('**/api/auth/login', (route) =>
      route.fulfill({
        status: 401,
        json: {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'A deliberately long upstream error that must not appear in a toast.',
          },
        },
      }),
    );
    await page.goto(`${web}/login`, { waitUntil: 'networkidle' });
    await page.locator('#login-identifier').fill('toast@example.test');
    await page.locator('#login-password').fill('test-only-invalid-password');
    await page.locator('#login-form button[type="submit"]').click();
    const toast = page.locator('.toast-notification');
    await toast.getByText('Email hoặc mật khẩu chưa đúng.', { exact: true }).waitFor();
    await toast.hover();
    await page.evaluate(() => document.fonts.ready);
    const results = await toast.evaluate(
      (element, samples) => {
        const text = element.querySelector('p');
        const original = text.textContent;
        const failed = [];
        for (const sample of samples) {
          text.textContent = sample;
          const style = getComputedStyle(text);
          const rect = element.getBoundingClientRect();
          if (
            text.scrollWidth > text.clientWidth + 1 ||
            text.getBoundingClientRect().height > parseFloat(style.lineHeight) + 1 ||
            style.textOverflow === 'ellipsis' ||
            rect.left < 0 ||
            rect.right > innerWidth
          )
            failed.push(sample);
        }
        text.textContent = 'Thông báo rất dài từ bên ngoài '.repeat(12);
        const longVisible =
          text.scrollWidth <= text.clientWidth + 1 &&
          getComputedStyle(text).textOverflow !== 'ellipsis';
        text.textContent = original;
        return { failed, longVisible };
      },
      [...messages],
    );
    assert.deepEqual(results.failed, [], `${width}px: all standard messages fit on one line`);
    assert.equal(results.longVisible, true, 'unexpected long text wraps without clipping');
    await toast.getByRole('button', { name: /^Đóng thông báo:/ }).click();
    assert.equal(await page.locator('.toast-notification').count(), 0);
    assert.deepEqual(pageErrors, []);
    console.log(
      `${width}px: ${messages.size} concise messages fit, long-text fallback and dismiss passed`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
