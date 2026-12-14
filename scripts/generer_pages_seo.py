#!/usr/bin/env python3
# Génère les pages "par événement" à partir de la page ville de Joinville (gabarit) et met à jour
# la navigation, le sitemap et llms.txt. À relancer après toute modification de ce fichier.
import re, json, os, datetime
RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public")
SITE = "https://servicesdeslys.fr"
AUJ = datetime.date.today().isoformat()
MENTION = "Prix toutes taxes comprises, valables pour 2026."
CTA = '<p>Composez votre devis sur <a href="../commander/">le configurateur</a> ou appelez le <a href="tel:+33683557740">06 83 55 77 40</a>. Je vérifie ma disponibilité et je vous recontacte rapidement.</p>'

def li(items): return '<ul class="offre">' + "".join('<li><svg class="ico" viewBox="0 0 24 24"><use href="#i-lys"/></svg> ' + i + "</li>" for i in items) + "</ul>"

PAGES = [
 dict(slug="traiteur-anniversaire-saint-dizier", nav="Anniversaire et repas de famille", surtitre="Particuliers",
  title="Traiteur anniversaire à Saint-Dizier · Repas de famille · Services des Lys",
  desc="Traiteur pour anniversaire et repas de famille à Saint-Dizier : planches apéro, buffet froid, plats chauds et menu créole. Devis gratuit en ligne.",
  h1="Traiteur anniversaire et repas de famille à Saint-Dizier",
  chapeau="Pour un anniversaire, un repas de famille ou une fête entre amis, je prépare le repas dans mon laboratoire de Saint-Dizier et je le livre ou je le sers sur place.",
  sections=[
   ("Une formule pour chaque taille de fête", "<p>Pour une petite tablée, une planche apéro de charcuteries et fromages sert de 4 à 6 personnes (19,50 €), de 8 à 10 personnes (34,50 €) ou de 12 à 15 personnes (49,50 €).</p><p>Pour un repas complet, le menu créole est à 20 € par personne à partir de 10 personnes, et le Buffet Élégance démarre à 17 € par personne.</p>"),
   ("Un exemple de budget", "<p>Pour 30 invités, un Buffet Élégance au format M revient à 510 € toutes taxes comprises, soit 17 € par personne, hors frais de déplacement. Vous pouvez ajouter un plat chaud pour 5 € de plus par personne.</p>"),
   ("Des plats pour tous les goûts", li(["Cuisine française : blanquette de veau, bœuf bourguignon, tartiflette, lasagne", "Spécialités créoles : carri poulet, colombo de poulet, rougail saucisse, accras", "Desserts maison : gâteau de patate douce, mousse au chocolat, crème brûlée"]) + "")],
  faq=[("Combien coûte un buffet d'anniversaire ?", "Le Buffet Élégance démarre à 17 € par personne, le menu créole est à 20 € par personne, à partir de 10 personnes. Le devis précise les frais de déplacement selon la distance."),
       ("Livrez-vous en dehors de Saint-Dizier ?", "Oui, je livre à Joinville, Bar-le-Duc, Vitry-le-François, Brienne-le-Château, Montier-en-Der et dans les communes alentour."),
       ("Pouvez-vous gérer les allergies ?", "La liste des allergènes de chaque plat est disponible sur simple demande. Indiquez-moi vos contraintes dans la demande de devis.")]),

 dict(slug="traiteur-bapteme-communion-saint-dizier", nav="Baptême et communion", surtitre="Particuliers",
  title="Traiteur baptême et communion à Saint-Dizier · Services des Lys",
  desc="Traiteur pour baptême et communion à Saint-Dizier et alentours : cocktail, buffet froid, plats chauds et desserts, livrés ou servis sur place. Devis gratuit.",
  h1="Traiteur baptême et communion à Saint-Dizier",
  chapeau="Pour un baptême ou une communion, je compose avec vous un repas qui se prépare sans stress : cocktail, buffet ou plat chaud, livré prêt à servir ou servi sur place.",
  sections=[
   ("Un repas en trois temps", li(["L'apéritif : plateaux d'amuse-bouches de 6, 12 ou 16 pièces (de 8,50 € à 20 €) ou amuse-bouches et verrines à la pièce", "Le repas : buffet froid avec magret de canard, saumon en bellevue ou rosbif, ou plat chaud comme la blanquette de veau ou le navarin d'agneau", "Le dessert : un dessert maison par personne à 3 €, plateau de fromages à 2,20 €"])),
   ("Livré chaud ou livré froid", "<p>Vous choisissez : le plat est livré chaud et prêt à servir, ou livré froid pour que vous le réchauffiez sur place. Pour garder les plats chauds à bonne température pendant la réception, je peux prêter du matériel de maintien au chaud, repris après la fête.</p>"),
   ("Vaisselle et service", "<p>Selon votre réception, je propose de la vaisselle jetable ou de la vaisselle en location. Un membre de l'équipe peut assurer le service du buffet et le débarrassage.</p>")],
  faq=[("Peut-on commander pour une trentaine d'invités ?", "Oui. Le menu créole, le Buffet Élégance et les plateaux-repas démarrent à partir de 10 personnes, sans limite haute. Le configurateur donne l'estimation en direct."),
       ("Qui sert le repas ?", "Vous pouvez choisir un buffet livré que vos invités se servent, ou ajouter un service du buffet et le débarrassage. L'option se coche sur la demande de devis."),
       ("Les prix sont-ils TTC ?", "Oui, tous les prix de la carte sont affichés toutes taxes comprises pour les particuliers, valables pour 2026.")]),

 dict(slug="cocktail-dinatoire-saint-dizier", nav="Cocktail et apéritif dînatoire", surtitre="Réceptions",
  title="Cocktail dînatoire et apéritif à Saint-Dizier · Services des Lys, traiteur",
  desc="Cocktail dînatoire à Saint-Dizier : amuse-bouches à 1,50 € la pièce, verrines à 2 €, planches apéro et accras. Livraison ou service sur place. Devis gratuit.",
  h1="Cocktail dînatoire et apéritif à Saint-Dizier",
  chapeau="Amuse-bouches, verrines, planches apéro et spécialités créoles pour un cocktail debout ou un apéritif qui tient lieu de repas.",
  sections=[
   ("Amuse-bouches à la pièce", "<p>L'amuse-bouche est à 1,50 € la pièce. Le choix va des canapés (foie gras, saumon, houmous) aux navettes (magret et chèvre, chorizo, jambon), en passant par les mini quiches, les mini pizzas, les brochettes et les wraps. Côté créole, il y a les accras et le boudin créole.</p>"),
   ("Verrines et plateaux", "<p>Les verrines sont à 2 € la pièce : crabe avocat, concombre et saumon fumé, artichaut et jambon cru, œuf mimosa, lentille au lard et d'autres. Les plateaux d'amuse-bouches de 6, 12 ou 16 pièces vont de 8,50 € à 20 €.</p>"),
   ("Combien en prévoir ?", "<p>Pour un cocktail dînatoire qui remplace le repas, comptez une dizaine de pièces par personne en mélangeant salé et verrines. Pour un apéritif avant un repas, quatre à six pièces suffisent. Le configurateur calcule l'estimation au fil de vos choix.</p>")],
  faq=[("Quel budget pour un cocktail ?", "À 1,50 € l'amuse-bouche et 2 € la verrine, dix pièces par personne se situent entre 15 € et 20 € environ, hors frais de déplacement."),
       ("Livrez-vous le cocktail prêt à servir ?", "Oui, livré à Saint-Dizier et dans les communes autour, ou servi sur place. Les frais de déplacement figurent sur le devis."),
       ("Proposez-vous des boissons ?", "Pas directement. Je travaille avec des partenaires pour les vins et boissons, les fleurs et la décoration, que vous pouvez cocher sur la demande.")]),

 dict(slug="buffet-froid-saint-dizier", nav="Buffet froid livré", surtitre="Réceptions",
  title="Buffet froid livré à Saint-Dizier · Services des Lys, traiteur",
  desc="Buffet froid à Saint-Dizier : crudités, salades composées, charcuterie, magret, saumon en bellevue, rosbif, fromages et desserts. Livré ou servi sur place.",
  h1="Buffet froid livré à Saint-Dizier",
  chapeau="Un buffet froid complet, du cocktail au dessert, préparé dans mon laboratoire de Saint-Dizier et livré à l'heure convenue.",
  sections=[
   ("Les entrées et salades", "<p>Crudités à 2 € les 200 g (achard de légumes, coleslaw, céleri rémoulade, carottes râpées), salades composées à 3 € les 250 g (océane, tahitienne, piémontaise, taboulé) et charcuterie à 3 € par personne (jambon sec, coppa, rosette, rillette, terrine).</p>"),
   ("Les pièces froides", li(["Magret de canard, saumon en bellevue, saumon fumé, rosbif : 9 € les 150 g par personne", "Gigot d'agneau, filet mignon, blanc de poulet rôti : 8 €", "Terrine de poisson, rôti de porc : 6 €"])),
   ("Fromages et desserts", "<p>Plateau de fromages à 2,20 € par personne (comté, brie, chèvre, munster, chaource et d'autres) et desserts à 3 € : crème brûlée, panna cotta, tarte aux pommes, île flottante, salade de fruits.</p>"),
   ("Le Buffet Élégance, clé en main", "<p>Si vous préférez une formule, le Buffet Élégance démarre à 17 € par personne (format M) et monte à 29,50 € (format L, avec plateau de fromages et dessert). À partir de 10 personnes.</p>")],
  faq=[("Quelle quantité de viande par personne ?", "Les pièces froides sont comptées 150 g par personne. Le configurateur ajuste les quantités à votre nombre d'invités."),
       ("Le buffet froid se réchauffe-t-il ?", "Non, il se sert tel quel. Pour du chaud, ajoutez un plat chaud à partir de 9 € par personne."),
       ("Livrez-vous à la maison ou en salle ?", "Dans les deux cas, à Saint-Dizier et dans les communes alentour. Précisez l'accès et les équipements disponibles (réfrigérateur, tables) sur la demande.")]),

 dict(slug="plats-chauds-livres-saint-dizier", nav="Plats chauds livrés", surtitre="Réceptions",
  title="Plats chauds livrés à Saint-Dizier · Choucroute, colombo, carri · Services des Lys",
  desc="Plats chauds livrés à Saint-Dizier dès 9 € par personne : choucroute, navarin, blanquette, carri poulet, colombo, lasagne. Maintien au chaud possible.",
  h1="Plats chauds livrés à Saint-Dizier",
  chapeau="Des plats mijotés maison, livrés chauds et prêts à servir pour vos repas de famille, de fête ou d'association.",
  sections=[
   ("La carte des plats chauds", "<p>Prix par personne :</p>" + li(["Choucroute garnie (knacks, saucisses fumées, palette et poitrine de porc) : 12,50 €", "Navarin d'agneau, blanquette de veau, langue de bœuf sauce piquante : 12 €", "Rougail saucisse avec riz et haricots rouges : 12 €", "Bœuf bourguignon, carri poulet, colombo de poulet : 11 €", "Chili con carne : 10 €", "Lasagne, tartiflette, hachis parmentier (400 g) : de 9 € à 10 €"])),
   ("Les garnitures", "<p>Gratin dauphinois, gratin de chouchou, purée, riz, pâtes, pommes de terre grenaille ou salade verte : 2 € les 150 g.</p>"),
   ("Garder le plat chaud", "<p>Je livre chaud et prêt à servir. Pour que le plat reste à bonne température pendant la réception, je peux prêter du matériel de maintien au chaud et venir le reprendre ensuite. Vous pouvez aussi opter pour une livraison froide à réchauffer sur place.</p>")],
  faq=[("Combien coûte un plat chaud par personne ?", "De 9 € pour une tartiflette à 12,50 € pour la choucroute garnie, plus 2 € de garniture. Prix TTC pour 2026."),
       ("Y a-t-il un minimum de convives ?", "Les formules (menu créole, Buffet Élégance, plateaux-repas) démarrent à 10 personnes. Pour les plats à la carte, indiquez votre nombre de convives sur le devis."),
       ("Les plats créoles sont-ils pimentés ?", "Le rougail saucisse est servi avec du riz et des haricots rouges. Précisez vos préférences sur la demande de devis.")]),

 dict(slug="traiteur-seminaire-saint-dizier", nav="Séminaire et réunion", surtitre="Professionnels",
  title="Traiteur séminaire et réunion à Saint-Dizier · Services des Lys",
  desc="Traiteur pour séminaire, réunion et formation à Saint-Dizier : plateaux-repas dès 13,50 €, buffets et cocktails livrés ou servis sur place. Devis gratuit.",
  h1="Traiteur séminaire et réunion à Saint-Dizier",
  chapeau="Un repas livré à l'heure pour vos séminaires, formations et réunions : plateaux-repas individuels ou buffet partagé.",
  sections=[
   ("Plateaux-repas individuels", "<p>Livrés à Saint-Dizier à partir de 10 plateaux, prêts à ouvrir :</p>" + li(["Confort, 18,50 € : entrée, plat, fromage, dessert et eau", "Essentiel, 15,50 € : entrée, plat et dessert", "Express, 13,50 € : plat et dessert"])),
   ("Un buffet partagé", "<p>Pour un séminaire plus long ou un déjeuner d'équipe, le Buffet Élégance se partage à table : dès 17 € par personne, à partir de 10 personnes, avec plat chaud en option pour 5 € de plus.</p>"),
   ("Facturation professionnelle", "<p>Pour les professionnels, le configurateur affiche les prix hors taxes. Indiquez votre effectif et votre date, je vérifie ma disponibilité et je vous envoie le devis.</p>")],
  faq=[("Livrez-vous les plateaux-repas hors de Saint-Dizier ?", "Les plateaux-repas livrés aux entreprises sont réservés à Saint-Dizier. Pour les communes alentour, le buffet est livré avec des frais de déplacement indiqués sur le devis."),
       ("À partir de combien de plateaux ?", "À partir de 10 plateaux-repas."),
       ("Les prix sont-ils HT ?", "Oui, le configurateur affiche les prix hors taxes pour les professionnels. Les prix de la carte sont TTC.")]),

 dict(slug="traiteur-inauguration-saint-dizier", nav="Inauguration et cocktail d'entreprise", surtitre="Professionnels",
  title="Traiteur inauguration et cocktail d'entreprise à Saint-Dizier · Services des Lys",
  desc="Traiteur pour inauguration, vœux et cocktail d'entreprise à Saint-Dizier : amuse-bouches, verrines, planches apéro, livrés ou servis sur place.",
  h1="Traiteur inauguration et cocktail d'entreprise à Saint-Dizier",
  chapeau="Une inauguration, une cérémonie de vœux ou un pot de départ se réussit avec un cocktail soigné, livré prêt à servir.",
  sections=[
   ("Un cocktail qui se voit", "<p>Amuse-bouches froids et chauds à 1,50 € la pièce, verrines à 2 €, planches apéro de 4 à 15 personnes (de 19,50 € à 49,50 €) et accras ou boudin créole pour une touche d'Outre-Mer.</p>"),
   ("Livré ou servi sur place", "<p>Je livre à Saint-Dizier et dans les communes alentour, ou je sers sur place avec un membre de l'équipe pour le service du buffet et le débarrassage. Installation du buffet, vaisselle jetable ou vaisselle en location, reprise du matériel : tout se règle sur la demande de devis.</p>"),
   ("Le détail d'un devis", "<p>Pour 50 invités avec 8 pièces chacun, comptez 400 pièces. Au tarif de 1,50 € l'amuse-bouche, cela donne 600 € toutes taxes comprises hors frais de déplacement. Le configurateur affiche l'estimation en direct.</p>")],
  faq=[("Pouvez-vous prévoir du personnel ?", "Oui, en option : service du buffet, ou service et débarrassage. Il se coche sur la demande de devis."),
       ("Fournissez-vous les boissons et la décoration ?", "Je travaille avec des partenaires pour les vins et boissons, les fleurs et la décoration. Cochez ce qui vous intéresse et je vous recontacte."),
       ("Délai pour réserver ?", "Je vérifie ma disponibilité dès la réception de votre demande. Plus la date est connue tôt, plus c'est simple.")]),

 dict(slug="traiteur-association-saint-dizier", nav="Associations et collectivités", surtitre="Associations et collectivités",
  title="Traiteur association, mairie et collectivité à Saint-Dizier · Services des Lys",
  desc="Traiteur pour fêtes d'association, mairies et collectivités autour de Saint-Dizier : buffets, plats chauds, cocktails. Devis gratuit en ligne.",
  h1="Traiteur pour associations et collectivités à Saint-Dizier",
  chapeau="Assemblée générale, repas de quartier, fête d'association ou cérémonie de la commune : je prépare le repas et je le livre.",
  sections=[
   ("Des repas pour de grandes tablées", "<p>Les plats chauds se commandent à la carte, de 9 € à 12,50 € par personne (choucroute, navarin, carri poulet, lasagne), avec des garnitures à 2 €. Les buffets partent de 17 € par personne à partir de 10 personnes.</p>"),
   ("Un cocktail pour l'assemblée générale", "<p>Planches apéro, plateaux d'amuse-bouches de 6 à 16 pièces et verrines pour accueillir les participants. Livraison ou service sur place.</p>"),
   ("Devis pour structures publiques", "<p>Pour une mairie, une communauté de communes ou une association, indiquez votre nombre de convives et votre date : je vous réponds avec un devis détaillé. Les frais de déplacement sont indiqués selon la distance.</p>")],
  faq=[("Établissez-vous des devis pour les collectivités ?", "Oui. Le configurateur envoie une demande que j'étudie, puis je vous adresse un devis détaillé."),
       ("Livrez-vous dans les communes autour de Saint-Dizier ?", "Oui, à Joinville, Montier-en-Der, Brienne-le-Château, Vitry-le-François, Bar-le-Duc et dans les communes proches."),
       ("Pouvez-vous servir sur place ?", "Oui, avec un membre de l'équipe pour le service du buffet et le débarrassage, en option.")]),

 dict(slug="traiteur-haute-marne", nav="Traiteur en Haute-Marne", surtitre="Zone de livraison",
  title="Traiteur en Haute-Marne et alentours · Services des Lys, Saint-Dizier",
  desc="Traiteur basé à Saint-Dizier (Haute-Marne) : livraison à Joinville, Montier-en-Der, Bar-le-Duc, Vitry-le-François et Brienne-le-Château. Cuisine française et créole.",
  h1="Traiteur en Haute-Marne et alentours",
  chapeau="Services des Lys prépare ses buffets, cocktails et plats chauds à Saint-Dizier et livre dans le nord de la Haute-Marne et les départements voisins.",
  sections=[
   ("Où je livre", "<p>Je livre dans un rayon autour de Saint-Dizier :</p>" + li(['<a href="../traiteur-joinville/">Joinville</a> et <a href="../traiteur-montier-en-der/">Montier-en-Der</a>, en Haute-Marne', '<a href="../traiteur-bar-le-duc/">Bar-le-Duc</a>, dans la Meuse', '<a href="../traiteur-vitry-le-francois/">Vitry-le-François</a>, dans la Marne', '<a href="../traiteur-brienne-le-chateau/">Brienne-le-Château</a>, dans l\'Aube']) + "<p>Les frais de déplacement dépendent de la distance et figurent sur le devis.</p>"),
   ("Une cuisine française et créole", "<p>La carte réunit des plats français (choucroute, blanquette, bœuf bourguignon, buffets froids) et des spécialités créoles (accras, carri poulet, colombo, rougail saucisse, gâteau de patate douce).</p>"),
   ("Pour qui", "<p>Particuliers pour anniversaires, baptêmes, communions et mariages. Professionnels et associations pour séminaires, inaugurations et fêtes. Découvrez les pages <a href=\"../traiteur-anniversaire-saint-dizier/\">anniversaire</a>, <a href=\"../traiteur-seminaire-saint-dizier/\">séminaire</a> et <a href=\"../traiteur-inauguration-saint-dizier/\">inauguration</a>.</p>")],
  faq=[("Où se trouve votre laboratoire ?", "À Saint-Dizier, en Haute-Marne. Je livre ensuite les réceptions dans les villes autour."),
       ("Livrez-vous jusqu'à Bar-le-Duc ou Vitry-le-François ?", "Oui. Bar-le-Duc, Vitry-le-François et Brienne-le-Château font partie de mes zones de livraison, avec des frais de déplacement selon la distance."),
       ("Comment obtenir un devis ?", "Sur le configurateur en ligne, par téléphone au 06 83 55 77 40 ou par e-mail à servicesdeslys@gmail.com.")]),
]


