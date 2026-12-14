# Changelog

## 0.15.2

- Nettoyage : la colonne des tâches coupait son contenu sans pouvoir défiler, si bien que l’option « Simulation : lister sans supprimer » et le nombre de jours restaient invisibles sur la plupart des écrans. Ces réglages apparaissent maintenant juste sous « Profils utilisateurs anciens » dès que la tâche est cochée, et la liste des tâches défile si nécessaire.

## 0.15.1

- Nettoyage : quand de nombreux postes étaient lancés, le tableau des résultats écrasait la liste des postes et les tâches de nettoyage, qui devenaient invisibles. Elles gardent désormais une hauteur utile ; l’onglet défile jusqu’aux résultats au lancement, et un bouton « Masquer » referme le tableau.
- Profils utilisateurs : suppression avec DelProf2 (Helge Klein). Le serveur télécharge la version officielle 1.6.0 au premier besoin, vérifie son empreinte SHA-256 et la conserve dans `bin/` ; chaque poste la récupère depuis le serveur MeshCentral par un lien à usage unique, vérifie l’empreinte, la lance avec le nombre de jours choisi puis l’efface.
- L’âge d’un profil est calculé sur `NTUSER.INI` (option `/ntuserini`), écrit à la fermeture de session, et non sur `NTUSER.DAT`, que Windows et l’antivirus modifient sans ouverture de session.
- Nouveau mode « Simulation : lister sans supprimer » ; le détail par poste (profils supprimés ou qui le seraient, erreurs, profils conservés et journal DelProf2) s’ouvre depuis la colonne Profils.
- Si DelProf2 ne peut pas être obtenu, rien n’est lancé et le message indique où déposer `DelProf2.exe`.
- Les tâches longues (DISM, profils) envoient un signe de vie toutes les minutes et ne sont plus marquées « abandonnées » au bout de 10 minutes.

## 0.15.0

- Suppression complète du mode Examen dans l’interface, les routes serveur et le module agent. Les anciennes commandes HTTP renvoient une erreur 404 ; les verrouillages déjà présents dans Windows doivent être levés avant mise à jour (voir README).
- Nouvelle présentation : accueil Santé du parc, compteurs d’alertes, navigation au clavier et disposition adaptée aux petits écrans.
- Recherche par poste, salle ou modèle et filtre par salle dans Santé, appliqués à la fois aux cartes et aux alertes.
- « Cocher la liste » respecte les mêmes filtres que les listes Nettoyage et Pilotes, y compris le système et le modèle. Le nettoyage reste désactivé tant qu’aucune tâche n’est cochée.
- Actualisations Santé et Connexions sans remplacement des contenus identiques, avec conservation du défilement et des dernières données en cas d’erreur ; les requêtes périodiques ne se chevauchent plus.
- Recherche dans les connexions, conflits et décisions ; protection des saisies non enregistrées pendant les actualisations et l’enregistrement, avec possibilité d’annuler les modifications du formulaire.
- Conservation du fonctionnement du contrôle des connexions multiples et de son historique sur 30 jours. Ajout de tests automatisés sans commande Windows réelle.

## 0.14.24

- Ajout d’un historique dédié des conflits de connexions multiples, conservé 30 jours même lorsque la règle de blocage est désactivée.
- Chaque conflit mémorise le compte, les salles et postes concernés, le jour, la date et l’heure de première détection, la dernière observation et l’heure de fin.
- Les conflits en cours et terminés sont clairement distingués dans l’interface ; l’historique survit aux rechargements et redémarrages du plugin.

## 0.14.23

- Le journal des décisions de connexions multiples est maintenant enregistré dans `maintctl-multilogin-events.json` et conservé 31 jours, y compris après un rechargement ou un redémarrage du plugin.
- Jusqu’à 10 000 décisions du mois sont conservées ; l’interface affiche les 500 plus récentes et indique le nombre total archivé.
- L’inventaire des sessions Windows continue de fonctionner lorsque le blocage des connexions multiples est désactivé.
- Les conflits actuellement détectés restent donc visibles sans déclencher de dialogue ni de fermeture de session tant que la règle est désactivée.

