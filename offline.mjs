import { readFileSync as read, writeFileSync as write } from "node:fs";
let html = read("dist/index.html", "utf8")
  .replace("<head>", '<head><meta name="offline" content="true">')
  .replace(
    /<script [^>]*src="([^"]+)"><\/script>/,
    (_, path) =>
      '<script type="module">' +
      read("dist" + path, "utf8").replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" [^>]*href="([^"]+)">/,
    (_, path) =>
      "<style>" +
      read("dist" + path, "utf8").replaceAll(
        /\/assets\/landscape-[\w-]+.svg/g,
        "data:image/svg+xml;base64," + read("landscape.svg").toString("base64"),
      ) +
      "</style>",
  );
write("Footnotes.html", html);
