import crypto from "node:crypto";

const password = process.argv[2];

if (!password || password.length < 8) {
  console.error("Usage: npm run admin:hash -- \"<strong-password-min-8-chars>\"");
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const derived = crypto.scryptSync(password, salt, 64);
console.log(`ADMIN_PASSWORD_HASH=${salt.toString("hex")}:${derived.toString("hex")}`);
