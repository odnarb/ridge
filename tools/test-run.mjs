// Exercise the actual field logic with small API stubs. This does not compile
// Monkey C or reproduce the watch's font metrics. Run with node tools/test-run.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../run/source/RidgeRun.mc", import.meta.url), "utf8");
const body = source.match(/class RidgeRunField extends WatchUi\.DataField\s*\{([\s\S]*)\}\s*$/)[1];
const field = runInNewContext(`
    Number.prototype.toNumber = function () { return Math.trunc(this); };
    Number.prototype.format = function (format) {
        if (format === "%02d") return this.toString().padStart(2, "0");
        if (format === "%.2f") return this.toFixed(2);
        throw Error("Unsupported number format " + format);
    };
    Array.prototype.size = function () { return this.length; };
    const DataField = { initialize() {}, OBSCURE_LEFT: 1, OBSCURE_TOP: 2, OBSCURE_RIGHT: 4, OBSCURE_BOTTOM: 8 };
    const WatchUi = { DataField };
    const Graphics = {
        COLOR_BLACK: 0, COLOR_WHITE: 0xffffff, TEXT_JUSTIFY_CENTER: 1, TEXT_JUSTIFY_VCENTER: 4,
        FONT_NUMBER_MEDIUM: 54, FONT_NUMBER_MILD: 45, FONT_LARGE: 37, FONT_MEDIUM: 34,
        FONT_SMALL: 29, FONT_TINY: 26, FONT_XTINY: 19
    };
    (function (paceUnits, distanceUnits) {
        const System = { UNIT_METRIC: 0, getDeviceSettings: () => ({ paceUnits, distanceUnits }) };
        let screen;
        const getBackgroundColor = () => screen.background;
        const getObscurityFlags = () => screen.flags;
        const ridgeRun = (dc, ...args) => { dc.values = args; };
        ${body.replace(/\bprivate\s+/g, "")}
        initialize();
        return (sample, dc) => {
            screen = dc;
            if (sample) compute(sample);
            onUpdate(dc);
            return dc.values;
        };
    })
`);

const sample = { currentSpeed: 3.33333, elapsedDistance: 1609.344, timerTime: 3599999, currentHeartRate: 149 };
const full = { getWidth: () => 240, getHeight: () => 240 };

test("Full field handles independent pace and distance units and timer rollovers", () => {
    assert.deepEqual([...field(0, 0)(sample, full)], [300, true, "1.61", "59:59", "149", true]);
    assert.deepEqual([...field(1, 1)({ ...sample, timerTime: 3600000 }, full)],
        [483, false, "1.00", "1:00:00", "149", false]);
    assert.deepEqual([...field(1, 0)({ ...sample, timerTime: 36209000 }, full)],
        [483, false, "1.61", "10:03:29", "149", true]);
});

test("Missing readings and slow speeds clear stale data without hiding zero distance or time", () => {
    const draw = field(0, 0);
    const empty = [null, true, "--", "--:--", "--", true];
    assert.deepEqual([...draw(null, full)], empty);
    draw(sample, full);
    assert.deepEqual([...draw({ currentSpeed: 0.1, elapsedDistance: null, timerTime: null, currentHeartRate: null }, full)], empty);
    assert.deepEqual([...draw({ currentSpeed: 0, elapsedDistance: 0, timerTime: 0, currentHeartRate: 0 }, full)],
        [null, true, "0.00", "00:00", "--", true]);
});

test("Compact fields draw only pace and contrast with both activity backgrounds", () => {
    const draw = field(0, 0);
    for (const [w, h, flags] of [[240, 120, 7], [240, 120, 13], [240, 60, 7], [240, 60, 13],
        [120, 80, 1], [120, 80, 4], [120, 80, 0], [100, 70, 0]]) {
        for (const background of [0, 0xffffff]) {
            const dc = {
                flags, background, getWidth: () => w, getHeight: () => h,
                setColor(ink, bg) { assert.equal(bg, background); assert.equal(ink, 0xffffff - bg); },
                clear() { this.values = []; },
                getFontHeight: font => font,
                getTextWidthInPixels: (text, font) => text.length * font * 0.42,
                drawText(x, y, font, text, align) {
                    assert.equal(align, 5);
                    const half = this.getTextWidthInPixels(text, font) / 2;
                    assert.ok(x >= half && x + half <= w && y >= font / 2 && y + font / 2 <= h);
                    this.values.push(text);
                }
            };
            assert.deepEqual(draw(sample, dc), ["5:00"]);
            assert.deepEqual(draw({ currentSpeed: null }, dc), ["--:--"]);
            assert.deepEqual(draw({ currentSpeed: 1000 / 5998.8 }, dc), ["99:59"]);
        }
    }
});
