# Make the game's runtime paths relative to the Pages folder instead of the domain root.
import glob

PATCHES = [
    # Service worker registration path.
    ('Ff="/",by=`${Ff}game-sw.js`', 'Ff=new URL("./",document.baseURI).pathname,by=Ff+"game-sw.js"'),
    # Vite preload helper: dependency names like "assets/x.js" were prefixed with "/".
    ('Gj=function(r){return"/"+r}', 'Gj=function(r){return"./"+r}'),
]

for path in glob.glob("site/assets/*.js"):
    text = open(path, encoding="utf-8").read()
    changed = False
    for old, new in PATCHES:
        if old in text:
            text = text.replace(old, new)
            changed = True
    if changed:
        open(path, "w", encoding="utf-8").write(text)
        print("patched", path)
