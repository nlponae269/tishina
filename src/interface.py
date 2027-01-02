"""Connect shared UI assets to the playable pages, including standalone chapters."""
from pathlib import Path

def install(root):
    pages = [p for p in root.glob('*.html') if p.name not in ('mac.html', 'world-editor.html', 'storage.html')]
    for p in pages + [root / 'garages/index.html']:
        if not p.exists():
            continue
        rel = '../' if p.parent != root else ''
        tag = f'<link rel="stylesheet" href="{rel}res/interface.css"><script defer src="{rel}res/interface.js"></script>'
        page = p.read_text(encoding='utf-8')
        if tag not in page:
            assert '</head>' in page, p
            p.write_text(page.replace('</head>', tag + '</head>', 1), encoding='utf-8')

if __name__ == '__main__':
    install(Path(__file__).resolve().parents[1])