PAGES += [
 dict(slug="traiteur-evg-evjf-saint-dizier", nav="EVG et EVJF", surtitre="Fêtes entre amis",
  title="Traiteur EVG et EVJF à Saint-Dizier · Services des Lys",
  desc="Traiteur pour EVG et EVJF autour de Saint-Dizier : planches apéro, amuse-bouches, plats chauds livrés au gîte ou à la salle. Devis gratuit en ligne.",
  h1="Traiteur EVG et EVJF à Saint-Dizier",
  chapeau="Un week-end entre amis dans un gîte ou une salle : je livre l'apéro et le repas, vous profitez de la fête.",
  sections=[
   ("L'apéro qui lance la soirée", "<p>Les planches de charcuteries et fromages servent de 4 à 15 personnes : 49,50 € la planche pour 12 à 15 personnes. Les plateaux d'amuse-bouches de 6, 12 ou 16 pièces vont de 8,50 € à 20 €.</p>"),
   ("Le repas du groupe", li(["Chili con carne, lasagne, tartiflette ou hachis parmentier : de 9 € à 10 € par personne", "Carri poulet ou colombo de poulet : 11 € par personne", "Garnitures à 2 € les 150 g et dessert à 3 €"]) + "<p>Les plats sont livrés prêts à servir, sans cuisine à gérer pendant le week-end.</p>"),
   ("Livraison sur le lieu de la fête", "<p>Je livre à Saint-Dizier et dans les communes alentour, gîtes et salles compris. Indiquez l'adresse et l'heure sur la demande de devis, les frais de déplacement y figurent.</p>")],
  faq=[("À partir de combien de personnes ?", "Les formules démarrent à 10 personnes. Pour les planches apéro et les plats à la carte, indiquez simplement votre nombre de convives."),
       ("Livrez-vous dans un gîte à la campagne ?", "Oui, dans les communes autour de Saint-Dizier, avec des frais de déplacement selon la distance."),
       ("Peut-on commander seulement l'apéro ?", "Oui, planches apéro, amuse-bouches et verrines se commandent seuls.")]),

 dict(slug="traiteur-ramadan-aid-saint-dizier", nav="Ramadan et Aïd", surtitre="Fêtes religieuses",
  title="Traiteur Ramadan et Aïd à Saint-Dizier · Repas de fête · Services des Lys",
  desc="Traiteur pour repas de Ramadan (iftar) et d'Aïd à Saint-Dizier et alentours : plats chauds, agneau, volaille, buffet. Devis gratuit, vos exigences sur la demande.",
  h1="Traiteur Ramadan et Aïd à Saint-Dizier",
  chapeau="Pour un iftar en famille ou entre collègues, ou pour le repas de l'Aïd, je prépare des plats livrés à l'heure que vous indiquez.",
  sections=[
   ("Des plats à partager", li(["Volaille : carri poulet ou colombo de poulet, 11 € par personne", "Agneau : navarin d'agneau (12 €) ou gigot d'agneau en buffet froid (8 €)", "Poisson : saumon en bellevue ou saumon fumé en buffet froid, 9 €", "Garnitures à 2 € et desserts à 3 €"])),
   ("Livraison à l'heure de la rupture du jeûne", "<p>Indiquez l'heure souhaitée sur la demande de devis : je prévois la livraison pour que le repas arrive prêt à servir. Pour les grands groupes, le menu se compose à partir de 10 personnes.</p>"),
   ("Vos exigences alimentaires", "<p>Précisez sur la demande ce que votre repas doit respecter. Je vous réponds sur ce que je peux faire pour votre événement avant toute confirmation. La liste des allergènes de chaque plat est disponible sur simple demande.</p>")],
  faq=[("Pouvez-vous livrer pour l'heure de l'iftar ?", "Oui, je fixe l'heure de livraison avec vous au moment du devis."),
       ("Quels plats sans porc proposez-vous ?", "La volaille, l'agneau et le poisson de la carte : carri poulet, colombo, navarin d'agneau, gigot d'agneau, saumon en bellevue."),
       ("Faites-vous des repas pour une association ou une mosquée ?", "Oui, je fais des devis pour les associations. Indiquez le nombre de convives et la date.")]),

 dict(slug="traiteur-bar-mitsva-saint-dizier", nav="Bar-mitsva et fêtes familiales", surtitre="Fêtes familiales",
  title="Traiteur bar-mitsva à Saint-Dizier · Repas de fête · Services des Lys",
  desc="Traiteur pour bar-mitsva à Saint-Dizier et alentours : cocktail, buffet froid, plats chauds, desserts. Précisez vos exigences sur la demande de devis.",
  h1="Traiteur bar-mitsva à Saint-Dizier",
  chapeau="Pour une bar-mitsva ou une bat-mitsva, je compose avec vous le cocktail et le repas, livrés à votre salle ou à votre domicile.",
  sections=[
   ("Un repas en plusieurs temps", li(["Cocktail : amuse-bouches à 1,50 € la pièce, verrines à 2 €, planches apéro", "Repas : buffet froid (saumon en bellevue, rosbif, blanc de poulet rôti) ou plat chaud", "Fromages à 2,20 € et desserts à 3 € par personne"])),
   ("Vos exigences alimentaires", "<p>Si votre fête suit des règles alimentaires précises, indiquez-les sur la demande de devis. Je vous dis ensuite ce que je peux ou ne peux pas faire pour votre événement, avant toute confirmation.</p>"),
   ("Livraison et service", "<p>Je livre à Saint-Dizier et dans les communes alentour. Un service du buffet et un débarrassage peuvent être ajoutés en option.</p>")],
  faq=[("Pour combien d'invités ?", "Les formules démarrent à 10 personnes, sans limite haute. Le configurateur donne une estimation en direct."),
       ("Pouvez-vous respecter des règles alimentaires religieuses ?", "Indiquez-les sur la demande. Je vous réponds au cas par cas sur ce que je peux garantir."),
       ("Le prix inclut-il le service ?", "Non, le service du buffet et le débarrassage sont des options ajoutées au devis.")]),

 dict(slug="traiteur-confirmation-profession-de-foi-saint-dizier", nav="Confirmation et profession de foi", surtitre="Fêtes religieuses",
  title="Traiteur confirmation et profession de foi à Saint-Dizier · Services des Lys",
  desc="Traiteur pour confirmation, profession de foi et fête religieuse à Saint-Dizier : buffet, plats chauds, desserts, livrés ou servis sur place. Devis gratuit.",
  h1="Traiteur confirmation et profession de foi à Saint-Dizier",
  chapeau="Après la cérémonie, un repas de famille sans souci : je prépare et je livre, vous restez avec vos invités.",
  sections=[
   ("Des formules simples", li(["Buffet Élégance dès 17 € par personne (format M)", "Menu créole à 20 € par personne dès 10 personnes", "Plat chaud en remplacement des pièces froides : +5 € par personne sur le Buffet Élégance"])),
   ("Un plat chaud de saison", "<p>Blanquette de veau, bœuf bourguignon, navarin d'agneau (de 11 € à 12 €) ou tartiflette (9 €) : des plats qui se partagent bien autour d'une grande table.</p>"),
   ("Du dessert à la vaisselle", "<p>Desserts à 3 € par personne. Vaisselle jetable ou en location, installation du buffet et service sont des options à cocher sur la demande.</p>")],
  faq=[("Quelle formule choisir pour 20 invités ?", "Le Buffet Élégance en format M revient à 340 € pour 20 personnes, soit 17 € par personne, hors frais de déplacement."),
       ("Livrez-vous le dimanche ?", "Précisez la date sur la demande : je vérifie ma disponibilité et je vous réponds rapidement."),
       ("Peut-on ajouter un gâteau ?", "Les desserts de la carte sont à 3 € par personne. Précisez vos envies sur la demande.")]),

 dict(slug="traiteur-agneau-paques-saint-dizier", nav="Agneau de Pâques", surtitre="Fêtes de saison",
  title="Traiteur agneau de Pâques à Saint-Dizier · Gigot et navarin · Services des Lys",
  desc="Repas de Pâques à Saint-Dizier : gigot d'agneau en buffet froid à 8 €, navarin d'agneau à 12 € par personne, livrés. Devis gratuit en ligne.",
  h1="Traiteur agneau de Pâques à Saint-Dizier",
  chapeau="Pour le repas de Pâques, un plat d'agneau livré prêt à servir, avec les garnitures et le dessert.",
  sections=[
   ("L'agneau à la carte", li(["Navarin d'agneau : 12 € par personne, plat chaud", "Gigot d'agneau en buffet froid : 8 € les 150 g par personne"])),
   ("Pour accompagner", "<p>Garnitures à 2 € les 150 g (gratin dauphinois, pommes de terre grenaille, purée), fromages à 2,20 € et desserts à 3 € par personne.</p>"),
   ("Réserver tôt", "<p>Pâques est une période demandée. Indiquez votre date et votre nombre de convives sur le configurateur, je vérifie ma disponibilité et je vous recontacte.</p>")],
  faq=[("Quelle quantité d'agneau par personne ?", "Le buffet froid est calculé sur 150 g par personne. Le navarin est un plat complet."),
       ("Le gigot est-il livré chaud ?", "Le gigot d'agneau fait partie du buffet froid. Pour un plat chaud, choisissez le navarin d'agneau."),
       ("Combien de temps à l'avance commander ?", "Le plus tôt possible. Je confirme dès que j'ai vérifié mon planning.")]),

 dict(slug="traiteur-repas-obseques-saint-dizier", nav="Repas après obsèques", surtitre="Moments de deuil",
  title="Traiteur repas après obsèques à Saint-Dizier · Services des Lys",
  desc="Repas et collation après une cérémonie d'obsèques à Saint-Dizier et alentours : buffet froid, plats chauds, planches. Devis rapide.",
  h1="Traiteur repas après obsèques à Saint-Dizier",
  chapeau="Dans un moment difficile, je m'occupe du repas pour que la famille puisse rester ensemble. Je vous réponds rapidement.",
  sections=[
   ("Ce que je peux préparer", li(["Planches de charcuteries et fromages de 4 à 15 personnes, de 19,50 € à 49,50 €", "Buffet froid ou plat chaud à partir de 9 € par personne", "Café, boissons et vaisselle sur demande"])),
   ("Une demande simple", "<p>Appelez le <a href=\"tel:+33683557740\">06 83 55 77 40</a> ou envoyez la demande en ligne avec la date, l'heure, le lieu et le nombre de personnes. Je vous rappelle pour fixer les détails.</p>"),
   ("Livraison", "<p>Je livre à Saint-Dizier et dans les communes alentour, au lieu de votre choix. Les frais de déplacement figurent sur le devis.</p>")],
  faq=[("Pouvez-vous livrer en urgence ?", "Je vérifie ma disponibilité dès votre appel. Plus tôt je suis prévenu, mieux c'est."),
       ("Quel budget prévoir ?", "Une planche apéro dès 19,50 € pour 4 à 6 personnes, un plat chaud de 9 € à 12,50 € par personne."),
       ("Faut-il un nombre minimum de personnes ?", "Pas pour les planches et les plats à la carte. Les formules démarrent à 10 personnes.")]),

 dict(slug="traiteur-fete-privee-saint-dizier", nav="Pot de départ, retraite, divorce", surtitre="Fêtes privées",
  title="Traiteur pot de départ, retraite et fête entre amis à Saint-Dizier · Services des Lys",
  desc="Traiteur pour pot de départ, retraite, fête de divorce, crémaillère à Saint-Dizier et alentours : planches, amuse-bouches, plats chauds. Devis gratuit.",
  h1="Traiteur pour fêtes privées et pots à Saint-Dizier",
  chapeau="Pot de départ, retraite, crémaillère, fête de divorce ou simple envie de réunir vos proches : un repas livré, sans cuisine à gérer.",
  sections=[
   ("Pour une petite tablée", "<p>La planche apéro à 19,50 € sert de 4 à 6 personnes, celle à 34,50 € de 8 à 10 personnes. Les amuse-bouches sont à 1,50 € la pièce et les verrines à 2 €.</p>"),
   ("Pour un grand repas", "<p>Le menu créole est à 20 € par personne et le Buffet Élégance démarre à 17 €, à partir de 10 personnes. Les plats chauds vont de 9 € à 12,50 €.</p>"),
   ("Comment commander", "<p>Composez votre repas sur <a href=\"../commander/\">le configurateur</a>. Le prix s'ajuste en direct et la demande m'arrive par e-mail.</p>")],
  faq=[("Livrez-vous le soir ou le week-end ?", "Indiquez la date et l'heure sur la demande, je vérifie ma disponibilité."),
       ("Peut-on commander pour 8 personnes ?", "Oui, avec les planches apéro et les plats à la carte. Les formules démarrent à 10 personnes."),
       ("Livrez-vous à domicile ?", "Oui, à Saint-Dizier et dans les communes alentour.")]),

 dict(slug="traiteur-concert-festival-spectacle-saint-dizier", nav="Concert, festival, théâtre", surtitre="Événements culturels",
  title="Traiteur concert, festival et théâtre à Saint-Dizier · Loges et équipes · Services des Lys",
  desc="Traiteur pour concert, festival, pièce de théâtre et spectacle autour de Saint-Dizier : repas des artistes, des équipes et des bénévoles. Devis gratuit.",
  h1="Traiteur concert, festival et théâtre à Saint-Dizier",
  chapeau="Artistes, techniciens, bénévoles : un repas livré à l'heure, pour que votre équipe se concentre sur le spectacle.",
  sections=[
   ("Repas des loges et des équipes", li(["Plateaux-repas individuels, de 13,50 € à 18,50 €, livrés à Saint-Dizier dès 10 plateaux", "Buffet froid ou plats chauds pour les équipes, de 9 € à 12,50 € par personne", "Cocktail d'accueil : amuse-bouches à 1,50 € la pièce, verrines à 2 €"])),
   ("Livraison à l'heure du plateau", "<p>Indiquez le lieu, l'heure d'arrivée des équipes et le nombre de personnes sur la demande de devis. Je prévois la livraison en conséquence.</p>"),
   ("Avec ou sans service", "<p>Pour un cocktail ou un buffet partagé, un membre de l'équipe peut assurer le service sur place, en option.</p>")],
  faq=[("Livrez-vous sur le lieu du spectacle ?", "Oui, à Saint-Dizier et dans les communes alentour. Les plateaux-repas livrés sont réservés à Saint-Dizier."),
       ("Peut-on commander pour plusieurs jours ?", "Oui, précisez les dates et les effectifs de chaque repas dans la demande."),
       ("Faites-vous des devis pour les associations organisatrices ?", "Oui, avec un devis détaillé selon votre nombre de convives.")]),

 dict(slug="traiteur-repas-collaborateurs-saint-dizier", nav="Repas de collaborateurs", surtitre="Professionnels",
  title="Traiteur repas de collaborateurs et fin d'année à Saint-Dizier · Services des Lys",
  desc="Repas d'équipe, déjeuner de collaborateurs et repas de fin d'année en entreprise à Saint-Dizier : plateaux-repas, buffet, plats chauds. Devis gratuit.",
  h1="Traiteur repas de collaborateurs à Saint-Dizier",
  chapeau="Un déjeuner d'équipe, un repas de fin d'année ou un accueil de nouveaux collaborateurs : livré à votre entreprise, prêt à servir.",
  sections=[
   ("Plateaux-repas ou buffet", li(["Plateaux Confort (18,50 €), Essentiel (15,50 €) ou Express (13,50 €)", "Buffet Élégance dès 17 € par personne", "Plat chaud livré, de 9 € à 12,50 € par personne"]) + "<p>Les prix du configurateur sont affichés hors taxes pour les professionnels.</p>"),
   ("Un repas qui fait plaisir", "<p>Pour une fin d'année, le menu créole à 20 € par personne change des repas habituels, avec accras, carri ou colombo et gâteau de patate douce.</p>"),
   ("Devis pour votre entreprise", "<p>Indiquez l'effectif, la date et le lieu : je vous recontacte avec un devis.</p>")],
  faq=[("Livrez-vous les plateaux-repas dans toute la Haute-Marne ?", "Les plateaux-repas livrés sont réservés aux entreprises de Saint-Dizier. Le buffet est livré dans les communes alentour."),
       ("Établissez-vous une facture ?", "Oui, avec le devis et la facture détaillés pour votre comptabilité."),
       ("À partir de combien de personnes ?", "À partir de 10 personnes pour les formules et les plateaux-repas.")]),

 dict(slug="traiteur-avec-service-saint-dizier", nav="Traiteur avec service sur place", surtitre="Service",
  title="Traiteur avec service sur place à Saint-Dizier · Personnel et vaisselle · Services des Lys",
  desc="Traiteur avec service à Saint-Dizier : installation du buffet, personnel en salle, débarrassage, vaisselle et maintien au chaud. Devis gratuit en ligne.",
  h1="Traiteur avec service sur place à Saint-Dizier",
  chapeau="Vous voulez ne rien gérer le jour J : je prépare, j'installe et je sers, pour vos mariages, réceptions et événements d'entreprise.",
  sections=[
   ("Les options de service", li(["Installation du buffet", "Maintien au chaud des plats chauds", "Personnel de service, ou service et débarrassage", "Vaisselle jetable ou vaisselle en location", "Reprise du matériel après l'événement"])),
   ("Des extras par mes partenaires", "<p>Vins et boissons, fleurs et décoration se commandent avec le repas, via mes partenaires.</p>"),
   ("Le devis", "<p>Cochez les options qui vous intéressent sur <a href=\"../commander/\">le configurateur</a>. Le détail apparaît dans la demande et je vous rappelle pour affiner.</p>")],
  faq=[("Le service est-il compris dans le prix ?", "Non, c'est une option ajoutée au devis."),
       ("Servez-vous partout ?", "À Saint-Dizier et dans les communes alentour, avec des frais de déplacement selon la distance."),
       ("Peut-on prendre seulement la livraison ?", "Oui, la livraison simple reste possible, sans service sur place.")]),
]

