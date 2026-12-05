const UNIVERSE_IDS = [
  '10557014901',
  '10776489861',
  '7792936709',
  '9157240935',
];

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  try {
    const url = new URL('https://games.roblox.com/v1/games');
    url.searchParams.set('universeIds', UNIVERSE_IDS.join(','));

    const response = await fetch(url);
    if (!response.ok) {
      console.error(`Roblox game API returned ${response.status}.`);
      res.setHeader('Cache-Control', 'no-store');
      return res.status(502).json({ error: 'Roblox visit counts are unavailable.' });
    }

    const result = await response.json();
    if (!result || !Array.isArray(result.data)) {
      console.error('Roblox game API returned an invalid response.');
      res.setHeader('Cache-Control', 'no-store');
      return res.status(502).json({ error: 'Roblox visit counts are unavailable.' });
    }

    const data = result.data
      .filter((game) =>
        game &&
        UNIVERSE_IDS.includes(String(game.id)) &&
        Number.isSafeInteger(game.visits) &&
        game.visits >= 0
      )
      .map((game) => ({
        universeId: String(game.id),
        visits: game.visits,
      }));

    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({ data });
  } catch (error) {
    console.error('Failed to retrieve Roblox game visit counts:', error);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: 'Roblox visit counts are unavailable.' });
  }
};
