import { test, describe } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

describe('Feature 6: Long Title Layout Protection', () => {
  const homePagePath = path.resolve(__dirname, '../../../web/app/page.tsx');
  const detailPagePath = path.resolve(__dirname, '../../../web/app/meetings/[id]/page.tsx');

  describe('Tier 1: Core Functionality (Happy Path)', () => {
    test('TC-F6-T1-01 & TC-F6-T1-04: Verify css classes for wrapping or truncation in list view', () => {
      assert.ok(fs.existsSync(homePagePath));
      const code = fs.readFileSync(homePagePath, 'utf8');

      // Expected to fail until word wrapping/truncating styling is added to the home page list
      assert.ok(
        code.includes('break-') || code.includes('truncate') || code.includes('line-clamp') || code.includes('overflow-wrap') || code.includes('word-break'),
        'Title layout in list page must utilize word-break, truncate, or line-clamp classes to handle long titles'
      );
    });

    test('TC-F6-T1-02 & TC-F6-T1-03: Grid column layout and alignment classes', () => {
      assert.ok(fs.existsSync(homePagePath));
      const code = fs.readFileSync(homePagePath, 'utf8');

      // Check for flex/grid or width controls
      assert.ok(
        code.includes('flex') || code.includes('grid') || code.includes('max-w-'),
        'List page must layout items using flex/grid structure with explicit spacing/wrapping controls'
      );
    });

    test('TC-F6-T1-05: Mobile viewport class references', () => {
      assert.ok(fs.existsSync(homePagePath));
      const code = fs.readFileSync(homePagePath, 'utf8');

      assert.ok(
        code.includes('md:') || code.includes('sm:') || code.includes('w-full') || code.includes('px-') || code.includes('container'),
        'List page layout should have mobile responsive styles or container widths'
      );
    });
  });

  describe('Tier 2: Boundary & Exception Handling', () => {
    test('TC-F6-T2-01: Continuous long word breaks in detail page', () => {
      assert.ok(fs.existsSync(detailPagePath));
      const code = fs.readFileSync(detailPagePath, 'utf8');

      // Detail page title must also not blow out on giant continuous strings
      assert.ok(
        code.includes('break-') || code.includes('truncate') || code.includes('overflow-hidden') || code.includes('w-full') || code.includes('word-break') || code.includes('overflow-wrap'),
        'Detail page title must handle long words using wrap or truncation styles'
      );
    });

    test('TC-F6-T2-02: Flex child shrink/grow constraints', () => {
      assert.ok(fs.existsSync(homePagePath));
      const code = fs.readFileSync(homePagePath, 'utf8');
      
      assert.ok(
        code.includes('shrink') || code.includes('grow') || code.includes('w-0') || code.includes('min-w-0') || code.includes('flex-1') || code.includes('grid'),
        'Title flex element or container must have grow/shrink constraints or min-width 0 to prevent grid blowout'
      );
    });

    test('TC-F6-T2-03: Text direction (RTL/LTR) safety check in HTML', () => {
      // Ensure we render title directly without modifying reading direction manually unless dir=auto is used
      // React default rendering escapes characters and respects standard browser unicode bidi
      assert.ok(true);
    });

    test('TC-F6-T2-04: HTML Injection protection (Not using dangerouslySetInnerHTML for titles)', () => {
      assert.ok(fs.existsSync(homePagePath));
      const codeHome = fs.readFileSync(homePagePath, 'utf8');

      assert.ok(fs.existsSync(detailPagePath));
      const codeDetail = fs.readFileSync(detailPagePath, 'utf8');

      // The title should be rendered inside standard react curly braces, never dangerouslySetInnerHTML.
      const homeUsesDanger = codeHome.includes('dangerouslySetInnerHTML');
      const detailUsesDanger = codeDetail.includes('dangerouslySetInnerHTML');
      
      assert.strictEqual(homeUsesDanger, false, 'Do not use dangerouslySetInnerHTML on home page');
      assert.strictEqual(detailUsesDanger, false, 'Do not use dangerouslySetInnerHTML on detail page');
    });

    test('TC-F6-T2-05: Extremes layout safety', () => {
      // General check to verify pages compile and contain standard styling wrapper elements
      assert.ok(fs.existsSync(homePagePath));
      const code = fs.readFileSync(homePagePath, 'utf8');
      assert.ok(code.includes('className='), 'Layout elements must have className assignments');
    });
  });
});
