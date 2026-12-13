using Toybox.Graphics;
using Toybox.Math;

function hubFit(dc, text, y, font, width, ink) {
    if (dc.getTextWidthInPixels(text,font) > width) { font = Graphics.FONT_TINY; }
    if (dc.getTextWidthInPixels(text,font) > width) {
        var last = text.length();
        if (last > 28) { last = 28; }
        while (last > 1 && dc.getTextWidthInPixels(text.substring(0,last)+"...",font) > width) {
            last--;
        }
        text = text.substring(0,last)+"...";
    }
    ridgeText(dc,120,y,font,text,ink);
}

function hubMessage(dc,title,body,hint) {
    ridgeInk(dc,0xffffff);
    dc.clear();
    hubFit(dc,title,65,Graphics.FONT_SMALL,176,0xaaff00);
    hubFit(dc,body,116,Graphics.FONT_MEDIUM,219,0xffffff);
    hubFit(dc,hint,171,Graphics.FONT_TINY,186,0xaaaaaa);
}

function hubDrawTimer(dc) {
    var duration = Math.floor(hubDuration()/1000.0).toNumber();
    var hours = Math.floor(duration/3600.0).toNumber();
    var mins = Math.floor(duration/60.0).toNumber()%60;
    var status = hubStarted != null ? "Running" : (hubElapsed > 0 ? "Paused" : "Ready");
    ridgeText(dc,120,32,Graphics.FONT_SMALL,status,0xffffff);
    ridgeText(dc,120,59,Graphics.FONT_TINY,hours.toString()+" h",0xaaaaaa);
    ridgePair(dc,mins,duration%60,81,0xaaff00);
    var action = hubStarted != null ? "Pause" : (hubElapsed > 0 ? "Resume" : "Start");
    ridgeText(dc,120,173,Graphics.FONT_TINY,"START   "+action,0xffffff);
    if (hubStarted == null && hubElapsed > 0) {
        ridgeText(dc,120,201,Graphics.FONT_XTINY,"DOWN   Reset",0xaaaaaa);
    }
}

function hubLabel(row) {
    if (hubPage == 1 || hubPage == 2) { return hubList[row]; }
    if (row == 4) { return hubNames[0]; }
    return hubNames[hubPage == 6 ? hubDraft[row] : hubOrder[row]];
}

function hubDraw(dc) {
    ridgeInk(dc,0xffffff);
    dc.clear();
    if (hubError != null) { hubMessage(dc,"RIDGE HUB",hubError,"BACK   Return"); return; }
    if (hubPage == 3) { hubToday(dc); return; }
    if (hubPage == 4) { hubDrawTimer(dc); return; }
    var home = hubPage == 0;
    var content = hubPage == 1 || hubPage == 2;
    var total = home ? 5 : (content ? hubList.size() : 4);
    var pos = home ? hubHome : hubIndex;
    var header = home ? "RIDGE HUB" : (content ? hubNames[hubPage] : (hubPage == 5 ? "Choose item" : "Move item"));
    if (total == 0) {
        hubMessage(dc,header,"No saved items","Sync with Connect");
        return;
    }
    var accent = hubPage == 6 ? 0x55ffff : 0xaaff00;
    ridgeText(dc,120,31,Graphics.FONT_TINY,header,accent);
    if (total > 2 && (hubPage != 6 || pos > 0)) {
        hubFit(dc,hubLabel((pos+total-1)%total),67,Graphics.FONT_SMALL,177,0xaaaaaa);
    }
    ridgeInk(dc,accent);
    ridgePoly(dc,0,0,[8,93, 232,93, 232,134, 220,146, 8,146]);
    ridgeInk(dc,0x000000);
    if (hubPage == 6) {
        ridgePoly(dc,0,0,[19,116, 26,109, 33,116]);
        ridgePoly(dc,0,0,[19,123, 26,130, 33,123]);
    } else if (home && pos != 4 && hubOrder[pos] == 1) {
        // Training intervals.
        dc.fillRectangle(17,116,4,10);
        dc.fillRectangle(24,109,4,17);
        dc.fillRectangle(31,112,4,14);
    } else if (home && pos != 4 && hubOrder[pos] == 2) {
        ridgePoly(dc,0,0,[15,129, 22,114, 26,119, 32,108, 40,129]);
    } else if (home && pos != 4 && hubOrder[pos] == 3) {
        dc.fillRectangle(17,111,19,18);
        dc.fillRectangle(20,108,3,5);
        dc.fillRectangle(30,108,3,5);
        ridgeInk(dc,accent);
        dc.fillRectangle(20,117,13,9);
    } else if (home && pos != 4 && hubOrder[pos] == 4) {
        dc.fillCircle(26,121,9);
        dc.fillRectangle(22,108,9,3);
        ridgeInk(dc,accent);
        dc.fillCircle(26,121,6);
        ridgeInk(dc,0x000000);
        dc.fillRectangle(25,116,3,6);
    } else {
        for (var row = 0; row < 3; row++) {
            dc.fillRectangle(20,110+row*7,4,4);
            dc.fillRectangle(28,110+row*7,4,4);
        }
    }
    ridgeInk(dc,0x000000);
    ridgePoly(dc,0,0,[205,110, 211,110, 220,119, 211,128, 205,128, 214,119]);
    hubFit(dc,hubLabel(pos),120,Graphics.FONT_MEDIUM,161,0x000000);
    if (total > 1 && (hubPage != 6 || pos+1 < total)) {
        hubFit(dc,hubLabel((pos+1)%total),172,Graphics.FONT_SMALL,177,0xaaaaaa);
    }
    if (hubPage == 6) {
        ridgeText(dc,120,206,Graphics.FONT_XTINY,"START   Save",accent);
    } else if (home) {
        for (var i = 0; i < 5; i++) {
            ridgeInk(dc,i == pos ? accent : 0x555555);
            dc.fillRectangle(82+16*i,205,11,5);
        }
    } else {
        ridgeText(dc,120,206,Graphics.FONT_XTINY,(pos+1).toString()+" / "+total.toString(),accent);
    }
}
