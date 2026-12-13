using Toybox.Graphics;
using Toybox.Math;

// 240 x 240. The offline preview also uses these drawing routines.
function ridgeInk(dc, color) {
    dc.setColor(color, 0x000000);
}

function ridgeText(dc, x, y, font, label, color) {
    dc.setColor(color, Graphics.COLOR_TRANSPARENT);
    dc.drawText(x, y, font, label, Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
}

function ridgePoly(dc, x, y, vertices as Toybox.Lang.Array) {
    var pts = [];
    for (var j = 0; j < vertices.size(); j += 2) {
        pts.add([x + vertices[j], y + vertices[j + 1]]);
    }
    dc.fillPolygon(pts);
}

// Cut corners and open counters keep 0, 6, 8 and 9 distinct on the MIP panel.
function ridgeDigit(dc, x, y, n, ink) {
    ridgeInk(dc, ink);
    if (n == null) {
        dc.fillRectangle(x+4, y+28, 33, 11);
    } else if (n == 1) {
        ridgePoly(dc,x,y,[2,11, 18,0, 29,0, 29,56, 40,56, 40,67, 3,67, 3,56, 16,56, 16,15, 2,24]);
    } else if (n == 2) {
        ridgePoly(dc,x,y,[0,9, 9,0, 31,0, 40,9, 40,28, 12,51, 12,56, 40,56, 40,67, 0,67,
            0,46, 28,23, 28,14, 25,11, 15,11, 12,14, 12,21, 0,21]);
    } else if (n == 3) {
        ridgePoly(dc,x,y,[0,0, 40,0, 40,13, 25,28, 32,28, 40,36, 40,58, 31,67, 9,67,
            0,58, 0,47, 12,47, 12,53, 15,56, 25,56, 28,53, 28,42, 25,39, 10,39, 10,28, 27,11, 0,11]);
    } else if (n == 4) {
        ridgePoly(dc,x,y,[17,0, 30,0, 12,39, 25,39, 25,22, 37,22, 37,39, 41,39, 41,50,
            37,50, 37,67, 25,67, 25,50, 0,50, 0,38]);
    } else if (n == 5) {
        ridgePoly(dc,x,y,[0,0, 40,0, 40,11, 12,11, 12,25, 31,25, 40,34, 40,58, 31,67,
            9,67, 0,58, 0,47, 12,47, 12,53, 15,56, 25,56, 28,53, 28,39, 25,36, 0,36]);
    } else if (n == 7) {
        ridgePoly(dc,x,y,[0,0, 40,0, 40,13, 18,67, 4,67, 27,12, 0,12]);
    } else {
        ridgePoly(dc,x,y,[0,9, 9,0, 31,0, 40,9, 40,58, 31,67, 9,67, 0,58]);
        ridgeInk(dc, 0x000000);
        if (n == 0) {
            ridgePoly(dc,x,y,[12,14, 15,11, 25,11, 28,14, 28,53, 25,56, 15,56, 12,53]);
        } else {
            ridgePoly(dc,x,y,[12,14, 15,11, 25,11, 28,14, 28,25, 25,28, 15,28, 12,25]);
            ridgePoly(dc,x,y,[12,42, 15,39, 25,39, 28,42, 28,53, 25,56, 15,56, 12,53]);
            if (n == 6) {
                dc.fillRectangle(x+20,y+18,22,10);
            } else if (n == 9) {
                dc.fillRectangle(x,y+40,20,10);
            } else {
                ridgePoly(dc,x,y,[0,28, 5,33, 0,38]);
                ridgePoly(dc,x,y,[40,28, 35,33, 40,38]);
            }
        }
    }
}

function ridgePair(dc, left, right, y, accent) {
    ridgeDigit(dc,21,y,left == null ? null : Math.floor(left/10.0).toNumber(),0xffffff);
    ridgeDigit(dc,68,y,left == null ? null : left%10,0xffffff);
    ridgeDigit(dc,131,y,right == null ? null : Math.floor(right/10.0).toNumber(),accent);
    ridgeDigit(dc,178,y,right == null ? null : right%10,accent);
    ridgeInk(dc, 0xffffff);
    dc.fillRectangle(115,y+16,10,10);
    dc.fillRectangle(115,y+42,10,10);
}

function ridgeHorizon(dc, accent) {
    ridgeInk(dc,accent);
    dc.fillCircle(143,28,13);
    ridgeInk(dc,0x555555);
    ridgePoly(dc,0,0,[40,48, 73,25, 89,35, 108,15, 123,32, 130,29, 143,40,
        161,27, 200,48, 165,48, 142,45, 113,48, 70,44]);
    ridgeInk(dc,0xaaaaaa);
    ridgePoly(dc,0,0,[40,48,73,25, 70,34, 62,38, 65,34]);
    ridgePoly(dc,0,0,[125,48, 161,27, 158,34, 146,39, 150,35]);
    ridgeInk(dc,0xffffff);
    ridgePoly(dc,0,0,[68,47, 90,32, 95,30, 108,15, 104,26, 101,32, 94,34, 89,40, 88,36]);
    ridgePoly(dc,0,0,[108,15, 123,32, 119,31, 126,41, 111,29, 114,30]);
    ridgeInk(dc,0x000000);
    ridgePoly(dc,0,0,[37,49, 64,44, 74,46, 91,39, 99,43, 108,34, 128,45, 137,42,
        148,45, 163,37, 174,42, 182,41, 202,50, 37,50]);
}

function ridgeHeart(dc, x, y) {
    ridgeInk(dc,0xff5555);
    ridgePoly(dc,x,y,[0,3, 3,0, 7,0, 9,3, 12,0, 16,0, 19,3, 19,8, 10,17, 0,8]);
}

function ridgeGoal(dc, steps, goal, accent) {
    if (steps == null || goal == null || goal <= 0) { return; }
    var fraction = steps * 1.0 / goal;
    var count = Math.floor(fraction * 24).toNumber();
    dc.setPenWidth(5);
    for (var j = 0; j < 24; j++) {
        var a = (145 - j * (110.0 / 23.0)) * 0.017453293;
        var c = Math.cos(a);
        var s = Math.sin(a);
        ridgeInk(dc, j < count ? accent : 0x555555);
        dc.drawLine(120+Math.round(105*c),120+Math.round(105*s),
                    120+Math.round(113*c),120+Math.round(113*s));
    }
    dc.setPenWidth(1);
    var percent = Math.floor(fraction * 100).toNumber();
    ridgeText(dc,120,201,Graphics.FONT_XTINY,
        percent > 999 ? "999%+" : percent.toString()+"%",accent);
}

function ridgeFace(dc, stamp, is24, battery, steps, goal, heart, theme) {
    var hour = stamp.hour;
    var accents = [0xaaff00,0x55ffff,0xffaa55,0xffffff];
    var accent = accents[theme];
    ridgeInk(dc,0xffffff);
    dc.clear();
    ridgeHorizon(dc,accent);
    var days = ["SUN","MON","TUE","WED","THU","FRI","SAT"];
    var months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
    var tail = months[stamp.month-1];
    if (!is24) {
        tail = hour < 12 ? "AM" : "PM";
        hour = hour % 12;
        if (hour == 0) { hour = 12; }
    }
    var date = days[stamp.day_of_week-1]+" "+stamp.day.toString()+(is24 ? " " : "  |  ")+tail;
    var font = Graphics.FONT_TINY;
    if (dc.getTextWidthInPixels(date,font) > 103) { font = Graphics.FONT_XTINY; }
    ridgeText(dc,87,62,font,date,0xffffff);
    var status = battery <= 15 ? 0xff5555 : accent;
    ridgeInk(dc,status);
    dc.fillRectangle(148,56,21,12);
    dc.fillRectangle(170,59,2,6);
    ridgeInk(dc,0x000000);
    dc.fillRectangle(150,58,17,8);
    ridgeInk(dc,status);
    var fill = Math.round(15*battery/100.0).toNumber();
    if (fill > 0) { dc.fillRectangle(151,59,fill,6); }
    ridgeText(dc,191,62,Graphics.FONT_XTINY,battery.toString()+"%",status);

    ridgePair(dc,hour,stamp.min,81,accent);
    ridgeGoal(dc,steps,goal,accent);
    ridgeInk(dc,accent);
    ridgePoly(dc,43,163,[0,5, 5,0, 9,4, 14,4, 16,2, 22,9, 27,10, 28,13, 10,13]);
    dc.fillRectangle(51,178,20,2);
    var amount = steps == null ? "--" : steps.toString();
    var numberFont = Graphics.FONT_SMALL;
    if (dc.getTextWidthInPixels(amount,numberFont) > 62) { numberFont = Graphics.FONT_TINY; }
    ridgeText(dc,104,172,numberFont,amount,0xffffff);
    ridgeHeart(dc,141,163);
    ridgeText(dc,181,172,Graphics.FONT_SMALL,heart,0xffffff);
}

function ridgeRun(dc, paceSeconds, metric, distanceLabel, elapsedLabel, heartLabel, distanceMetric) {
    var accent = 0xaaff00;
    ridgeInk(dc,0xffffff);
    dc.clear();
    ridgeText(dc,120,30,Graphics.FONT_SMALL,elapsedLabel,0xffffff);
    ridgeText(dc,120,59,Graphics.FONT_TINY,metric ? "PACE  / KM" : "PACE  / MI",accent);
    var mins = paceSeconds == null ? null : Math.floor(paceSeconds/60.0).toNumber();
    var secs = paceSeconds == null ? null : paceSeconds%60;
    ridgePair(dc,mins,secs,81,accent);
    ridgeHeart(dc,45,169);
    ridgeText(dc,88,178,Graphics.FONT_MEDIUM,heartLabel,0xffffff);
    ridgeInk(dc,0x555555);
    dc.fillRectangle(119,164,2,28);
    var font = Graphics.FONT_MEDIUM;
    if (dc.getTextWidthInPixels(distanceLabel,font) > 74) { font = Graphics.FONT_TINY; }
    ridgeText(dc,162,178,font,distanceLabel,0xffffff);
    ridgeText(dc,87,205,Graphics.FONT_XTINY,"BPM",0xaaaaaa);
    ridgeText(dc,160,205,Graphics.FONT_XTINY,distanceMetric ? "KM" : "MI",0xaaaaaa);
}
