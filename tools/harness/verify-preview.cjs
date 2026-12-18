// Run against the local preview. Nothing writes to the user's kanban.
const {chromium, webkit} = require(process.env.PLAYWRIGHT_MODULE || '../../dev_agents/retire-together/web/node_modules/@playwright/test');
const assert = require('node:assert/strict');
const path = require('node:path');

async function run(browser, width, height) {
  const b = await browser.launch();
  try {
    const p = await b.newPage({viewport:{width, height}, locale:'ko-KR'});
    const errors = [];
    p.setDefaultTimeout(6000);
    p.on('pageerror', e => errors.push(e.message));
    await p.goto('http://127.0.0.1:' + (process.env.HARNESS_PORT || 4206) + '/');
    await p.locator('#actors .actor').last().waitFor();
    assert.equal(await p.locator('.actor').count(), 4);
    const capture = async name => {
      if (!process.env.CAPTURE_DIR) return;
      await p.evaluate(() => document.fonts.ready);
      const file = path.join(process.env.CAPTURE_DIR, name + width + '.png');
      await p.screenshot({path:file, fullPage:true});
    };
    for (const mode of ['retry','block','timeout','pass']) {
      await p.selectOption('#mode', mode);
      if (mode === 'retry') {
        await capture('start');
        await p.locator('summary').first().click();
        await p.click('#next');
        await p.click('#prev');
      }
      const pages = Number((await p.locator('#page').textContent()).split('/')[1]);
      assert(pages > 1);
      for (let n = 0; n < pages; n++) {
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        assert.doesNotMatch(await p.locator('body').innerText(), /undefined|NaN|\bnull\b/);
        if (n === 2 && mode === 'retry') {
          assert.match(await p.locator('.warn').innerText(), /1차 실패 · 재접속/);
          await capture('error');
        }
        if (n === pages - 1) {
          const states = await p.locator('summary .state').allTextContents();
          assert.equal(states.length, 5);
          if (mode === 'retry' || mode === 'pass') {
            assert.equal(states.at(-1), '내 확인');
            if (mode === 'pass') await capture('human');
          } else {
            assert.equal(states[0], '중단');
            if (mode === 'block') assert.match(await p.locator('.warn').last().innerText(), /3차 실패 · 재접속/);
            await capture(mode);
          }
        }
        await p.click('#next');
      }
      assert(await p.locator('#prev').isDisabled());
    }
    assert.deepEqual(errors, []);
    console.log('PASS', browser.name(), width, 'four scenarios, failure details, human gate, no overflow');
  } finally {
    await b.close();
  }
}

const sizes = process.env.WEBKIT_ONLY === '1'
  ? [[webkit, 320, 680]]
  : [[chromium, 1280, 824], [chromium, 390, 844]];

Promise.all(sizes.map(size => run(...size))).catch(e => {
  console.error(e);
  process.exitCode = 1;
});