modele = open(os.path.join(RACINE, "traiteur-joinville", "index.html"), encoding="utf-8").read()

def lien_prestations():
    base = [("menu-creole-saint-dizier", "Menu créole"), ("buffet-reception-saint-dizier", "Buffet de réception"), ("repas-entreprise-saint-dizier", "Repas d'entreprise"), ("traiteur-mariage-saint-dizier", "Traiteur mariage")]
    return base + [(p["slug"], p["nav"]) for p in PAGES]

def nav_prestations(prefixe):
    liens = " · ".join('<a href="%s%s/">%s</a>' % (prefixe, s, n) for s, n in lien_prestations())
    return '<nav class="zones prestations" aria-label="Nos prestations"><p class="surtitre">Nos prestations</p><p>' + liens + "</p></nav>"

def echapper(t): return t.replace("&", "&amp;").replace('"', "&quot;")

for p in PAGES:
    url = "%s/%s/" % (SITE, p["slug"])
    h = modele
    h = re.sub(r"<title>.*?</title>", "<title>" + p["title"] + "</title>", h, count=1)
    h = re.sub(r'(<meta name="description" content=")[^"]*(")', lambda m: m.group(1) + echapper(p["desc"]) + m.group(2), h, count=1)
    h = re.sub(r'(<link rel="canonical" href=")[^"]*(")', lambda m: m.group(1) + url + m.group(2), h, count=1)
    h = re.sub(r'(<meta property="og:title" content=")[^"]*(")', lambda m: m.group(1) + echapper(p["title"]) + m.group(2), h, count=1)
    h = re.sub(r'(<meta property="og:description" content=")[^"]*(")', lambda m: m.group(1) + echapper(p["desc"]) + m.group(2), h, count=1)
    h = re.sub(r'(<meta property="og:url" content=")[^"]*(")', lambda m: m.group(1) + url + m.group(2), h, count=1)
    graphe = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebPage", "@id": url + "#page", "name": p["title"], "url": url, "description": p["desc"], "about": {"@id": SITE + "/#entreprise"}, "inLanguage": "fr-FR", "isPartOf": {"@id": SITE + "/#site"}},
        {"@type": "Service", "name": p["h1"], "serviceType": "Traiteur", "provider": {"@id": SITE + "/#entreprise"}, "areaServed": [{"@type": "City", "name": v} for v in ["Saint-Dizier", "Joinville", "Montier-en-Der", "Bar-le-Duc", "Vitry-le-François", "Brienne-le-Château"]], "url": url},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in p["faq"]]},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Accueil", "item": SITE + "/"}, {"@type": "ListItem", "position": 2, "name": p["h1"], "item": url}]}]}
    h = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: '<script type="application/ld+json">' + json.dumps(graphe, ensure_ascii=False) + "</script>", h, count=1, flags=re.S)
    corps = '<main class="enveloppe ville">\n  <div class="titre-section" style="margin-top:2.4rem">\n    <p class="surtitre">%s · Services des Lys</p>\n    <h1>%s</h1>\n    <span class="filet"></span>\n  </div>\n  <p class="chapeau">%s</p>\n' % (p["surtitre"], p["h1"], p["chapeau"])
    for t, c in p["sections"]:
        corps += "  <section>\n    <h2>%s</h2>\n    %s\n  </section>\n" % (t, c)
    corps += "  <section>\n    <h2>Questions fréquentes</h2>\n" + "".join("    <h3>%s</h3>\n    <p>%s</p>\n" % (q, a) for q, a in p["faq"]) + "  </section>\n  <section>\n    <h2>Votre devis</h2>\n    " + CTA + "\n    <p>" + MENTION + "</p>\n  </section>\n</main>"
    h = re.sub(r'<main class="enveloppe ville">.*?</main>', lambda m: corps, h, count=1, flags=re.S)
    h = re.sub(r'<nav class="zones prestations".*?</nav>', lambda m: nav_prestations("../"), h, count=1, flags=re.S)
    h = h.replace(' aria-current="page"', "")
    os.makedirs(os.path.join(RACINE, p["slug"]), exist_ok=True)
    open(os.path.join(RACINE, p["slug"], "index.html"), "w", encoding="utf-8").write(h)

