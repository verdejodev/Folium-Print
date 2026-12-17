import { cp, readdir, rename } from 'node:fs/promises';

// Reserve / for Next and keep the Vite shell for the app's history routes.
await rename('dist/index.html', 'dist/editor-shell.html');
for (const file of await readdir('landing-next/out')) {
  await cp(`landing-next/out/${file}`, `dist/${file}`, {
    recursive: true,
    force: false,
    errorOnExist: true,
  });
}
