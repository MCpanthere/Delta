# MassTrack — Installation Android & Rappels Automatisés

## Étape 1 : Héberger gratuitement en 2 minutes
1. Crée un dépôt gratuit sur **GitHub** (ou glisse simplement le dossier sur [app.netlify.com/drop](https://app.netlify.com/drop)).
2. Si tu utilises GitHub : va dans **Settings → Pages → Source : Deploy from a branch (`main`)**.
3. Récupère ton URL HTTPS (ex. `https://ton-pseudo.github.io/masstrack/`).

## Étape 2 : Installer l'application sur Android (ouverture en < 1 seconde)
1. Ouvre ton URL dans **Google Chrome** sur ton téléphone Android.
2. Appuie sur le menu **`⋮`** en haut à droite → **Ajouter à l'écran d'accueil** → **Installer**.
3. L'icône apparaît sur ton bureau Android : l'app se lance en plein écran et fonctionne **100 % hors-ligne**.

## Étape 3 : Configurer les rappels fiables (Lundi matin & Chaque soir)
Pour contourner la mise en veille des navigateurs sur Android et ouvrir directement la bonne action :
- **Option A (Google Agenda — Zéro appli supplémentaire) :**
  1. Crée un événement récurrent **chaque lundi à 08h00** intitulé *"Pesée du lundi"* et colle dans la description : `https://ton-url/?action=poids`.
  2. Crée un événement récurrent **tous les jours à 21h30** intitulé *"Bilan Nutrition & Séance"* avec le lien : `https://ton-url/?action=bilan`.
- **Option B (MacroDroid — Ouverture automatique au clic sur la notif) :**
  1. Déclencheur : *Jour/Heure* (Lundi 08h00 ou Tous les jours 21h30).
  2. Action : *Afficher une notification* qui, au clic, lance l'action *Ouvrir un site web* vers `?action=poids` ou `?action=bilan`.