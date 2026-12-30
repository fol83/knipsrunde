# Pour commencer

## [ueberblick] Ce que fait Knipsrunde
Les invités scannent un code QR, saisissent leur nom et prennent des photos. Toutes les images arrivent dans un album commun sur ton propre serveur et, si tu veux, en direct sur l’écran. Personne n’a besoin d’une application ni d’un compte.

L’espace d’administration existe en allemand et en anglais. Les visites guidées t’accompagnent en français.

## [einrichtung] Première configuration
1. Ouvre `http://<IP-du-serveur>:8430/admin` sur ton réseau domestique et choisis un nom d’utilisateur et un mot de passe. Dans Home Assistant, ouvre Knipsrunde dans la barre latérale : tu es déjà connecté.
2. L’assistant t’explique le nom, l’accès, les passkeys, la protection et les textes légaux. Tu peux passer chaque étape.
3. Planifie ta première fête.

> Choisis le mot de passe avant de rendre Knipsrunde accessible depuis Internet. N’ouvre jamais le port 8430 sur ton routeur.

## [ablauf] Avant et après la fête
- **Une semaine avant :** planifier la fête, régler l’accès, envoyer l’invitation.
- **La veille :** tester avec ton propre téléphone, connecter la télévision, imprimer les cartes.
- **Après :** valider les images en attente, créer le film, télécharger et sauvegarder les originaux.

# À propos du projet

## [projekt] Comment tout a commencé
**C’est la veille de Noël, et j’ai une idée.** À chaque fête, on prend des photos, puis elles restent dispersées sur tous les téléphones. Et si les invités scannaient simplement un code QR et que les images apparaissaient aussitôt sur la télévision ? Sans boutique d’applications, sans compte et sans cloud étranger, sur son propre serveur à la maison.

Je n’ai pas écrit le code à la main. J’ai écrit à une IA. Voici ma première demande, corrigée et traduite :

> « Peux-tu me créer une application web où les invités prennent des photos et des vidéos avec leur smartphone (iOS et Android), qui sont ensuite réunies dans l’application ? L’administrateur peut régler un diaporama et le diffuser sur la télévision, par exemple avec AirPlay. Il peut planifier des événements, et les invités peuvent encore accéder aux images après coup. Il doit aussi être possible d’occuper un peu les invités avec des défis. »

Ensuite, j’ai essayé et demandé toujours plus. C’est ce qu’on appelle le vibe coding.

**Le projet sur GitHub :** code source, nouvelles versions, erreurs et idées à signaler : https://github.com/fol83/knipsrunde

## [hinweise] Ce qu’il faut savoir
- **Projet privé :** c’est un loisir. Il n’y a ni entreprise, ni service client, ni mises à jour promises.
- **Écrit par une IA :** la plus grande partie du code, des textes et des traductions vient d’une IA. L’application est testée, mais personne d’indépendant n’a vérifié sa sécurité.
- **Sans garantie :** tu l’utilises sous ta propre responsabilité, sauf si la loi en dispose autrement. Sauvegarde tes images et teste tout avant la fête.
- **Gratuit :** pas de publicité, et rien n’est transmis au développeur.

## [lizenzen] Licences
Knipsrunde est un logiciel libre sous GNU AGPL-3.0. Tu peux l’utiliser, le modifier et le partager. Si tu proposes une version modifiée sur un réseau, tu dois en donner le code source à ses utilisateurs.

Les composants d’autres auteurs gardent leurs propres licences. La liste complète se trouve à l’adresse de ta Knipsrunde, avec `/ueber` à la fin.

# Pour les invités

## [gast-start] Participer
1. Scanne le code QR de l’invitation ou ouvre le lien.
2. Saisis ton nom et, si nécessaire, le mot de code.
3. Prends des photos dans l’application ou choisis-en dans ta galerie.

**Une seule main libre ?** Touche le bouton de l’appareil photo et choisis Gauche ou Droite sous « Boutons pour le pouce ». Avec « Centre », le bouton de l’appareil photo est au milieu de la barre. Ce réglage est aussi dans le menu et ne vaut que pour ton téléphone tenu à la verticale.

**Notifications ?** La première fois, l’application demande si elle peut te prévenir des défis et de la fête. Tu peux changer cela à tout moment dans le menu. Sur iPhone, la page doit d’abord être sur l’écran d’accueil.

**La page ne s’ouvre pas ?** Demande le Wi-Fi de la fête et coupe un instant les données mobiles.

![Rejoindre avec nom et mot de code](bilder/en/g-mitmachen.webp)
![La galerie commune](bilder/en/g-galerie.webp)
![Boutons pour le pouce gauche](bilder/en/g-daumen.webp)
![Ajouter un texte et partager](bilder/en/g-teilen.webp)

## [gast-bilder] Tes images
Ne photographie que des personnes d’accord, et demande aux parents pour les enfants. Tous les invités voient tes images une fois validées, aussi sur l’écran. Tu peux supprimer tes propres images à tout moment dans la grande vue.

**Données mobiles :** sans Wi-Fi, l’application t’avertit et demande ton accord avant un envoi de plus de 50 Mo.

Tu es sur une image et tu ne le souhaites pas ? Dis-le directement ou demande à l’hôte de la supprimer.

## [gast-wieder] Revenir plus tard
**Une autre langue ?** L’application suit ton appareil. Tu peux en choisir une autre dans le menu, à l’inscription et en haut de l’aide.

Sur le même téléphone, le lien suffit. Ajoute la page à l’écran d’accueil depuis le menu : elle s’ouvre alors comme une application. Pour un autre appareil, le menu contient ton lien personnel. Ne le partage pas.