## 0.14.22

- Retour complet au comportement fonctionnel de la version 0.14.6 pour la détection, le dialogue Oui/Non et les fermetures de session.
- Seule correction conservée : `child exited with code: undefined` et `child exited with code: 0` ne rejettent plus prématurément la promesse du dialogue. Les gestionnaires natifs de `message-box` restent inchangés et transmettent toujours Oui (`6`) et Non (`7`).
- Suppression des mécanismes supplémentaires introduits après la 0.14.6 afin de ne plus perturber un flux qui fonctionnait déjà sur ces postes.

## 0.14.21

- Après un redémarrage du plugin, les snapshots WTS ne sont plus dépendants de l’ordre aléatoire de réponse des postes : une réconciliation compare les `LogonTime` et cible toujours la session la plus récente.
- Un conflit déjà présent au premier snapshot déclenche donc la règle au lieu d’être silencieusement amorcé.
- Un résultat de fermeture perdu ne verrouille plus toutes les nouvelles connexions du même utilisateur pendant deux minutes ; le verrou opérationnel est limité à quinze secondes.

## 0.14.20

- Le dialogue conserve désormais tous les gestionnaires IPC natifs de `message-box` ; seuls les faux rejets `child exited with code: undefined/0` sont filtrés sans retirer les listeners qui transmettent les clics.
- Le choix « Non » et le mode blocage ferment de nouveau la nouvelle session directement depuis le MeshAgent, sans dépendre d’une seconde commande du serveur.
- Les décisions Oui/Non sont répétées toutes les deux secondes jusqu’à l’accusé de réception du serveur. Une perte ponctuelle du message ne laisse donc plus une demande bloquée ni les connexions suivantes sans popup.
- Le bandeau de surveillance affiche combien de MeshAgents exécutent réellement le module 0.14.20, afin de repérer immédiatement un agent resté sur une ancienne version.

## 0.14.19

- Chaque session est maintenant identifiée par le couple `SessionId` et heure native d’ouverture WTS (`LogonTime`) : Windows peut réutiliser un numéro de session après une fermeture, mais pas son heure d’ouverture.
- Dès qu’un compte disparaît du relevé WTS d’un poste, l’anti-doublon de sa connexion précédente est supprimé. Une reconnexion immédiate ne peut donc plus être ignorée pendant dix secondes.
- La première remontée enrichie après mise à niveau est amorcée sans faux dialogue.

## 0.14.18

- Les relevés WTS transmettent maintenant l’identifiant de chaque session Windows, et plus seulement le nom du compte.
- Une reconnexion rapide du même utilisateur est détectée même si le serveur n’a pas eu le temps de voir l’intervalle sans session.
- L’anti-doublon de dix secondes est désormais propre à la session Windows : il ne masque plus une véritable nouvelle connexion.

## 0.14.17

- Rétablissement du composant `message-box` de la version 0.14.6, dont l'affichage est fonctionnel sur les postes concernés.
- Correction ciblée de `child exited with code: undefined` : cet événement correspond à la fermeture normale du serveur de pipe après la connexion de la fenêtre, et non à la fermeture du dialogue. Il est désormais ignoré.
- La réponse Oui/Non est également lue directement sur le canal IPC. Une vraie fin de processus avec un code défini attend trois secondes la réponse avant d'être considérée comme un échec.

## 0.14.16

- Retour à une boîte Windows Oui/Non classique, comme dans la version 0.14.6, mais le PowerShell qui l'affiche est maintenant lancé directement dans la session WTS de l'utilisateur avec `SpawnTypes.USER`.
- Le choix est écrit dans un fichier résultat avant la fin du processus. Les erreurs historiques `child exited with code: 0/undefined` ne peuvent donc plus faire perdre un clic Oui ou Non.
- Le fichier résultat et le script temporaire sont supprimés immédiatement après le choix ou le délai d'expiration.

