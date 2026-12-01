# Make the game's service-worker path relative to the Pages folder instead of the domain root.
import glob

OLD = 'Ff="/",by=`${Ff}game-sw.js`'
NEW = 'Ff=new URL("./",document.baseURI).pathname,by=Ff+"game-sw.js"'

for path in glob.glob("site/assets/*.js"):
    text = open(path, encoding="utf-8").read()
    if OLD in text:
        open(path, "w", encoding="utf-8").write(text.replace(OLD, NEW))
        print("patched service worker path in", path)
