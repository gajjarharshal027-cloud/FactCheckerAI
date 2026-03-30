const express = require('express');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = 5000;

// Your NewsAPI key (server-side only — never exposed to browser)
const NEWS_API_KEY = '9368616979524dd9868030b6d0f3f8e4';

app.use(express.json());
app.use(express.static(__dirname));

// Serve index.html at root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Proxy endpoint — browser calls this, server calls NewsAPI
app.get('/api/verify', async (req, res) => {
  const { headline } = req.query;
  if (!headline) return res.status(400).json({ error: 'Missing headline parameter' });

  try {
    // Search NewsAPI for articles related to the headline
    const query = encodeURIComponent(headline.substring(0, 100));
    const url = `https://newsapi.org/v2/everything?q=${query}&pageSize=5&sortBy=relevancy&apiKey=${NEWS_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.message || 'NewsAPI error' });
    }

    // Analyze results
    const articles = data.articles || [];
    const found = articles.length > 0;

    // Simple verdict logic based on matching sources
    let verdict = 'UNVERIFIABLE';
    let confidence = 'Low';
    if (found && articles.length >= 3) { verdict = 'TRUE'; confidence = 'High'; }
    else if (found && articles.length >= 1) { verdict = 'PARTIAL'; confidence = 'Medium'; }

    res.json({
      verdict,
      confidence,
      totalResults: data.totalResults,
      articles: articles.map(a => ({
        title: a.title,
        source: a.source?.name,
        url: a.url,
        publishedAt: a.publishedAt,
        description: a.description
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ TruthLens server running at http://localhost:5000`);
});