## 0.14.15

- Le choix Oui/Non utilise maintenant `win-userconsent`, le composant interactif natif de MeshAgent utilisé pour ses propres demandes d'autorisation. La fenêtre est créée dans la session WTS du nouveau poste avec deux vrais boutons cliquables.
- Les libellés sont explicitement traduits en français : « Oui - fermer la session distante » et « Non - annuler cette connexion ».
- Les interrogations WTS automatiques toutes les deux secondes ne remplissent plus `maintctl-agent.log`; seules les actions utiles au diagnostic y sont conservées.

## 0.14.14

- Le dialogue Oui/Non est maintenant créé par `child-container` dans un véritable processus de la session utilisateur (`SpawnTypes.USER`). Il accepte donc les clics dans le bureau distant, contrairement à la notification système WTS.
- La réponse est envoyée par l'IPC MeshAgent et écrite simultanément dans un fichier résultat de secours. Le clic reste exploitable même si le processus graphique se termine avant la livraison IPC.

## 0.14.13

- Le dialogue automatique utilise désormais directement `WTSSendMessageW` dans la session Windows ciblée. Le résultat Oui/Non est récupéré par le fichier résultat fiabilisé, sans dépendre du conteneur graphique MeshAgent qui restait bloqué jusqu'au timeout.
- Le watcher PowerShell du journal Security est désactivé : la surveillance WTS forcée de la version 0.14.12 le remplace et l'ancien processus est arrêté pour supprimer les erreurs `ReadEvent` répétées dans le journal agent.
- L'interface indique maintenant « Surveillance WTS » au lieu de « Journal Windows ».

## 0.14.12

- MeshCentral interroge maintenant explicitement tous les agents toutes les deux secondes pour obtenir leurs sessions WTS. La détection ne dépend plus du déclenchement d'un timer local dans MeshAgent.
- La première réponse de chaque poste reste un amorçage silencieux ; les réponses suivantes permettent d'identifier précisément le poste où le compte vient d'apparaître.

## 0.14.11

- La première remontée d'un agent est de nouveau un amorçage silencieux : elle ne peut plus afficher la demande sur un ancien poste choisi au hasard.
- Un suivi WTS local compare désormais les sessions toutes les secondes. Seul le poste sur lequel un utilisateur vient réellement d'apparaître déclenche la demande, même si l'événement 4624 n'a pas été reçu.
- Le choix « Oui » confirme maintenant que la session distante a réellement disparu avant d'annoncer une réussite. Le résultat de la commande de fermeture est transmis par un fichier temporaire fiable, puis supprimé.

## 0.14.10

- La surveillance du journal Security lit désormais les événements 4624/4634 directement dans le processus PowerShell principal. Le callback `Register-ObjectEvent`, qui pouvait garder les événements dans son job interne alors que le watcher était indiqué actif, n'est plus utilisé.
- Réconciliation stricte des conflits : chaque remontée `coreinfo` ou WTS applique désormais la règle à tout compte également présent sur un autre poste, même si ce compte était déjà connu localement.
- Une seule demande peut être active pour un même utilisateur sur l’ensemble des postes, ce qui évite deux boîtes de dialogue simultanées lors de remontées concurrentes.
- Aucune nouvelle demande n’est envoyée pendant qu’une fermeture de session concernant ce compte est déjà en cours.
- Le journal indique explicitement « Conflit confirmé par la remontée d’inventaire » lorsque ce filet de sécurité déclenche la demande automatique.

## 0.14.9

- La première remontée `coreinfo` ou WTS d’un agent qui vient de se connecter est maintenant considérée comme une nouvelle arrivée et applique immédiatement la règle aux utilisateurs présents.
- L’amorçage global au redémarrage de MeshCentral reste silencieux afin de ne pas choisir arbitrairement entre des sessions qui étaient déjà ouvertes avant le redémarrage.
- Un poste découvert plus de trente secondes après le chargement du plugin bénéficie du même contrôle, même si son événement `nodeconnect` n’a pas été reçu.

