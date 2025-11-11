const express = require('express');
const cors = require('cors');
const dns = require('dns');
const { URL } = require('url');
const app = express();

// Basic Configuration
const port = process.env.PORT || 5000;

app.use(cors());

app.use('/public', express.static(`${process.cwd()}/public`));

// parse application/x-www-form-urlencoded
app.use(express.urlencoded({ extended: false }));
// parse application/json
app.use(express.json());

app.get('/', function(req, res) {
  res.sendFile(process.cwd() + '/views/index.html');
});

// Your first API endpoint
app.get('/api/hello', function(req, res) {
  res.json({ greeting: 'hello API' });
});

// In-memory storage for shortened URLs
const urlDatabase = [];

app.post('/api/shorturl', function(req, res) {
  const input = req.body.url || req.body.original_url;

  if (!input) {
    return res.json({ error: 'invalid url' });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(input);
  } catch (err) {
    return res.json({ error: 'invalid url' });
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return res.json({ error: 'invalid url' });
  }

  const hostname = parsedUrl.hostname;

  dns.lookup(hostname, (err) => {
    if (err) {
      return res.json({ error: 'invalid url' });
    }

    // If the URL has already been shortened, return existing entry
    const existing = urlDatabase.find(item => item.original_url === input);
    if (existing) {
      return res.json({ original_url: existing.original_url, short_url: existing.id });
    }

    const id = urlDatabase.length + 1;
    urlDatabase.push({ id, original_url: input });

    res.json({ original_url: input, short_url: id });
  });
});

app.get('/api/shorturl/:short_url', function(req, res) {
  const id = Number(req.params.short_url);
  const entry = urlDatabase.find(item => item.id === id);
  if (!entry) {
    return res.status(404).json({ error: 'No short URL found for the given input' });
  }
  res.redirect(entry.original_url);
});

app.listen(port, function() {
  console.log(`Listening on port ${port}`);
});
