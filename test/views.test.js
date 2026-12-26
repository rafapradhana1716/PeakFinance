import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import ejs from 'ejs';
import { parseHTML } from 'linkedom';

const title = 'Dana <contoh> & keluarga';
const responses = {
    '/savings/goals': { success: true, goals: [{ id: 1, title, current_amount: 1, target_amount: 10 }] },
    '/finance/category': { categories: [{ name: title, percentage: 100, amount: 1 }] },
    '/finance/balance': { income: 0, expense: 1, balance: -1, target: 1 },
    '/finance/statistics?days=30&type=balance': { labels: [], data: [] },
    '/auth/profile': { user: { username: 'Tester' } }
};

for (const view of ['analitik', 'targetTabungan', 'index']) {
    test('Render data pengguna sebagai teks pada ' + view, async () => {
        const path = fileURLToPath(new URL('../views/' + view + '.ejs', import.meta.url));
        const html = await ejs.renderFile(path, { page: view, env: { BASEURL_VITE: '' } });
        const { document } = parseHTML(html);
        const context = vm.createContext({
            window: {}, URLSearchParams, document, console, setTimeout() {},
            Chart: class { constructor(ctx, options) { this.data = options.data; } update() {} },
            apiFetch: async url => {
                assert.ok(Object.hasOwn(responses, url), 'Unexpected URL ' + url);
                return { ok: true, json: async () => responses[url] };
            }
        });
        if (document.querySelector('script[src="/public/js/financeSummary.js"]')) {
            vm.runInContext(await readFile(new URL('../public/js/financeSummary.js', import.meta.url), 'utf8'), context);
        }
        const script = [...document.querySelectorAll('script:not([src])')].at(-1);
        vm.runInContext(script.textContent, context);
        if (view !== 'index') {
            await context.fetchAndRenderGoals();
            assert.equal(document.querySelector('.goal-title').textContent, title);
        }
        if (view === 'analitik') {
            await context.fetchAndRenderCategoryChart();
            assert.equal(document.querySelector('#categoryList .text-gray-300').textContent, title);
        } else {
            context.showToast(title);
            assert.equal(document.querySelector('.toast-message').textContent, title);
        }
        if (view !== 'targetTabungan') {
            await context.fetchAndRenderBalance();
            assert.ok(document.querySelector('#balance').classList.contains('text-red-400'));
            context.apiFetch = async () => ({ ok: false });
            await context.fetchAndRenderBalance();
            assert.equal(document.querySelector('#balance').textContent, 'Saldo gagal dimuat');
        }
        assert.equal(document.querySelector('contoh'), null);
    });
}
