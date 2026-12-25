# Patapatte

Un petit animal qui suit ta souris, donne des coups de patte quand tu cliques et s'endort quand tu t'arrêtes.

![L'atelier Patapatte](apercu.png)

32 animaux prêts à l'emploi, 14 espèces, 8 motifs, 12 accessoires, 4 effets, 8 traînées et des couleurs libres. Tout est dessiné, animé et sonorisé par le code : aucune dépendance.

## Essayer

Télécharge le dépôt et ouvre `index.html` dans un navigateur.

## Appli Mac

L'animal vit par-dessus toutes tes fenêtres. Il faut macOS 13 ou plus récent et les outils Xcode (`xcode-select --install`).

```bash
./mac/construire.sh
open Patapatte.app
```

Tout se règle depuis l'icône de patte dans la barre des menus. Pour y mettre un animal composé dans l'atelier : « Copier le lien », puis « Coller un compagnon de l'atelier ». La flèche de la souris est remplacée par un point ; décoche « Un point à la place de la flèche » pour la retrouver.

Le masquage de la flèche passe par une fonction privée de macOS : il peut cesser de marcher après une mise à jour du système.

## Sur ton site

Copie `moteur.js`, puis ajoute :

```html
<script src="moteur.js" data-compagnon="CODE"></script>
```

`CODE` est ce qui suit le `#` dans le lien copié depuis l'atelier.

## Ajouter un animal

Dans `moteur.js` : une ligne dans `VARIANTES` pour des couleurs et un motif, une ligne dans `ESPECES` pour une nouvelle silhouette. Les propositions sont les bienvenues.

## Inspiration

L'idée vient de [Cat cursor](https://www.catcursor.space/), de Bitan. Patapatte est un projet indépendant, sans lien avec lui : son code, ses dessins et ses animations sont originaux.

## Licence

[MIT](LICENSE)
