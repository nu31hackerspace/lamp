import http from "node:http";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";

const lan = process.argv.includes("--lan");
const host = lan
  ? Object.values(networkInterfaces())
      .flat()
      .find(
        ({ family, address }) =>
          family === "IPv4" &&
          /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address),
      )?.address
  : "127.0.0.1";
if (!host) throw Error("Connect to Wi-Fi and try again.");

const types = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  png: "image/png",
  webmanifest: "application/manifest+json",
};
const serve = async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    const file = path === "/" ? "index.html" : path.slice(1);
    if (!/^[\w.-]+$/.test(file)) throw Error();
    const data = await readFile("dist/" + file);
    res.writeHead(200, {
      "Content-Type": types[file.split(".").pop()],
      "Cache-Control": "no-cache",
    });
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
};
const port = 4173;
http.createServer(serve).listen(port, host, () =>
  console.log(`http://${host}:${port}`),
);