## 0.14.8

- Un nouvel utilisateur découvert par l’inventaire WTS déclenche désormais la règle même si l’agent n’a pas transmis l’événement Security 4624.
- Ce rattrapage couvre notamment les postes inclus dans le total des agents en ligne mais absents du compteur vert « Journal Windows ».
- Les watchers absents ou arrêtés sont désormais relancés automatiquement, avec un intervalle minimal d’une minute entre deux essais.
- Chaque poste affiché dans un conflit dispose d’un bouton « Afficher la demande ici » permettant de relancer immédiatement le choix sur le poste où l’utilisateur souhaite continuer.
- Une relance manuelle remplace proprement une ancienne demande restée en attente pour le même compte et le même poste.

## 0.14.7

- Correction de la course `child exited with code: 0/undefined` du composant `message-box` de MeshAgent, qui pouvait perdre un clic Oui ou Non pourtant effectué.
- Le dialogue est désormais exécuté dans un `ScriptContainer` rattaché à la session Windows et conserve son processus 1,5 seconde après l’envoi de la réponse.
- Le serveur attend également brièvement une éventuelle réponse arrivée en même temps que la notification de fin du processus.
- Les détails d’erreur identiques ne sont plus répétés deux fois dans « Dernières décisions ».

## 0.14.6

- Nettoyage automatique et strictement ciblé des anciens fichiers temporaires `maintctl_*.ps1`, résultats JSON/TXT et archives ZIP abandonnés depuis plus d’une heure.
- Le nettoyage est exécuté au premier appel du module puis au maximum toutes les dix minutes ; il ne touche ni les fichiers d’autres logiciels ni les journaux nommés d’après les postes.
- Un script PowerShell temporaire est maintenant supprimé immédiatement si son processus ne peut pas être démarré ou signale une erreur.
- `maintctl-agent.log` reste limité par rotation et l’unique `maintctl-logon-watch.ps1` est conservé pendant la surveillance des connexions Windows.

## 0.14.5

- La boîte Oui/Non est maintenant créée par le module natif `message-box` de MeshAgent directement dans l’identifiant de session Windows concerné.
- Le dialogue ne dépend plus d’un PowerShell exécuté par le service, qui pouvait rester invisible bien que le script ait été correctement généré.
- Les réponses Oui et Non remontent directement depuis le processus interactif MeshAgent ; les accents utilisent l’API Unicode Windows sans conversion intermédiaire.
- Un délai de sécurité ferme la nouvelle session si le processus interactif ne peut pas créer ou retourner le dialogue.

## 0.14.4

- Un nouvel événement Windows `4624` déclenche désormais le contrôle même si l’inventaire `coreinfo` considère déjà l’utilisateur présent sur le poste.
- Cette situation se produisait notamment après un essai incomplet ou après le redémarrage du plugin avec deux sessions déjà recensées : aucune commande de dialogue n’était alors envoyée.
- Une déduplication de dix secondes empêche toutefois `coreinfo` et le journal Windows d’afficher deux dialogues pour la même ouverture de session.

## 0.14.3

- Les choix Oui/Non sont maintenant écrits dans un fichier de résultat ASCII surveillé toutes les 250 ms par MeshAgent ; l’action ne dépend plus de la remontée de stdout ni de l’événement `exit` du PowerShell.
- Le choix Oui déclenche systématiquement la fermeture du poste distant, tandis que Non déclenche une commande séparée de fermeture immédiate sur la nouvelle session.
- Les caractères français du dialogue sont déclarés avec des séquences Unicode ASCII dans le module agent avant leur encodage Base64, ce qui empêche MeshAgent de supprimer `é`, `à` ou `ê` au chargement du code.

## 0.14.2

