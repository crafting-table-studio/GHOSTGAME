import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const distHtmlPath = path.join(distDir, 'index.html');
const logoRelativePath = '/assets/aistudio/101906cc-3484-4bf7-9b06-81c35b985c30_0cc3aefb.jpg';
const logoDiskPath = path.join(rootDir, 'public', logoRelativePath);
const outputDir = path.join(rootDir, 'export');
const outputPath = path.join(outputDir, 'index.html');

if (!fs.existsSync(distHtmlPath)) {
  throw new Error('dist/index.html not found. Run "npm run build" first.');
}

let html = fs.readFileSync(distHtmlPath, 'utf8');

// Inline compiled stylesheet(s)
const cssLinkRegex = /<link\s+rel="stylesheet"[^>]*href="([^"]+)"[^>]*\/?>/gi;
html = html.replace(cssLinkRegex, (match, href) => {
  if (!href.startsWith('/assets/')) return match;
  const cssPath = path.join(distDir, href.replace(/^\//, ''));
  const css = fs.readFileSync(cssPath, 'utf8').replace(/<\/style/gi, '<\\/style');
  return `<style>\n${css}\n</style>`;
});

// Convert local Ghost Game emblem to inline base64 data URI
let logoDataUri = null;
if (fs.existsSync(logoDiskPath)) {
  const logoBuffer = fs.readFileSync(logoDiskPath);
  logoDataUri = `data:image/jpeg;base64,${logoBuffer.toString('base64')}`;
} else {
  throw new Error(`Logo asset not found at ${logoDiskPath}`);
}

// Extract and inline compiled module script right before </body>
const scriptsToInline = [];
const scriptSrcRegex = /<script\s+type="module"[^>]*src="([^"]+)"[^>]*><\/script>/gi;
html = html.replace(scriptSrcRegex, (match, src) => {
  if (!src.startsWith('/assets/')) return match;
  const jsPath = path.join(distDir, src.replace(/^\//, ''));
  let js = fs.readFileSync(jsPath, 'utf8');

  // Inline logo path inside JS bundle so it works completely standalone / offline
  const occurrences = js.split(logoRelativePath).length - 1;
  if (occurrences === 0) {
    throw new Error(`Expected logo reference "${logoRelativePath}" inside ${src}`);
  }
  js = js.split(logoRelativePath).join(logoDataUri);

  // Escape any literal </script occurrences inside JS strings safely
  js = js.replace(/<\/script/gi, '<\\/script');

  // Check if bundle needs type="module"
  scriptsToInline.push({ js, isModule: true });
  return '';
});

if (scriptsToInline.length === 0) {
  throw new Error('No compiled /assets/*.js script tag found in dist/index.html');
}

const inlineScriptsBlock = scriptsToInline
  .map(({ js, isModule }) =>
    isModule ? `<script type="module">\n${js}\n</script>` : `<script>\n${js}\n</script>`
  )
  .join('\n');

html = html.replace('</body>', () => `${inlineScriptsBlock}\n</body>`);

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(outputPath, html, 'utf8');

const stats = fs.statSync(outputPath);
console.log(
  `Exported standalone single-file HTML: ${path.relative(rootDir, outputPath)} (${(stats.size / 1024).toFixed(1)} KB)`
);
