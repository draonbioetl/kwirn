// Loads the engine and bots straight out of the page, so every number here comes from the code that ships.
const fs = require('fs'), vm = require('vm'), path = require('path');
module.exports = file => {
  const html = fs.readFileSync(file || path.join(__dirname, '..', 'kwirn.html'), 'utf8');
  vm.runInThisContext(html.match(/<script id="core">([\s\S]*?)<\/script>/)[1]);
  return globalThis.DL;
};
