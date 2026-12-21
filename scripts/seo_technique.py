# Passe SEO technique (idempotente). A relancer APRES generer_pages_seo.py.
import re, glob, os, json
from PIL import Image
ROOT = "public"
S = "Services des Lys"
T = {  # chemin -> (title, description)
 "": ("Services des Lys · Traiteur créole et français, Saint-Dizier", None),
 "carte": ("Carte et prix 2026 · Services des Lys, Saint-Dizier", None),
 "commander": ("Composer mon buffet · Services des Lys, Saint-Dizier", None),
 "buffet-froid-saint-dizier": ("Buffet froid livré à Saint-Dizier · Services des Lys", None),
 "buffet-reception-saint-dizier": ("Buffet de réception à Saint-Dizier · Services des Lys", None),
 "cocktail-dinatoire-saint-dizier": ("Cocktail dînatoire à Saint-Dizier · Services des Lys", None),
 "menu-creole-saint-dizier": ("Menu créole à Saint-Dizier · Services des Lys", None),
 "plats-chauds-livres-saint-dizier": ("Plats chauds livrés à Saint-Dizier · Services des Lys", None),
 "repas-entreprise-saint-dizier": ("Repas d'entreprise à Saint-Dizier · Services des Lys", None),
 "traiteur-agneau-paques-saint-dizier": ("Traiteur agneau de Pâques à Saint-Dizier · Services des Lys", None),
 "traiteur-anniversaire-saint-dizier": ("Traiteur anniversaire à Saint-Dizier · Services des Lys", None),
 "traiteur-association-saint-dizier": ("Traiteur association à Saint-Dizier · Services des Lys", None),
 "traiteur-avec-service-saint-dizier": ("Traiteur avec service à Saint-Dizier · Services des Lys", None),
 "traiteur-bapteme-communion-saint-dizier": ("Traiteur baptême, communion Saint-Dizier · Services des Lys", None),
 "traiteur-bar-le-duc": ("Traiteur à Bar-le-Duc · Services des Lys", None),
 "traiteur-brienne-le-chateau": ("Traiteur à Brienne-le-Château · Services des Lys", None),
 "traiteur-concert-festival-spectacle-saint-dizier": ("Traiteur concert, festival à Saint-Dizier · Services des Lys", None),
 "traiteur-confirmation-profession-de-foi-saint-dizier": ("Traiteur confirmation à Saint-Dizier · Services des Lys", None),
 "traiteur-evg-evjf-saint-dizier": ("Traiteur EVG et EVJF à Saint-Dizier · Services des Lys", None),
 "traiteur-fete-privee-saint-dizier": ("Traiteur fête privée à Saint-Dizier · Services des Lys", None),
 "traiteur-haute-marne": ("Traiteur en Haute-Marne · Services des Lys, Saint-Dizier", None),
 "traiteur-inauguration-saint-dizier": ("Traiteur inauguration à Saint-Dizier · Services des Lys", None),
 "traiteur-joinville": ("Traiteur à Joinville · Services des Lys", None),
 "traiteur-mariage-saint-dizier": ("Traiteur mariage à Saint-Dizier · Services des Lys", None),
 "traiteur-montier-en-der": ("Traiteur à Montier-en-Der · Services des Lys", None),
 "traiteur-repas-collaborateurs-saint-dizier": ("Repas de collaborateurs à Saint-Dizier · Services des Lys", None),
 "traiteur-repas-obseques-saint-dizier": ("Traiteur repas d'obsèques à Saint-Dizier · Services des Lys", None),
 "traiteur-seminaire-saint-dizier": ("Traiteur séminaire à Saint-Dizier · Services des Lys", None),
 "traiteur-vitry-le-francois": ("Traiteur à Vitry-le-François · Services des Lys", None),
}
DESC = json.load(open("scripts/seo_descriptions.json")) if os.path.exists("scripts/seo_descriptions.json") else {}
PHOTO = {"buffet": ("buffet-recadre.jpg", 1200, 505, "Planche de mini-sandwichs et amuse-bouches sur plateau en bois, préparés par Services des Lys, traiteur à {l}"),
         "cocktail": ("planche-blinis.jpg", 1200, 847, "Planche d'amuse-bouches préparée par Services des Lys, traiteur à {l}"),
         "creole": ("samoussas.jpg", 1040, 1100, "Samoussas maison de Services des Lys, traiteur créole à {l}")}
KIND = {"cocktail-dinatoire-saint-dizier":"cocktail","traiteur-inauguration-saint-dizier":"cocktail","traiteur-evg-evjf-saint-dizier":"cocktail",
        "traiteur-fete-privee-saint-dizier":"cocktail","traiteur-concert-festival-spectacle-saint-dizier":"cocktail","menu-creole-saint-dizier":"creole"}