- Le mode proposition attend maintenant que la nouvelle session WTS soit réellement `Active` ou `Connected` avant d’afficher la question ; l’événement `4624` arrivait parfois trop tôt pour que Windows accepte le dialogue.
- Le délai de sécurité côté serveur tient compte de cette attente et ne ferme plus la session pendant que la boîte de dialogue est encore utilisable.
- Suppression du BOM PowerShell ajouté en 0.14.1, incompatible avec certaines écritures de fichiers du runtime MeshAgent.
- Les textes Unicode sont transmis sous forme Base64 UTF-8 puis reconstruits par PowerShell : les accents restent corrects sans dépendre de l’encodage du fichier temporaire.
- Les erreurs du dialogue sont maintenant écrites dans `C:\\Windows\\Temp\\maintctl-agent.log` et visibles dans les dernières décisions du plugin.

## 0.14.1

- Le choix « Oui » du mode proposition ferme maintenant immédiatement la session distante, sans afficher un second dialogue de dix secondes sur l’ancien poste.
- Si la fermeture distante échoue, la nouvelle session est fermée afin de ne jamais laisser deux sessions actives malgré la règle.
- Le résultat `IDYES` du dialogue est relu dans toute la sortie PowerShell pour rester fiable même lorsque stdout est fragmenté.
- Les scripts PowerShell temporaires sont écrits en UTF-8 avec BOM : les accents français sont désormais affichés correctement.
- Le texte du dialogue a été reformulé et l’interface indique explicitement lequel des deux modes est réellement enregistré.

## 0.14.0

- Ajout d’une surveillance temps réel du journal de sécurité Windows sur chaque MeshAgent.
- Les événements `4624` des connexions interactives locales, mises en cache et RDP sont transmis immédiatement au serveur, sans attendre la prochaine remontée `coreinfo`.
- En mode « Refuser », le deuxième logon est fermé dès sa détection, normalement pendant l’écran « Bienvenue », sans attendre `explorer.exe` ni afficher un dialogue bloquant.
- Le premier poste réserve immédiatement le compte côté serveur ; une connexion presque simultanée sur un autre poste est donc identifiée comme la nouvelle session.
- Les événements `4634` et un inventaire WTS local libèrent rapidement la réservation à la fermeture de session.
- L’onglet Connexions indique combien d’agents surveillent effectivement le journal Windows.

## 0.13.2

- Le message et la fermeture de la nouvelle session sont maintenant exécutés dans une seule commande Windows.
- En mode « Refuser », le message disparaît automatiquement après cinq secondes puis la session est fermée, sans action obligatoire sur le bouton OK.
- La fermeture essaie successivement l’API WTS, `logoff.exe` et `rwinsta.exe` sur l’identifiant exact de la session qui a reçu le message.
- Les textes de la boîte Windows utilisent des caractères compatibles avec Windows PowerShell 5 afin d’éviter les accents mal affichés.

## 0.13.1

- Le mode « Refuser » ferme maintenant la nouvelle session directement depuis MeshAgent, sans dépendre d’un second aller-retour avec le serveur.
- Ajout de `logoff.exe` comme secours lorsque `WTSLogoffSession` est refusé par Windows.
- En mode proposition, un refus ou une expiration ferme également la nouvelle session directement sur le poste.
- Correction de l’onglet « Connexions » : les cartes ne sont plus compressées et la page défile sans que le tableau chevauche les dernières décisions.

## 0.13.0

- Ajout d’un onglet « Connexions » pour autoriser ou bloquer l’utilisation simultanée d’un même compte Windows sur plusieurs postes.
- Le refus indique à l’utilisateur la salle et le poste où son autre session est ouverte, puis ferme la nouvelle session.
- Un mode alternatif propose de fermer la ou les sessions distantes afin de continuer sur le nouveau poste.
- Ajout de la liste des sessions connues, des conflits actuels, des dernières décisions et des comptes exclus de la règle.
- Les paramètres sont conservés dans `maintctl-config.json`.