# navigation "Nos prestations" sur les pages existantes
existantes = ["index.html", "carte/index.html", "menu-creole-saint-dizier/index.html", "buffet-reception-saint-dizier/index.html", "repas-entreprise-saint-dizier/index.html", "traiteur-mariage-saint-dizier/index.html", "traiteur-bar-le-duc/index.html", "traiteur-vitry-le-francois/index.html", "traiteur-joinville/index.html", "traiteur-montier-en-der/index.html", "traiteur-brienne-le-chateau/index.html"]
for f in existantes:
    chemin = os.path.join(RACINE, f)
    t = open(chemin, encoding="utf-8").read()
    prefixe = "" if f == "index.html" else "../"
    t2, n = re.subn(r'<nav class="zones prestations".*?</nav>', lambda m: nav_prestations(prefixe), t, count=1, flags=re.S)
    if n: open(chemin, "w", encoding="utf-8").write(t2)

# sitemap
urls = ["/", "/carte/", "/commander/", "/menu-creole-saint-dizier/", "/buffet-reception-saint-dizier/", "/repas-entreprise-saint-dizier/", "/traiteur-mariage-saint-dizier/"] + ["/%s/" % p["slug"] for p in PAGES] + ["/traiteur-bar-le-duc/", "/traiteur-vitry-le-francois/", "/traiteur-joinville/", "/traiteur-montier-en-der/", "/traiteur-brienne-le-chateau/"]
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join("<url>\n<loc>%s%s</loc>\n<lastmod>%s</lastmod>\n</url>\n" % (SITE, u, AUJ) for u in urls) + "</urlset>\n"
open(os.path.join(RACINE, "sitemap.xml"), "w", encoding="utf-8").write(sm)
print(len(PAGES), "pages générées,", len(urls), "URL dans le sitemap")

