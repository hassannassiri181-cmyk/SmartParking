# SmartParking

[![Lancer SmartParking](https://img.shields.io/badge/Lancer_SmartParking-FFB31A?style=for-the-badge&logo=googlechrome&logoColor=black)](https://smartparking-casa.sheerbrioche16.chatgpt.site)

[Ouvrir la démonstration en ligne](https://smartparking-casa.sheerbrioche16.chatgpt.site) sur téléphone ou ordinateur, sans installation. Cliquez sur **Trouver une place** pour consulter les parkings simulés de Casablanca, Rabat et Marrakech. La réservation demande une connexion avec ChatGPT.

La démonstration Web possède sa propre base de données. Pour tester les threads Java, les sockets TCP et UDP et le client RMI, utilisez le projet local décrit ci-dessous.

Projet pédagogique de programmation réseau et multithreading, 2026–2027. La version de démonstration s’exécute sur un PC. Trois parkings fictifs représentent Casablanca, Rabat et Marrakech. La base H2 enregistre les réservations et le journal dans data/. L’interface React compilée se trouve dans le JAR.

## Démarrage sous Windows

1. Extraire tout le ZIP dans un dossier accessible en écriture, par exemple C:\SmartParking. Ouvrir le dossier contenant Demarrer.cmd.
2. Dans PowerShell, saisir `java -version`. Utiliser Java 21 ou supérieur. Si nécessaire, Installer.cmd propose le JDK 21 via winget. Après installation, rouvrir le terminal. Si plusieurs versions coexistent, vérifier `where.exe java`.
3. Double-cliquer sur Demarrer.cmd. Garder la fenêtre ouverte et accéder à http://127.0.0.1:8080 si le navigateur ne s’ouvre pas. Dans un terminal, la commande équivalente est `java -jar target/SmartParking.jar demo`.
4. Se connecter avec admin / admin2026. Les autres comptes sont hassan / hassan2026 et sara / sara2026. Les mots de passe de démonstration sont modifiables avant lancement via PARK_ADMIN, PARK_HASSAN et PARK_SARA dans l’environnement du processus. Ne jamais publier de secrets dans Git.
5. Fermer le serveur avec Ctrl+C. Un seul serveur à la fois. Conserver les mêmes identifiants, villes et capacités lorsque des réservations existent.

## Utilisation

Choisir une ville ou saisir P01. Vert signifie libre, bleu indique un véhicule et jaune une réservation. Choisir une place verte puis Réserver. Dans Réservations, annuler ou confirmer l’arrivée et ensuite libérer. Seul le propriétaire ou l’administrateur peut agir. Tous les comptes voient les derniers événements sans le nom des propriétaires. Dans Journal, admin règle le seuil de 1 à 100 et exporte tout l’historique. Le seuil modifié en ligne vaut jusqu’au redémarrage. Pour un changement durable, éditer threshold dans parking.properties.

## Démonstration réseau

Avec Demarrer.cmd ouvert, lancer Tester-RMI.cmd. Le client lit les disponibilités du registre local. Ouvrir Agent-Fes.cmd une seule fois. P04 apparaît dans le navigateur. Arrêter uniquement cet agent avec Ctrl+C, attendre environ 10 secondes puis le relancer. Le journal doit montrer la panne et la reprise.

Pour isoler tous les processus, arrêter le mode demo et ouvrir un terminal distinct par ligne dans le dossier du projet.

```powershell
java -jar target/SmartParking.jar server
java -jar target/SmartParking.jar agent P01 Casablanca 24
java -jar target/SmartParking.jar agent P02 Rabat 18
java -jar target/SmartParking.jar agent P03 Marrakech 30
java -jar target/SmartParking.jar rmi
```

Un identifiant par agent. Le fichier parking.properties est lu dans le dossier de lancement. Les ports par défaut sont HTTP 8080, UDP 9100, TCP 9101, registre RMI 1099 et service 1100. Dans un laboratoire isolé uniquement, on peut utiliser le mode server et fixer bind à l’adresse LAN du serveur, puis host à cette même adresse sur chaque agent distant. Conserver le client RMI et le navigateur sur le PC serveur. Les sockets des agents ne sont ni authentifiés ni chiffrés. Ne pas exposer les ports à Internet.

## Compilation et Eclipse

Le ZIP contient target/SmartParking.jar. Git ignore target/. Après clonage, installer un JDK 21 et Maven 3.9, puis lancer Construire.cmd ou `mvn clean package` à la racine. Sous Eclipse, choisir File > Import > Maven > Existing Maven Projects, sélectionner le dossier contenant pom.xml puis Finish. Lancer ma.parking.Main en Java Application avec le dossier du projet comme répertoire de travail. Sans argument, Main choisit demo.

Après modification de web/app.tsx ou web/style.css, installer Node.js 22 avec npm puis lancer `Construire.cmd web`. Équivalent manuel dans web, exécuter `npm ci` puis `npm run build`, revenir à la racine et exécuter `mvn clean package`. Le code React recompilé va dans src/main/resources/static. Le serveur sert la page et l’API sur le même port.

## Profil MySQL facultatif

Utiliser une instance MySQL 8 locale. Créer une base vide et un compte spécifique. Remplacer le mot de passe d’exemple.

```sql
CREATE DATABASE smartparking CHARACTER SET utf8mb4;
CREATE USER 'parking'@'localhost' IDENTIFIED BY 'REMPLACER_PAR_UN_SECRET';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE ON smartparking.* TO 'parking'@'localhost';
```

Dans PowerShell à la racine, après arrêt du mode H2, saisir les commandes suivantes. La saisie du mot de passe se fait dans une boîte de dialogue.

```powershell
$env:PARK_DB_USER='parking'
$env:PARK_DB_PASSWORD=(Get-Credential -UserName parking -Message 'MySQL').GetNetworkCredential().Password
java -jar target/SmartParking.jar demo --spring.profiles.active=mysql
```

Le schéma se crée au lancement. Les données H2 ne migrent pas automatiquement. Le profil MySQL reste à vérifier sur une installation locale. Fermer ce terminal après utilisation.

## Tests

`mvn test` lance cinq tests JUnit en mémoire. Pour le scénario HTTP et Chromium, arrêter toute instance, travailler avec les variables de démonstration par défaut et lancer après compilation dans un environnement Python 3.12 disposant de Java 21.

```powershell
python -m pip install requests playwright
python -m playwright install chromium
python smoke.py
```

Le script démarre une base temporaire et écrit trois captures et smoke.log à la racine. Ne pas utiliser avec un profil pointant sur une vraie base. Il suppose les ports libres. Le tirage des véhicules est aléatoire. Si une voiture prend la place entre la lecture et le test, relancer sur une base temporaire.

## Créer une copie privée sur GitHub (facultatif)

Le script facultatif Publier-Prive.ps1 utilise Git et GitHub CLI (gh). Il ouvre la connexion Web si nécessaire, initialise le dossier Git si besoin et crée un nouveau dépôt privé SmartParking sur le compte actif. Vérifier le compte avec `gh auth status` avant de lancer `.\Publier-Prive.ps1`. Le script s’arrête si un dépôt distant est déjà configuré. Il ne force aucune mise à jour. En cas de restriction PowerShell, utiliser Git Bash ou le terminal avec les commandes suivantes dans le dossier extrait.

```bash
git init -b main
git add .
git commit -m "SmartParking"
gh auth login
gh repo create SmartParking --private --source=. --remote=origin --push
```

Le rapport et les diagrammes UML modifiables sont dans docs/. Le cahier des charges demande un trinôme ou quadrinôme. Confirmer une dérogation avant de présenter seul.

## Interface V2

La vue d’ensemble propose une sélection de la première place libre avec confirmation. Le filtre à droite de la légende masque les places indisponibles. La lune et le soleil basculent entre les thèmes. Les préférences permettent aussi de réduire les animations. Ces réglages restent locaux au navigateur. Le journal se filtre par ville.

Les captures du rapport initial correspondent à la première version. Pour utiliser la nouvelle interface après clonage, compiler avec Maven puis lancer Demarrer.cmd. Si la version initiale fonctionne déjà, la petite archive de mise à jour contient un lanceur séparé et le dossier interface-v2 à placer à côté du lanceur initial. Les deux versions utilisent les mêmes données et ne doivent pas fonctionner simultanément.
