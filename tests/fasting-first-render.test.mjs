import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const pages = [
    ['faste.html', 'no', 'bønn og faste', '4.–24. januar 2027', '/leseplan-detaljer', 'Dag 1'],
    ['en/fasting.html', 'en', 'prayer and fasting', 'January 4–24, 2027', '/en/reading-plan-details', 'Day 1'],
    ['es/ayuno.html', 'es', 'oración y ayuno', '4–24 de enero de 2027', '/es/detalles-plan-lectura', 'Día 1'],
];
const css = readFileSync(new URL('../css/faste.css', import.meta.url), 'utf8');

for (const [file, lang, title, dates, planPath, firstDay] of pages) {
    const html = readFileSync(new URL('../' + file, import.meta.url), 'utf8');

    test(`${lang}: the campaign is readable without JavaScript`, () => {
        const dom = new JSDOM(html);
        const { document } = dom.window;
        assert.equal(document.documentElement.lang.slice(0, 2), lang);
        assert.equal(document.body.classList.contains('cms-loading'), false);
        const hero = document.querySelector('main .fst-hero');
        assert.ok(hero.querySelector('h1').textContent.includes(title));
        assert.ok(hero.querySelector('.fst-lead').textContent.trim().length > 60);
        const cta = hero.querySelector('a.fst-btn-primary');
        assert.equal(cta.getAttribute('href'), planPath + '?id=21-dager-bonn-og-faste');
        const range = hero.querySelector('.fst-meta > span > span');
        assert.equal(range.textContent, dates);
        assert.deepEqual(Array.from(range.querySelectorAll('time'), t => t.dateTime), ['2027-01-04', '2027-01-24']);
        assert.equal(hero.querySelector('.fst-count').dataset.start, '2027-01-04');
        assert.equal(hero.querySelector('.fst-count').dataset.days, '21');
        assert.ok(hero.querySelector('.fst-count-main').hidden);
        assert.ok(hero.querySelector('.fst-days').hidden);
        assert.match(css, /\.fst-count \[hidden\]\s*\{\s*display:\s*none/);
        dom.window.close();
    });

    test(`${lang}: countdown still displays the first day and all 21 markers`, () => {
        const dom = new JSDOM(html, { runScripts: 'outside-only' });
        const { window } = dom;
        const { document } = window;
        const countdownScript = Array.from(document.scripts).find(script =>
            script.textContent.includes("var box = document.getElementById('fst-count')"));
        assert.ok(countdownScript);
        const OriginalDate = window.Date;
        window.Date = class extends OriginalDate {
            constructor(...args) {
                if (args.length) super(...args);
                else super(2027, 0, 4, 12);
            }
        };
        window.eval(countdownScript.textContent);
        assert.equal(document.querySelector('#fst-count-num').textContent, firstDay);
        assert.equal(document.querySelector('.fst-count-main').hidden, false);
        assert.equal(document.querySelector('.fst-days').hidden, false);
        assert.equal(document.querySelectorAll('.fst-days > span').length, 21);
        assert.equal(document.querySelector('.fst-days > span:first-child').className, 'is-today');
        dom.window.close();
    });
}
