import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { X509Certificate } from "node:crypto";

export function credentials(host) {
  const dir = join(process.cwd(), ".phone");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const cert = join(dir, "lamp.pem");
  const key = join(dir, "lamp-key.pem");
  execFileSync("mkcert", ["-cert-file", cert, "-key-file", key, host], {
    env: { ...process.env, CAROOT: dir },
    stdio: "inherit",
  });
  const root = join(dir, "rootCA.pem");
  copyFileSync(root, "Lamp-CA.crt");
  console.log("Phone certificate: Lamp-CA.crt");
  console.log(
    "SHA-256:",
    new X509Certificate(readFileSync(root)).fingerprint256,
  );
  return { key: readFileSync(key), cert: readFileSync(cert) };
}
