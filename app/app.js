// Assignment submission portal (Express).
const express = require('express');
const nunjucks = require('nunjucks');
const fs = require('fs');
const path = require('path');
const validate = require('./validation');

function createApp(dataDir = process.env.DATA_DIR || 'data') {
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, 'submissions.json');

  // Read all saved submissions.
  function load() {
    if (!fs.existsSync(file)) return [];
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  }

  // Write a temporary file first, so the real file is never half written.
  function save(items) {
    fs.writeFileSync(file + '.tmp', JSON.stringify(items, null, 2));
    fs.renameSync(file + '.tmp', file);
  }

  const app = express();
  nunjucks.configure(path.join(__dirname, 'templates'), { autoescape: true, express: app });
  app.use(express.urlencoded({ extended: false })); // reads form data

  app.get('/', (req, res) => {
    res.render('index.html', { submissions: load(), errors: [], form: {} });
  });

  app.get('/health', (req, res) => {
    load(); // fails if the data file is broken
    res.json({ status: 'ok' });
  });

  app.post('/submit', (req, res) => {
    const form = {};
    for (const key of ['name', 'reg_no', 'title', 'url']) {
      form[key] = String(req.body?.[key] || '').trim();
    }

    const errors = validate(form);
    if (errors.length > 0) {
      return res.status(400).render('index.html', { submissions: load(), errors, form });
    }

    const items = load();
    items.push(form);
    save(items);
    res.redirect('/');
  });

  return app;
}

// Start the server only when run directly, not when imported by the tests.
if (require.main === module) {
  const port = process.env.PORT || 5000;
  createApp().listen(port, '0.0.0.0', () => console.log(`Portal running on port ${port}`));
}

module.exports = createApp;
