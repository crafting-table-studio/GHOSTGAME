<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#dce7d1">
  <meta name="description" content="Cozy, minimalist, ad-free games designed for quiet moments and zero stress.">
  <title>GHOSTGAME — Cozy Minimalist Games</title>
  <style>
    :root {
      --bg: #e7efe0;
      --paper: #fffaf0;
      --ink: #2f453e;
      --muted: #5c7067;
      --sage: #dce7d1;
      --pine: #49675b;
      --pine-deep: #375046;
      --terracotta: #c77b63;
      --line: #2f453e1a;
      --shadow: 0 18px 46px #2d423914;
      --safe-top: env(safe-area-inset-top, 0px);
      --safe-bottom: env(safe-area-inset-bottom, 0px);
    }

    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }

    html, body {
      margin: 0;
      min-height: 100%;
      background:
        radial-gradient(circle at 15% 10%, #f7efe0 0%, transparent 45%),
        radial-gradient(circle at 88% 18%, #d2e2c7 0%, transparent 42%),
        linear-gradient(180deg, #ebf2e5 0%, var(--bg) 100%);
      color: var(--ink);
      font-family: ui-rounded, "Avenir Next", Avenir, system-ui, -apple-system, "Segoe UI", sans-serif;
    }

    .wrap {
      max-width: 820px;
      margin: 0 auto;
      padding: calc(36px + var(--safe-top)) 20px calc(44px + var(--safe-bottom));
    }

    .hero {
      text-align: center;
      padding: 18px 12px 30px;
    }

    .eyebrow {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: var(--terracotta);
      background: #fffaf0b8;
      border: 1px solid var(--line);
      padding: 6px 12px;
      border-radius: 999px;
    }

    h1 {
      margin: 14px 0 10px;
      font-size: clamp(38px, 8vw, 56px);
      font-weight: 600;
      letter-spacing: -0.04em;
      line-height: 1.05;
      color: var(--ink);
    }

    .subtitle {
      max-width: 520px;
      margin: 0 auto;
      font-size: clamp(15px, 3.6vw, 17px);
      line-height: 1.6;
      color: var(--muted);
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 18px;
      margin-top: 8px;
    }

    .card {
      background: var(--paper);
      border: 1px solid #ffffffcc;
      border-radius: 26px;
      padding: 24px;
      box-shadow: var(--shadow);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 18px;
    }

    .tag {
      display: inline-block;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--pine);
      background: var(--sage);
      padding: 5px 10px;
      border-radius: 999px;
      margin-bottom: 10px;
    }

    .tag.soon {
      color: #8a5746;
      background: #f6e4dc;
    }

    .card h2 {
      margin: 0 0 8px;
      font-size: 23px;
      font-weight: 600;
      letter-spacing: -0.02em;
    }

    .card p {
      margin: 0;
      font-size: 14.5px;
      line-height: 1.58;
      color: var(--muted);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      min-height: 48px;
      padding: 12px 20px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 600;
      transition: transform 0.15s ease, background-color 0.15s ease;
    }

    .btn.primary {
      background: var(--pine);
      color: var(--paper);
      box-shadow: 0 8px 20px #49675b2b;
    }

    .btn.primary:hover { background: var(--pine-deep); }
    .btn:active { transform: scale(0.98); }

    .btn.ghost {
      background: #eef3e8;
      color: var(--ink);
      border: 1px solid var(--line);
    }

    .support-box {
      margin-top: 24px;
      background: #fffaf0c7;
      border: 1px solid #ffffffb8;
      border-radius: 24px;
      padding: 22px 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      box-shadow: var(--shadow);
    }

    .support-box h3 {
      margin: 0 0 4px;
      font-size: 17px;
      font-weight: 600;
    }

    .support-box p {
      margin: 0;
      font-size: 13.5px;
      line-height: 1.5;
      color: var(--muted);
      max-width: 470px;
    }

    footer {
      margin-top: 30px;
      text-align: center;
      font-size: 12px;
      letter-spacing: 0.04em;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <main class="wrap">
    <header class="hero">
      <span class="eyebrow">crafting-table-studio</span>
      <h1>GHOSTGAME</h1>
      <p class="subtitle">
        Quiet, minimalist games made for unhurried breaks—no timers, no harsh alerts, and no ads.
      </p>
    </header>

    <section class="grid" aria-label="Studio Games">
      <article class="card">
        <div>
          <span class="tag">Playable Now</span>
          <h2>Chill Drive</h2>
          <p>
            An endless drive through shifting landscapes and road surfaces. Let the car cruise on its own with a calm clock or steer gently at every fork.
          </p>
        </div>
        <a class="btn primary" href="./chill%20drive/">Play Chill Drive</a>
      </article>

      <article class="card">
        <div>
          <span class="tag">Puzzle</span>
          <h2>Chill Block Blast</h2>
          <p>
            A calm block-placement puzzle focused on gentle pacing, soft audio, and quiet focus without pressure.
          </p>
        </div>
        <a class="btn primary" href="./chill-blocks/">Play Chill Block Blast</a>
      </article>
    </section>

    <section class="support-box" aria-label="Support the Studio">
      <div>
        <h3>Keep Every Game Ad-Free</h3>
        <p>
          All games here are free to play with zero ads. Optional support helps fund future cozy releases and studio hosting.
        </p>
      </div>
      <!-- Replace "#" below with your Buy Me a Coffee, Ko-fi, or payment page link when ready -->
      <a class="btn ghost" href="#support-coming-soon" id="supportLink">Support the Studio</a>
    </section>

    <footer>
      Free to Play • No Ads • Relax &amp; Play
    </footer>
  </main>

  <script>
    const supportLink = document.getElementById('supportLink');
    supportLink.addEventListener('click', (e) => {
      if (supportLink.getAttribute('href') === '#support-coming-soon') {
        e.preventDefault();
        alert('Tip link coming soon — all games stay free with no ads.');
      }
    });
  </script>
</body>
</html>
