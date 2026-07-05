const fs = require("fs");
const path = require("path");

const targetDir = path.join(
  __dirname,
  "..",
  "node_modules",
  "next",
  "dist",
  "compiled",
  "react-is"
);
const targetFile = path.join(targetDir, "index.js");

const shim = `'use strict';

if (process.env.NODE_ENV === 'production') {
  module.exports = require('./cjs/react-is.production.js');
} else {
  module.exports = require('./cjs/react-is.development.js');
}
`;

if (!fs.existsSync(targetDir)) {
  console.log("[fix-next-react-is] next/dist/compiled/react-is introuvable, patch ignore.");
  process.exit(0);
}

if (fs.existsSync(targetFile)) {
  console.log("[fix-next-react-is] index.js deja present, rien a faire.");
  process.exit(0);
}

fs.writeFileSync(targetFile, shim, "utf8");
console.log("[fix-next-react-is] index.js recree dans next/dist/compiled/react-is.");
