const fs = require('fs-extra');
const path = require('path');
const archiver = require('archiver');

async function zipDirectory(sourceDir, outPath) {
    const archive = archiver('zip', { zlib: { level: 9 } });
    const stream = fs.createWriteStream(outPath);

    return new Promise((resolve, reject) => {
        archive
            .directory(sourceDir, false)
            .on('error', err => reject(err))
            .pipe(stream);

        stream.on('close', () => resolve());
        archive.finalize();
    });
}

async function build() {
    const srcDir = path.join(__dirname, 'src');
    const distDir = path.join(__dirname, 'dist');
    const chromeDir = path.join(distDir, 'chrome');
    const firefoxDir = path.join(distDir, 'firefox');

    // Clean dist
    await fs.remove(distDir);

    // Create directories
    await fs.ensureDir(chromeDir);
    await fs.ensureDir(firefoxDir);

    // Copy everything from src to both (Directly, no /src subfolder)
    await fs.copy(srcDir, chromeDir);
    await fs.copy(srcDir, firefoxDir);

    // Firefox specific: use the firefox manifest
    const firefoxManifestPath = path.join(firefoxDir, 'manifest-firefox.json');
    if (await fs.pathExists(firefoxManifestPath)) {
        await fs.move(firefoxManifestPath, path.join(firefoxDir, 'manifest.json'), { overwrite: true });
    }

    // Clean up unnecessary files
    await fs.remove(path.join(chromeDir, 'manifest-firefox.json'));

    console.log('Files prepared. Creating ZIP archives...');

    // Create ZIP files
    await zipDirectory(chromeDir, path.join(distDir, 'chrome.zip'));
    await zipDirectory(firefoxDir, path.join(distDir, 'firefox.zip'));

    console.log('Build complete!');
    console.log('Versions ready in dist/chrome and dist/firefox');
    console.log('ZIP archives ready: dist/chrome.zip and dist/firefox.zip');
}

build().catch(err => console.error(err));