# llms.txt
S = SITE + "/"
base = [("Carte complète","carte/"),("Composer un buffet et demander un devis","commander/"),("Menu créole, 20 € par personne dès 10 personnes","menu-creole-saint-dizier/"),("Buffet de réception, Buffet Élégance dès 17 €","buffet-reception-saint-dizier/"),("Repas d'entreprise, plateaux-repas dès 13,50 €","repas-entreprise-saint-dizier/"),("Mariage","traiteur-mariage-saint-dizier/")]
txt = "# Services des Lys\n\n> Traiteur créole et français basé à Saint-Dizier (Haute-Marne). Buffets, cocktails dînatoires, plats chauds, plateaux-repas et menu créole pour particuliers et professionnels. Livraison à Saint-Dizier, Joinville, Montier-en-Der, Bar-le-Duc, Vitry-le-François et Brienne-le-Château. Devis gratuit en ligne.\n\nContact : 06 83 55 77 40, 34 Grande Rue, 52100 Saint-Dizier. Prix TTC pour 2026.\n\n## Prestations et événements\n"
txt += "".join("- [%s](%s%s)\n" % (a, S, b) for a, b in base) + "".join("- [%s](%s%s/)\n" % (p["h1"], S, p["slug"]) for p in PAGES)
txt += "\n## Zones\n" + "".join("- [%s](%s%s/)\n" % (a, S, b) for a, b in [("Traiteur en Haute-Marne","traiteur-haute-marne"),("Joinville","traiteur-joinville"),("Montier-en-Der","traiteur-montier-en-der"),("Bar-le-Duc","traiteur-bar-le-duc"),("Vitry-le-François","traiteur-vitry-le-francois"),("Brienne-le-Château","traiteur-brienne-le-chateau")])
open(os.path.join(RACINE, "llms.txt"), "w", encoding="utf-8").write(txt)