VILLE = {"traiteur-bar-le-duc":"Bar-le-Duc","traiteur-brienne-le-chateau":"Brienne-le-Château","traiteur-joinville":"Joinville",
         "traiteur-montier-en-der":"Montier-en-Der","traiteur-vitry-le-francois":"Vitry-le-François","traiteur-haute-marne":"Saint-Dizier et en Haute-Marne"}
NOPHOTO = {"", "carte", "commander"}

# favicons
src = Image.open(f"{ROOT}/assets/img/monogramme-or.png").convert("RGBA")
w, h = src.size; side = max(w, h)
sq = Image.new("RGBA", (side, side), (0,0,0,0)); sq.paste(src, ((side-w)//2, (side-h)//2))
for n in (48, 192, 512): sq.resize((n, n), Image.LANCZOS).save(f"{ROOT}/assets/img/favicon-{n}.png")
ap = Image.new("RGBA", (180,180), (14,58,64,255)); m = sq.resize((140,140), Image.LANCZOS); ap.paste(m,(20,20),m); ap.convert("RGB").save(f"{ROOT}/assets/img/apple-touch-icon.png")
sq.resize((48,48), Image.LANCZOS).save(f"{ROOT}/favicon.ico", sizes=[(16,16),(32,32),(48,48)])

for f in glob.glob(f"{ROOT}/**/*.html", recursive=True):
    rel = os.path.relpath(f, ROOT); key = os.path.dirname(rel) if rel.endswith("index.html") else rel
    s = open(f, encoding="utf-8").read(); o = s
    pre = re.search(r'<link rel="icon" href="((?:\.\./)*)assets/img/', s)
    # favicons
    if pre and 'favicon-48.png' not in s:
        p = pre.group(1)
        s = re.sub(r'<link rel="icon" href="[^"]*monogramme-or\.png">',
          f'<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" type="image/png" sizes="48x48" href="/assets/img/favicon-48.png">\n<link rel="icon" type="image/png" sizes="192x192" href="/assets/img/favicon-192.png">\n<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">', s, count=1)
    if key in T:
        title, _ = T[key]; assert len(title) <= 60, (len(title), title)
        old = re.search(r"<title>(.*?)</title>", s).group(1)
        s = s.replace(old, title)  # title, og:title, JSON-LD name
        if key in DESC:
            od = re.search(r'name="description" content="([^"]*)"', s).group(1)
            s = s.replace(od, DESC[key]); s = s.replace(od.replace("&","&amp;"), DESC[key])
        # og image details
        if 'og:image:alt' not in s:
            s = re.sub(r'(<meta property="og:image" content="[^"]*">)', r'\1\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="Services des Lys, traiteur créole et français à Saint-Dizier">', s, count=1) if 'og:image:width' not in s else s.replace('<meta property="og:image:height" content="630">','<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="Services des Lys, traiteur créole et français à Saint-Dizier">',1)
        # logo alts
        s = re.sub(r'(<img[^>]*wordmark-couleur\.png"[^>]*alt=")Services des Lys, traiteur(")', r'\1Logo Services des Lys, traiteur à Saint-Dizier\2', s)
        s = re.sub(r'(<img[^>]*wordmark-couleur\.png"[^>]*alt=")Services des Lys(")', r'\1Services des Lys, traiteur à Saint-Dizier\2', s)
        # photo
        if key not in NOPHOTO and '<figure class="photo-page">' not in s:
            kind = KIND.get(key, "buffet"); fn, pw, ph, alt = PHOTO[kind]
            alt = alt.format(l=VILLE.get(key, "Saint-Dizier"))
            fig = f'  <figure class="photo-page"><img src="../assets/img/{fn}" alt="{alt}" width="{pw}" height="{ph}" loading="lazy" decoding="async"></figure>\n'
            s = re.sub(r'(<p class="chapeau">.*?</p>\n)', lambda m: m.group(1)+fig, s, count=1, flags=re.S)
    if s != o: open(f, "w", encoding="utf-8").write(s)

css = f"{ROOT}/assets/site.css"; c = open(css).read()
if ".photo-page" not in c:
    open(css, "a").write("\n.photo-page{margin:1.6rem 0}.photo-page img{width:100%;height:auto;max-height:380px;object-fit:cover;border-radius:6px}\n")
# generateur : garder titres/descriptions coherents
g = "scripts/generer_pages_seo.py"; gs = open(g).read()
print("ok")
