# RGIS Tutorat
PWA autonome pour le suivi des superviseurs. Aucun serveur de données : les informations nominatives restent dans le stockage local du navigateur. Ne pas inclure d'évaluations réelles dans ce dépôt public.
## Publication
GitHub Pages : Settings > Pages > Deploy from a branch > main > / (root).
Sur iPhone : ouvrir le site publié dans Safari, utiliser Partager > Sur l'écran d'accueil, et activer Ouvrir comme app web si proposé. Ouvrir l'application une fois en ligne pour mettre les fichiers en cache. Tester ensuite en mode avion.
## Utilisation
Créer une évaluation, renseigner les informations, les 23 contrôles et 8 notes, puis signer à deux et exporter le PDF.
Les commentaires rouge et orange sont obligatoires. La checklist est séparée de la note.
Les données restent normalement après fermeture/redémarrage ; elles peuvent être perdues si iOS purge le stockage, si les données du site sont effacées ou si l'application est supprimée.
## Maintenance
Modifier la version du cache dans sw.js à chaque déploiement qui change les fichiers. Ne pas modifier la clé de stockage sans migration.
