const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadGuide() {
    const context = { window: {}, document: {}, console };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/js/components/EpgGuide.js'), 'utf8'), context);
    return context.window.EpgGuide;
}

test('guide program click: only programs airing now (or cells without EPG data) count as live', () => {
    const { isLiveNow } = loadGuide().prototype;
    const iso = ms => new Date(Date.now() + ms).toISOString();
    const hour = 3600e3;
    assert.equal(isLiveNow({ start: iso(-hour), stop: iso(hour) }), true, 'airing now');
    assert.equal(isLiveNow({ start: iso(hour), stop: iso(2 * hour) }), false, 'future');
    assert.equal(isLiveNow({ start: iso(-2 * hour), stop: iso(-hour) }), false, 'past');
    assert.equal(isLiveNow({ start: iso(-hour), stop: iso(-1) }), false, 'just ended');
    assert.equal(isLiveNow({}), true, 'gap / no data');
    assert.equal(isLiveNow({ start: 'garbage', stop: 'x' }), true, 'unparseable');
});

test('guide program click: plays live programs by row channel id, otherwise shows details', () => {
    const EpgGuide = loadGuide();
    const calls = [];
    const fake = Object.create(EpgGuide.prototype);
    fake.playChannelById = id => calls.push(['play', id]);
    fake.showProgramDetails = d => calls.push(['details', d.title]);
    const listeners = [];
    const prog = d => ({ dataset: d, addEventListener: (_, fn) => listeners.push(fn) });
    const hour = 3600e3, iso = ms => new Date(Date.now() + ms).toISOString();
    const progs = [prog({ title: 'Live', start: iso(-hour), stop: iso(hour) }), prog({ title: 'Later', start: iso(hour), stop: iso(2 * hour) })];
    const row = { dataset: { channelId: 'xtream_2_42' }, querySelectorAll: () => progs, querySelector: () => null };
    fake.attachRowListeners(row);
    listeners.forEach(fn => fn());
    assert.deepEqual(calls, [['play', 'xtream_2_42'], ['details', 'Later']]);
});
