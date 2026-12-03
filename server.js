import express from 'express';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  ALLOWED_ROOT_FILES,
  ALLOWED_STATIC_DIRS,
  getMimeOverride,
  isSpaRoute,
  normalizeUrlPath,
} from './server-utils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(rootDir = __dirname) {
  const app = express();
  app.disable('x-powered-by');

  const staticOptions = {
    dotfiles: 'ignore',
    etag: true,
    setHeaders(res, filePath) {
      const mime = getMimeOverride(filePath);
      if (mime) {
        res.setHeader('Content-Type', mime);
      }
      if (/\.(?:html|js|css)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'no-store');
      }
    },
  };

  for (const dir of ALLOWED_STATIC_DIRS) {
    app.use(dir, express.static(path.join(rootDir, dir.slice(1)), staticOptions));
  }

  app.use((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(405).send('Method Not Allowed');
      return;
    }

    const normalized = normalizeUrlPath(req.path);
    if (!normalized) {
      res.status(400).send('Bad Request');
      return;
    }

    if (ALLOWED_ROOT_FILES.has(normalized)) {
      const filePath = path.join(rootDir, normalized.slice(1));
      const mime = getMimeOverride(filePath);
      if (mime) {
        res.setHeader('Content-Type', mime);
      }
      res.sendFile(filePath);
      return;
    }

    if (isSpaRoute(normalized)) {
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(path.join(rootDir, 'index.html'));
      return;
    }

    res.status(404).send('Not Found');
  });

  return app;
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const port = Number(process.env.PORT) || 3000;
  const host = '0.0.0.0';
  const app = createApp();
  app.listen(port, host, () => {
    console.log(`Server listening on http://${host}:${port}`);
  });
}
