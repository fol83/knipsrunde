# Knipsrunde en français

Le manuel complet existe en [allemand](handbuch.md) et en [anglais](manual.md).

- **Pour commencer**
  - [Ce que fait Knipsrunde](#ueberblick)
  - [Première configuration](#einrichtung)
  - [Avant et après la fête](#ablauf)
- **Expliqué étape par étape**
  - [Configurer Knipsrunde](#tour-einrichtung)
  - [Planifier ta première fête](#tour-planen)
  - [Inviter des personnes](#tour-einladen)
  - [Gérer les images](#tour-bilder)
  - [Diaporama sur grand écran](#tour-fernseher)
  - [Défis à heure fixe](#tour-challenges)
  - [Une tablette comme photobooth](#tour-fotobox)
  - [Voyage avec journal](#tour-reise)
  - [Après la fête](#tour-danach)
  - [Se faire aider](#tour-team)
- **À propos du projet**
  - [Comment tout a commencé](#projekt)
  - [Ce qu’il faut savoir](#hinweise)
  - [Licences](#lizenzen)
- **Pour les invités**
  - [Participer](#gast-start)
  - [Tes images](#gast-bilder)
  - [Revenir plus tard](#gast-wieder)

## Pour commencer

<a name="ueberblick"></a>
### Ce que fait Knipsrunde
Les invités scannent un code QR, saisissent leur nom et prennent des photos. Toutes les images arrivent dans un album commun sur ton propre serveur et, si tu veux, en direct sur l’écran. Personne n’a besoin d’une application ni d’un compte.

L’espace d’administration existe en allemand et en anglais. Les visites guidées t’accompagnent en français.

<a name="einrichtung"></a>
### Première configuration
1. Ouvre `http://<IP-du-serveur>:8430/admin` sur ton réseau domestique et choisis un nom d’utilisateur et un mot de passe. Dans Home Assistant, ouvre Knipsrunde dans la barre latérale : tu es déjà connecté.
2. L’assistant t’explique le nom, l’accès, les passkeys, la protection et les textes légaux. Tu peux passer chaque étape.
3. Planifie ta première fête.

> Choisis le mot de passe avant de rendre Knipsrunde accessible depuis Internet. N’ouvre jamais le port 8430 sur ton routeur.

<a name="ablauf"></a>
### Avant et après la fête
- **Une semaine avant :** planifier la fête, régler l’accès, envoyer l’invitation.
- **La veille :** tester avec ton propre téléphone, connecter la télévision, imprimer les cartes.
- **Après :** valider les images en attente, créer le film, télécharger et sauvegarder les originaux.

## Expliqué étape par étape

<a name="tour-einrichtung"></a>
### Configurer Knipsrunde
1. L’assistant te guide à travers l’essentiel. Tu peux passer chaque étape et y revenir plus tard.
2. Ici, tu rends Knipsrunde accessible de partout. Sans cette étape, elle ne fonctionne que sur ton Wi-Fi.
3. Choisis un bon mot de passe. La barre en dessous montre s’il est facile à deviner.
4. Avec une passkey, tu te connectes avec ton visage ou ton empreinte. Knipsrunde a d’abord besoin d’une adresse Internet.
5. Toutes les images sont sur ton propre serveur. Sauvegarde régulièrement le dossier de données, si possible sur un second appareil.

<a name="tour-planen"></a>
### Planifier ta première fête
1. Ce bouton crée une fête. Le nom et la date suffisent, l’application choisit un style d’après le nom.
2. L’aperçu montre le nombre d’invités et d’images, et ce qui attend ta validation.
3. Tu fais aussi la fête ? Avec ce bouton, tu participes comme invité, sans code ni seconde connexion.
4. D’ici, tu accèdes à toutes les fonctions. Aucune n’est obligatoire, prendre des photos marche toujours.
5. Le point d’interrogation t’explique à tout moment la page où tu te trouves.

<a name="tour-einladen"></a>
### Inviter des personnes
1. Tes invités scannent ce code QR. Ils n’ont besoin ni d’application ni de compte.
2. Ce bouton ouvre un message prêt à envoyer avec la date et le lien, pour WhatsApp, e-mail et autres.
3. Si le lien arrive dans un grand groupe, choisis un mot de code. Seuls ceux qui le connaissent entrent.
4. Ici, tu crées la carte d’invitation. Tu peux l’envoyer ou l’imprimer, aussi pour la poser sur les tables.
5. Voici ce que voient tes invités. Essaie une fois avec ton propre téléphone avant la fête.

<a name="tour-bilder"></a>
### Gérer les images
1. Toutes les images arrivent ici. Touche une image pour la valider, la masquer, la supprimer ou l’imprimer.
2. Le filtre retient les images de nudité. Tu peux aussi faire attendre chaque image jusqu’à ton accord.
3. Ici, tu vois qui participe. Si tu retires quelqu’un, toutes ses images disparaissent aussi.
4. Limite l’espace si nécessaire, ou fais supprimer la fête automatiquement à une date précise.

<a name="tour-fernseher"></a>
### Diaporama sur grand écran
1. Ouvre l’adresse sur un téléviseur, un projecteur ou un moniteur avec navigateur et saisis ici le code affiché. Ou lance le diaporama sur un ordinateur portable et branche-le.
2. Tu trouves Chromecast, Apple TV et les télévisions AirPlay avec « Search for screens ». Associe Apple TV et AirPlay une fois avec un code PIN, ensuite « Send » suffit.
3. Commande l’écran depuis ton téléphone : pause, image suivante ou classement.
4. Règle ici la durée des images et ce qui s’affiche. L’écran l’applique aussitôt.

<a name="tour-challenges"></a>
### Défis à heure fixe
1. Les défis sont de petites missions photo avec des points. Crée les tiens ou prends un modèle.
2. Ici, tu trouves des idées avec un horaire, adaptées à l’occasion. Par exemple des photos du buffet à 22 h, avec compte à rebours et points bonus.
3. Quand un défi commence, l’écran l’affiche en grand jusqu’à la fin, puis montre le résultat. Règle ici la durée.

<a name="tour-fotobox"></a>
### Une tablette comme photobooth
1. Scanne le code avec la tablette. Elle devient un photobooth qui ne se ferme qu’avec le code PIN.
2. Ici, tu décides quels cadres et filtres tes invités peuvent choisir.
3. La caméra ne fonctionne qu’avec une adresse https. Fais une photo d’essai avant la fête et, si tu imprimes, un tirage d’essai.

<a name="tour-reise"></a>
### Voyage avec journal
1. Les voyages ont leur propre espace. Crée-en un ici et choisis le premier et le dernier jour.
2. Invite tous les voyageurs. Chacun ajoute jour après jour des images, des lieux et des notes, une carte montre l’itinéraire.
3. À la fin, vous avez un livre de voyage commun à enregistrer en PDF ou à imprimer.

<a name="tour-danach"></a>
### Après la fête
1. Der Bericht zeigt, wie die Feier lief: Höhepunkt, gemeinsame Momente und Auszeichnungen zum Vorlesen.
2. Une touche transforme toutes les images en film. Tes invités ne le voient que lorsque tu le publies.
3. Choisis les plus belles images et regarde le livre photo sous forme d’ébauche. Tu le fais imprimer où tu veux.
4. Pour finir, télécharge tous les originaux et garde-les à un second endroit.

<a name="tour-team"></a>
### Se faire aider
1. Invite ici une personne pour gérer cette fête avec toi. Le lien ne marche qu’une fois, et elle choisit elle-même son mot de passe.
2. Les admins d’une fête ne voient que celle-ci. Le serveur, l’imprimante et les autres fêtes te restent réservés.

## À propos du projet

<a name="projekt"></a>
### Comment tout a commencé
**C’est la veille de Noël, et j’ai une idée.** À chaque fête, on prend des photos, puis elles restent dispersées sur tous les téléphones. Et si les invités scannaient simplement un code QR et que les images apparaissaient aussitôt sur la télévision ? Sans boutique d’applications, sans compte et sans cloud étranger, sur son propre serveur à la maison.

Je n’ai pas écrit le code à la main. J’ai écrit à une IA. Voici ma première demande, corrigée et traduite :

> « Peux-tu me créer une application web où les invités prennent des photos et des vidéos avec leur smartphone (iOS et Android), qui sont ensuite réunies dans l’application ? L’administrateur peut régler un diaporama et le diffuser sur la télévision, par exemple avec AirPlay. Il peut planifier des événements, et les invités peuvent encore accéder aux images après coup. Il doit aussi être possible d’occuper un peu les invités avec des défis. »

Ensuite, j’ai essayé et demandé toujours plus. C’est ce qu’on appelle le vibe coding.

**Le projet sur GitHub :** code source, nouvelles versions, erreurs et idées à signaler : https://github.com/fol83/knipsrunde

<a name="hinweise"></a>
### Ce qu’il faut savoir
- **Projet privé :** c’est un loisir. Il n’y a ni entreprise, ni service client, ni mises à jour promises.
- **Écrit par une IA :** la plus grande partie du code, des textes et des traductions vient d’une IA. L’application est testée, mais personne d’indépendant n’a vérifié sa sécurité.
- **Sans garantie :** tu l’utilises sous ta propre responsabilité, sauf si la loi en dispose autrement. Sauvegarde tes images et teste tout avant la fête.
- **Gratuit :** pas de publicité, et rien n’est transmis au développeur.

<a name="lizenzen"></a>
### Licences
Knipsrunde est un logiciel libre sous GNU AGPL-3.0. Tu peux l’utiliser, le modifier et le partager. Si tu proposes une version modifiée sur un réseau, tu dois en donner le code source à ses utilisateurs.

Les composants d’autres auteurs gardent leurs propres licences. La liste complète se trouve à l’adresse de ta Knipsrunde, avec `/ueber` à la fin.

## Pour les invités

<a name="gast-start"></a>
### Participer
1. Scanne le code QR de l’invitation ou ouvre le lien.
2. Saisis ton nom et, si nécessaire, le mot de code.
3. Prends des photos dans l’application ou choisis-en dans ta galerie.

**Une seule main libre ?** Touche le bouton de l’appareil photo et choisis Gauche ou Droite sous « Boutons pour le pouce ». Avec « Centre », le bouton de l’appareil photo est au milieu de la barre. Ce réglage est aussi dans le menu et ne vaut que pour ton téléphone tenu à la verticale.

**Notifications ?** La première fois, l’application demande si elle peut te prévenir des défis et de la fête. Tu peux changer cela à tout moment dans le menu. Sur iPhone, la page doit d’abord être sur l’écran d’accueil.

**La page ne s’ouvre pas ?** Demande le Wi-Fi de la fête et coupe un instant les données mobiles.

<p>
<a href="../public/hilfe/bilder/en/g-mitmachen.webp"><img src="../public/hilfe/bilder/en/g-mitmachen.webp" alt="Rejoindre avec nom et mot de code" title="Rejoindre avec nom et mot de code" width="230"></a>
<a href="../public/hilfe/bilder/en/g-galerie.webp"><img src="../public/hilfe/bilder/en/g-galerie.webp" alt="La galerie commune" title="La galerie commune" width="230"></a>
<a href="../public/hilfe/bilder/en/g-daumen.webp"><img src="../public/hilfe/bilder/en/g-daumen.webp" alt="Boutons pour le pouce gauche" title="Boutons pour le pouce gauche" width="230"></a>
<a href="../public/hilfe/bilder/en/g-teilen.webp"><img src="../public/hilfe/bilder/en/g-teilen.webp" alt="Ajouter un texte et partager" title="Ajouter un texte et partager" width="230"></a>
</p>


<a name="gast-bilder"></a>
### Tes images
Ne photographie que des personnes d’accord, et demande aux parents pour les enfants. Tous les invités voient tes images une fois validées, aussi sur l’écran. Tu peux supprimer tes propres images à tout moment dans la grande vue.

**Données mobiles :** sans Wi-Fi, l’application t’avertit et demande ton accord avant un envoi de plus de 50 Mo.

Tu es sur une image et tu ne le souhaites pas ? Dis-le directement ou demande à l’hôte de la supprimer.

<a name="gast-wieder"></a>
### Revenir plus tard
**Une autre langue ?** L’application suit ton appareil. Tu peux en choisir une autre dans le menu, à l’inscription et en haut de l’aide.

Sur le même téléphone, le lien suffit. Ajoute la page à l’écran d’accueil depuis le menu : elle s’ouvre alors comme une application. Pour un autre appareil, le menu contient ton lien personnel. Ne le partage pas.
