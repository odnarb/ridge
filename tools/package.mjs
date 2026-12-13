// Produce a portable, self-contained HTML file. No SDK, keys or Garmin files included.
import "./preview.mjs";
import "./menu-preview.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const root = new URL("../", import.meta.url);
const read = name => readFileSync(new URL(name,root),"utf8");
const scripts = ["dial","menu","app"].map(name=>read("preview/"+name+".js")).join("\n");
const icon = Buffer.from(read("shared/resources/ridge.svg")).toString("base64");
const page = read("preview/index.html")
  .replace('<link rel="stylesheet" href="style.css">',()=>"<style>"+read("preview/style.css")+"</style>")
  .replace(/\s*<script defer src="\w+.js"><\/script>/g,"")
  .replace("../shared/resources/ridge.svg","data:image/svg+xml;base64,"+icon)
  .replace("</body>",()=>"<script>\n\"use strict\";\n"+scripts+"\n</script>\n</body>");
writeFileSync(new URL("Ridge.html",root),page);
console.log("Packaged Ridge.html");
