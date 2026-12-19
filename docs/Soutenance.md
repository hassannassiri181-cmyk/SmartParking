# SmartParking, soutenance de 11 min 40 s

[Ouvrir la présentation privée](https://chatgpt.com/space/page_9026c585e9448191a7cd65a2027ba802) avec le compte propriétaire. L’interface permet de l’exporter pour PowerPoint.

Avant la soutenance, lancer Demarrer.cmd et vérifier le compte admin. Garder le navigateur et le dossier des scripts ouverts. Lancer le quatrième agent seulement pendant la démonstration de panne.

## 1. SmartParking (0 min 40)

Comment garantir une seule réservation quand deux conducteurs voient la même place libre ? Présenter la simulation sur un seul PC.

## 2. Deux conducteurs voient la même place libre (1 min)

Prendre l’exemple de la place 01 à Casablanca. Deux navigateurs affichent du vert. Le premier clic reçu et accepté par le serveur retire la place des disponibilités.

## 3. Trois parkings partagent un serveur Java (1 min 10)

Distinguer les processus des threads. Le mode de démonstration regroupe les trois agents dans la JVM du serveur. Un agent peut aussi fonctionner dans une autre JVM.

## 4. Les agents utilisent deux canaux de communication (1 min 15)

Présenter le port 9100 et le port 9101. Une perte UDP retarde la télémétrie. Un ancien paquet ne peut pas annuler une réservation. Expliquer le rôle de la réponse TCP.

## 5. Le serveur traite les réservations une par une (1 min 15)

Expliquer comment deux lectures sans verrou pourraient conclure que la place est libre. Montrer le rôle complémentaire de la clé primaire composée du site et de la place.

## 6. Une seule réservation pour 24 demandes (1 min)

Préciser que le test JUnit appelle directement Store. Le test HTTP couvre en plus le contrôleur et les sessions. Ces essais vérifient la cohérence sur un seul serveur.

## 7. Réservation sur le plan de Casablanca (2 min)

Ouvrir la démonstration. Filtrer par P01, réserver une place verte et suivre la ligne dans Réservations. Montrer l’arrivée, la libération puis une annulation. Comparer les compteurs.

## 8. Le journal signale les changements d’état (1 min)

Régler temporairement le seuil à 15 %. Comparer l’heure des alertes et le taux des sites. Rétablir 80 % puis télécharger le CSV.

## 9. Que se passe-t-il si un agent s’arrête ? (1 min 30)

Démarrer Agent-Fes.cmd, arrêter cette fenêtre et attendre environ dix secondes. Relancer le même agent. Exécuter Tester-RMI.cmd pour comparer les résultats avec le navigateur.

## 10. Ce que démontre le prototype (0 min 50)

Conclure sur la limite du verrou en mémoire. Distinguer les réservations persistantes des mouvements simulés et préciser que la validation de bout en bout a utilisé H2.
