export type ServiceContent = {
  modelId: string;
  introduction: string;
  identification: string;
  failures: {title: string; description: string; checks: string[]; diagnostic: string}[];
  preparation: string[];
  faq: {question: string; answer: string}[];
  sources: {title: string; url: string}[];
};

// Service information and exterior checks. Manufacturer procedures remain
// separate from the workshop's diagnosis and the customer's repair decision.
export const serviceContents: Record<string, ServiceContent> = {
  ps5: {
    modelId: 'ps5',
    introduction: 'Votre PS5 démarre sans image, devient bruyante ou reste bloquée ? Un écran noir ne désigne pas automatiquement le connecteur HDMI ; un ventilateur audible ne prouve pas une surchauffe. Réparapid, le service de Maxxi Games au Kremlin-Bicêtre, précise les possibilités d’intervention après diagnostic. Commencez par ces contrôles extérieurs.',
    identification: 'Relevez la référence CFI sur l’étiquette et indiquez votre version : PS5, Digital Edition, Slim ou Pro. Précisez la présence d’un lecteur et les accessoires utilisés. Ne démontez pas l’appareil pour chercher une référence.',
    failures: [
      {
        title: 'PS5 allumée, mais aucun signal sur le téléviseur',
        description: 'Distinguez le message « aucun signal » du téléviseur d’une image noire après l’apparition du menu. Notez si le défaut suit un déplacement, un changement d’écran ou une traction sur le câble. Une prise visiblement abîmée impose d’interrompre les branchements.',
        checks: [
          'Vérifiez l’entrée sélectionnée sur le téléviseur et l’enfoncement du câble, sans forcer le connecteur.',
          'Essayez un autre câble puis une autre entrée HDMI ; conservez le résultat de chaque comparaison.',
          'Reliez la PS5 directement à l’écran, en retirant temporairement barre de son, ampli ou boîtier de capture.',
        ],
        diagnostic: 'Indiquez les liaisons testées dans votre dossier. L’atelier recherchera la cause de l’absence d’image ; ces essais ne désignent pas une pièce à remplacer.',
      },
      {
        title: 'Ventilateur bruyant, message de chauffe ou extinction',
        description: 'Sony explique qu’un souffle plus marqué peut accompagner certains jeux. Une coupure répétée, un message de température ou un bruit de frottement demandent une autre attention. Précisez le jeu et les circonstances, sans provoquer volontairement plusieurs arrêts pour constituer votre demande.',
        checks: [
          'Placez la console sur une surface ferme et gardez les aérations libres, avec l’espace recommandé par Sony.',
          'Après extinction complète et débranchement, examinez la poussière accessible autour des grilles, sans introduire d’objet.',
          'Notez si le comportement change hors d’un meuble fermé ; arrêtez l’essai si un message ou une coupure revient.',
        ],
        diagnostic: 'Le diagnostic distingue installation, encrassement et défaut matériel. Un nettoyage extérieur ne valide pas l’état du refroidissement interne. Signalez les interventions déjà réalisées.',
      },
      {
        title: 'Démarrage incomplet ou blocage du système',
        description: 'Relevez le dernier écran visible, le message exact et les éventuels bips. Un problème apparu pendant une mise à jour mérite d’être signalé séparément d’une absence totale d’alimentation. Ne lancez pas une réinstallation simplement parce que la console refuse d’atteindre son menu.',
        checks: [
          'Contrôlez extérieurement les branchements d’alimentation et la prise utilisée, avec des câbles en bon état.',
          'Si un écran est accessible, photographiez le message plutôt que d’enchaîner des manipulations différentes.',
          'Consultez les options du Mode sans échec Sony avant toute action ; les choix de réinitialisation effacent des données.',
        ],
        diagnostic: 'Distinguez console éteinte, arrêt et erreur de stockage. Cette description prépare les contrôles sans assimiler tous les démarrages difficiles à une même panne.',
      },
    ],
    preparation: [
      'Sauvegardez vos données importantes si la PS5 reste utilisable. Ne communiquez pas votre mot de passe PlayStation dans la demande.',
      'Indiquez la référence CFI, les messages, les câbles et écrans essayés, ainsi qu’un éventuel choc ou contact avec un liquide.',
      'Retirez un disque seulement si son éjection habituelle fonctionne. S’il est coincé, mentionnez-le sans forcer le mécanisme.',
      'Créez votre dossier, puis suivez ses consignes : une demande commence en attente d’envoi, avant la réception physique de la console.',
      'Avant un colis, confirmez la destination auprès du magasin et les éléments à joindre ; imprimez la fiche disponible dans votre espace client.',
    ],
    faq: [
      {question: 'Une PS5 sans image a-t-elle forcément un port HDMI cassé ?', answer: 'Non. Câble, entrée du téléviseur et appareils intermédiaires peuvent produire un symptôme voisin. Décrivez vos essais ; seul le diagnostic peut préciser l’intervention adaptée à la console.'},
      {question: 'Dois-je réinitialiser ma PS5 avant de la confier ?', answer: 'Pas pour créer une demande. Certaines options suppriment les données. Préservez ce qui reste accessible et transmettez le message observé plutôt que de choisir une option destructive sans motif identifié.'},
      {question: 'Le montant est-il fixé dès le formulaire ?', answer: 'Le dépôt de la demande n’encaisse aucun paiement. Après diagnostic, le magasin décrit la réparation proposée et son prix. Vous pouvez accepter ou refuser ; l’absence de réponse ne vaut pas accord.'},
      {question: 'Comment récupérer ma PS5 après réparation ?', answer: 'Le parcours prévoit un retrait en magasin ou l’expédition de la console réparée, incluse sans frais supplémentaires. Les modalités de retour après refus sont distinctes et précisées dans la proposition du dossier.'},
    ],
    sources: [
      {title: 'Sony · Identifier une PS5 et sa référence CFI', url: 'https://www.playstation.com/fr-fr/support/hardware/ps5-find-serial-model-numbers/'},
      {title: 'Sony · Absence d’image et problèmes de son sur PS5', url: 'https://www.playstation.com/fr-fr/support/hardware/ps5-picture-sound-issues/'},
      {title: 'Sony · Bruit et entretien extérieur de la PS5', url: 'https://www.playstation.com/fr-fr/support/hardware/ps5-console-noise/'},
      {title: 'Sony · Options du Mode sans échec PS5 et PS4', url: 'https://www.playstation.com/fr-fr/support/hardware/safe-mode-playstation/'},
    ],
  },
  'switch-2': {
    modelId: 'switch-2',
    introduction: 'Sur Nintendo Switch 2, une charge directe qui fonctionne et une télévision sans image demandent des vérifications distinctes. Les accessoires de la première Switch ne permettent pas tous les mêmes usages. Identifiez console, station et alimentation : Réparapid prépare votre dossier avec ces observations, puis précise la réparation possible après diagnostic.',
    identification: 'Indiquez Nintendo Switch 2 et les références visibles de l’adaptateur et de la station, sans ouvrir les appareils. Pour les commandes, précisez Joy-Con 2 gauche ou droit et l’usage attaché ou détaché.',
    failures: [
      {
        title: 'Switch 2 qui ne s’allume plus ou ne reprend pas la charge',
        description: 'Un écran éteint peut accompagner un blocage ou une batterie déchargée. Notez témoin de charge et réaction à POWER. Testez hors station avec une alimentation adaptée, sans connecteur endommagé.',
        checks: [
          'Inspectez extérieurement le câble et l’adaptateur, puis testez une prise murale connue fonctionnelle.',
          'Suivez la procédure Nintendo de redémarrage forcé et de remise à zéro de l’adaptateur, sans réinitialiser les données.',
          'Branchez l’alimentation directement à la console et notez l’affichage obtenu ; un témoin peut précéder le retour du menu.',
        ],
        diagnostic: 'L’absence de réaction ne désigne pas forcément la batterie. Notez alimentation, port et incidents antérieurs. Cessez les essais après liquide, déformation ou échauffement inhabituel.',
      },
      {
        title: 'Image portable présente, mais aucun affichage sur la télévision',
        description: 'Le fonctionnement portable ne valide pas la sortie TV. Nintendo distingue charge directe et alimentation de la station Switch 2 : l’ancien adaptateur HAC-002 peut charger la console seule, mais pas dans la station.',
        checks: [
          'Vérifiez la station Switch 2, l’alimentation prévue pour cet usage et le câble HDMI ultra-haute vitesse recommandé par Nintendo.',
          'Confirmez l’image sur la console hors station, puis vérifiez l’entrée choisie sur le téléviseur.',
          'Essayez une liaison HDMI directe, puis une autre entrée ou un autre câble compatible, en changeant un seul élément.',
        ],
        diagnostic: 'Conservez les références et le résultat portable/TV pour examiner séparément console, station et liaison. Ne forcez pas l’insertion et ne redressez aucun contact.',
      },
      {
        title: 'Joy-Con 2 mal détecté, bouton absent ou direction involontaire',
        description: 'Précisez le côté et la commande concernés. Affectation modifiée, défaut limité à un jeu et manette non reconnue demandent des vérifications distinctes. Les démontages du Joy-Con d’origine ne conviennent pas au Joy-Con 2.',
        checks: [
          'Vérifiez dans le menu des manettes si le Joy-Con 2 est reconnu comme attaché à la console.',
          'Relevez les éventuelles affectations personnalisées et comparez la commande dans un autre menu ou un autre jeu.',
          'Si la console est utilisable, consultez les mises à jour et la calibration prévues par Nintendo pour cette manette.',
        ],
        diagnostic: 'Précisez si une seule manette est concernée, sans acheter de pièce sur cette observation. L’atelier indiquera les éléments nécessaires à l’examen.',
      },
    ],
    preparation: [
      'Notez séparément les résultats en charge directe, dans la station et avec les Joy-Con 2 attachés ou détachés.',
      'Préservez les données encore accessibles. Ne transmettez ni mot de passe Nintendo ni code de compte dans votre description.',
      'Mentionnez les références des accessoires, les messages exacts et l’historique d’un éventuel choc, liquide ou démontage.',
      'Avant envoi, confirmez avec le magasin la destination et les accessoires utiles aux essais, puis joignez la fiche du dossier.',
      'Gardez le talon de la fiche. L’espace client rassemble les étapes et la proposition de l’atelier avant votre décision.',
    ],
    faq: [
      {question: 'Le chargeur de ma première Switch suffit-il pour la Switch 2 ?', answer: 'Nintendo autorise l’adaptateur HAC-002 pour une charge directe, mais pas pour alimenter la station Switch 2 en mode TV. Une charge réussie ne valide donc pas cette configuration pour le téléviseur.'},
      {question: 'Un écran noir dans la station signifie-t-il que l’écran est cassé ?', answer: 'L’écran intégré s’éteint normalement lors de l’affichage sur la télévision. Vérifiez d’abord la console hors station et distinguez l’absence d’image portable de l’absence de signal TV.'},
      {question: 'Peut-on appliquer les tutoriels de la première Switch ?', answer: 'Choisissez une procédure qui nomme explicitement Switch 2 ou Joy-Con 2. Les ressemblances de symptômes ne rendent pas les accessoires et les démontages interchangeables. Ces contrôles ne demandent aucune ouverture.'},
      {question: 'La demande déclenche-t-elle automatiquement une réparation ?', answer: 'Non. Le dossier commence en attente d’envoi. Après réception et diagnostic, l’atelier propose une intervention et son prix ; votre accord est nécessaire. Le retrait ou l’expédition après réparation se prépare ensuite dans le suivi.'},
    ],
    sources: [
      {title: 'Nintendo France · Switch 2 éteinte, écran vierge ou mode repos', url: 'https://www.nintendo.com/fr-fr/Assistance/Nintendo-Switch-2/La-console-Nintendo-Switch-2-ne-s-allume-pas-affiche-un-ecran-vierge-ou-ne-quitte-pas-le-mode-repos-2843807.html'},
      {title: 'Nintendo France · Absence de signal TV sur Switch 2', url: 'https://www.nintendo.com/fr-fr/Assistance/Contact/Reparations/Pas-de-signal-video-vers-le-televiseur-en-mode-televiseur-sur-la-Nintendo-Switch-2-2855102.html'},
      {title: 'Nintendo France · Boutons des Joy-Con 2 attachés à la console', url: 'https://www.nintendo.com/fr-fr/Assistance/Nintendo-Switch-2/Les-boutons-des-Joy-Con-2-ne-repondent-pas-lorsque-les-manettes-sont-attachees-a-la-console-Nintendo-Switch-2-2892700.html'},
      {title: 'Nintendo France · Vérification des sticks Joy-Con 2', url: 'https://www.nintendo.com/fr-fr/Assistance/Nintendo-Switch-2/Les-sticks-de-la-manette-Joy-Con-2-ne-repondent-pas-correctement-ou-pas-du-tout-2892703.html'},
    ],
  },
  'xbox-series': {
    modelId: 'xbox-series',
    introduction: 'Votre Xbox Series X ou Series S n’affiche plus d’image, refuse de démarrer ou s’arrête en jeu ? Séparez ces observations avant de conclure à une panne précise. Décrivez le défaut dans votre demande Réparapid : l’atelier Maxxi Games au Kremlin-Bicêtre indique l’intervention possible après réception et diagnostic.',
    identification: 'Précisez Series X ou Series S et la présence d’un lecteur. La Series S en est dépourvue ; certaines Series X sont aussi numériques. Distinguez-les des Xbox One S et One X et indiquez vos accessoires.',
    failures: [
      {
        title: 'Xbox Series allumée, mais télévision sans signal',
        description: 'Notez si le logo apparaît, si la console reste allumée et si l’écran indique « aucun signal ». Un problème limité au lancement d’un jeu ou d’un Blu-ray, sur une version avec lecteur, mérite d’être distingué d’une absence d’image dès le démarrage.',
        checks: [
          'Vérifiez l’entrée HDMI choisie sur la télévision et les connexions du câble, sans solliciter une prise abîmée.',
          'Comparez un autre câble et une autre entrée, puis un autre écran si vous en disposez.',
          'Reliez la console directement à l’écran pour séparer son comportement de celui d’un ampli ou boîtier intermédiaire.',
        ],
        diagnostic: 'Une image retrouvée est un indice à confirmer. Conservez la liaison et le scénario initial ; un défaut persistant demande un examen matériel.',
      },
      {
        title: 'Console sans réaction ou démarrage interrompu',
        description: 'Les Xbox Series X et S utilisent une alimentation interne. Il n’y a pas de bloc externe de Xbox One originale à substituer. Relevez une absence totale de réaction, un son suivi d’un arrêt ou un message visible : ces situations demandent des contrôles différents.',
        checks: [
          'Vérifiez que la prise murale fonctionne et que le cordon adapté est correctement connecté, sans dommage visible.',
          'Consultez la remise sous tension de l’alimentation interne décrite par Xbox avant de refaire un essai.',
          'Notez le résultat avec la touche de la console, sans multiplier les cycles si elle s’éteint à chaque tentative.',
        ],
        diagnostic: 'Signalez déplacement, coupure ou mise à jour précédant le défaut. Un redémarrage isolé ne désigne pas automatiquement une alimentation à remplacer.',
      },
      {
        title: 'Arrêt en cours de jeu, chauffe ou ventilation inhabituelle',
        description: 'La chaleur ressentie à une grille ne suffit pas à localiser une panne. Notez surtout le message éventuel, le logiciel et le moment de l’arrêt. Évitez les essais prolongés si la console coupe régulièrement ou présente une odeur ou un bruit mécanique inhabituel.',
        checks: [
          'Éteignez la console et examinez son emplacement ; retirez les objets qui couvrent les aérations.',
          'Gardez un espace ouvert autour de l’appareil, sans l’enfermer contre d’autres équipements qui chauffent.',
          'Comparez brièvement un emplacement dégagé si aucun signe anormal ne l’interdit ; arrêtez si le défaut revient.',
        ],
        diagnostic: 'Le diagnostic distingue installation et causes internes. Les démontages X/S diffèrent ; ne commandez pas un ventilateur d’après le seul bruit.',
      },
    ],
    preparation: [
      'Relevez le modèle complet, la version avec ou sans lecteur et les écrans, câbles ou accessoires ayant servi aux comparaisons.',
      'Si la console reste utilisable, vérifiez vos possibilités de sauvegarde sans lancer de suppression pour tester le démarrage.',
      'Ne communiquez pas votre mot de passe Microsoft. Mentionnez plutôt les messages et les circonstances du défaut dans le dossier.',
      'Si un disque est coincé, signalez-le et ne forcez pas son extraction. Demandez quels éléments sont nécessaires au diagnostic.',
      'Attendez les consignes du magasin avant le colis ; confirmez la destination, protégez la console et joignez la fiche de votre espace client.',
    ],
    faq: [
      {question: 'Toutes les Xbox Series X possèdent-elles un lecteur ?', answer: 'Non. Xbox propose également une Series X Digital Edition. Indiquez la présence réelle d’un lecteur ; les procédures utilisant une touche d’éjection ne s’appliquent pas indistinctement à toutes les versions.'},
      {question: 'Faut-il réinitialiser les données pour retrouver une image ?', answer: 'Commencez par les liaisons extérieures et les conseils d’affichage correspondant au modèle. Une réinitialisation des données n’est pas demandée pour créer un dossier et ne prouve pas qu’un connecteur est défectueux.'},
      {question: 'Une panne de démarrage impose-t-elle une alimentation neuve ?', answer: 'Le symptôme ne suffit pas à choisir une pièce. Microsoft distingue la remise sous tension et la vérification des branchements d’une demande de réparation ; l’atelier confirme ensuite la cause et l’intervention proposée.'},
      {question: 'Que se passe-t-il après le diagnostic ?', answer: 'Le magasin décrit la réparation et son montant avant votre décision. Après réparation, vous choisissez le retrait ou l’expédition incluse. Si vous refusez la proposition, les éventuels frais de retour sont précisés séparément pour votre dossier.'},
    ],
    sources: [
      {title: 'Xbox · Console qui ne s’allume pas et alimentation interne', url: 'https://support.xbox.com/fr-FR/help/hardware-network/console/console-wont-power-on'},
      {title: 'Xbox · Télévision ou moniteur sans image', url: 'https://support.xbox.com/fr-FR/help/hardware-network/display-sound/tv-or-monitor-screen-is-blank-while-connected'},
      {title: 'Xbox · Versions Series X avec lecteur et Digital Edition', url: 'https://www.xbox.com/en-US/consoles/xbox-series-x'},
    ],
  },
  ps4: {
    modelId: 'ps4',
    introduction: 'Votre PS4 refuse un disque, affiche un écran noir ou reste bloquée ? Notez ses réactions et les essais déjà faits. Réparapid, le service de Maxxi Games au Kremlin-Bicêtre, prépare votre dossier avec ces informations. Le diagnostic détermine ensuite les possibilités de réparation et le prix proposé avant votre accord.',
    identification: 'Indiquez PS4 originale, Slim ou Pro et relevez la référence CUH sur le châssis ou l’emballage. Mentionnez un disque coincé ou une modification du stockage, sans ouvrir la console. Les procédures varient selon la série.',
    failures: [
      {
        title: 'PS4 qui ne reconnaît plus les disques',
        description: 'Un seul jeu illisible et plusieurs disques compatibles refusés constituent deux observations différentes. Précisez si le lecteur accepte, éjecte ou laisse coincé le disque. Ne poussez pas un second support et n’insistez pas si un bruit mécanique inhabituel apparaît.',
        checks: [
          'Examinez le disque et nettoyez-le délicatement avec un chiffon adapté, du centre vers le bord.',
          'Comparez un autre jeu PS4 en bon état. Un CD audio ou un disque gravé n’est pas un test compatible.',
          'Notez les messages et l’étape de l’échec : insertion, reconnaissance, installation ou lancement du jeu.',
        ],
        diagnostic: 'Un seul disque abîmé ne justifie pas un lecteur neuf. Transmettez les comparaisons, sans extraction forcée ni réinstallation qui effacerait les données.',
      },
      {
        title: 'PS4 allumée avec écran noir ou sortie vidéo instable',
        description: 'Notez si le menu apparaît brièvement et si le défaut suit un changement de télévision ou de résolution. Une PS4 Pro utilisée avec une chaîne vidéo 4K demande aussi de considérer la compatibilité des réglages ; l’écran noir ne suffit pas à condamner le port HDMI.',
        checks: [
          'Vérifiez l’entrée du téléviseur, puis comparez un câble et un port HDMI connus fonctionnels.',
          'Faites une liaison directe entre la console et l’écran pour isoler les équipements intermédiaires.',
          'Si vous consultez le Mode sans échec Sony, distinguez le changement de résolution des options de réinitialisation.',
        ],
        diagnostic: 'Cessez les branchements sur une prise abîmée. L’atelier distingue réglage, liaison extérieure et panne matérielle avant de proposer l’intervention adaptée.',
      },
      {
        title: 'Blocage au lancement ou message lié au stockage',
        description: 'Un message précis aide davantage qu’une succession de redémarrages. Indiquez si le défaut touche le menu, un seul jeu ou plusieurs installations, et s’il apparaît après une coupure ou une mise à jour. Préservez les sauvegardes encore accessibles avant de poursuivre.',
        checks: [
          'Photographiez le texte et le code d’erreur ; relevez le dernier écran affiché avant le blocage.',
          'Si le menu reste accessible, vérifiez vos sauvegardes et conservez l’historique d’un éventuel changement de disque dur.',
          'Lisez la documentation Sony : reconstruire une base de données et réinstaller le logiciel système sont des actions différentes.',
        ],
        diagnostic: 'Une erreur ne désigne pas une pièce à acheter. Ne formatez pas pour tester cette hypothèse ; la récupération des données ne peut pas être garantie avant examen.',
      },
    ],
    preparation: [
      'Relevez la référence CUH et précisez l’état du lecteur, les jeux comparés et les messages éventuellement affichés.',
      'Sauvegardez les données importantes si la console reste utilisable. Votre mot de passe PlayStation n’a pas à figurer dans le formulaire.',
      'Mentionnez un disque coincé, un choc, un liquide ou une intervention précédente, même si le défaut actuel paraît différent.',
      'Votre demande commence en attente d’envoi. Confirmez la destination et les éléments à joindre avec le magasin avant de préparer un colis.',
      'Imprimez la fiche du dossier et conservez son talon. Le suivi client permet ensuite de consulter les étapes et la proposition de l’atelier.',
    ],
    faq: [
      {question: 'Pourquoi demander la référence CUH plutôt que seulement PS4 ?', answer: 'Elle identifie une série précise. Sony distingue plusieurs implantations et procédures selon les modèles ; une instruction d’éjection ou d’accès prévue pour une autre série ne doit pas être transposée automatiquement.'},
      {question: 'Reconstruire la base de données revient-il à réinstaller le système ?', answer: 'Non. Sony présente ces options séparément. La réinstallation supprime les informations de la console. Lisez le libellé et protégez vos données ; cette page ne vous demande pas de lancer une opération destructive.'},
      {question: 'Une PS4 ancienne peut-elle forcément être réparée ?', answer: 'La faisabilité dépend de l’état de l’appareil et du diagnostic. Décrivez la panne sans commander une pièce à l’avance ; l’atelier vous indique la solution qu’il peut proposer, sans résultat garanti avant examen.'},
      {question: 'Puis-je refuser la proposition après diagnostic ?', answer: 'Oui. La réparation proposée attend votre décision ; votre silence ne vaut pas acceptation. Les conditions et éventuels frais de retour après refus figurent dans votre dossier, distinctement de l’expédition incluse après une réparation.'},
    ],
    sources: [
      {title: 'Sony · Identifier la référence CUH d’une PS4', url: 'https://www.playstation.com/fr-fr/support/hardware/ps4-find-serial-and-model-numbers/'},
      {title: 'Sony · Problèmes de lecture et d’éjection sur PS4', url: 'https://www.playstation.com/fr-fr/support/hardware/ps4-problems-reading-discs/'},
      {title: 'Sony · Options du Mode sans échec PS4 et PS5', url: 'https://www.playstation.com/fr-fr/support/hardware/safe-mode-playstation/'},
    ],
  },
  switch: {
    modelId: 'switch',
    introduction: 'Votre Nintendo Switch ne charge plus, n’affiche rien sur la télévision ou reçoit des commandes involontaires ? Le modèle et l’usage changent les contrôles utiles. Une Switch Lite ne propose pas de mode TV. Réparapid rassemble vos observations, puis l’atelier Maxxi Games au Kremlin-Bicêtre précise le diagnostic et la réparation possible.',
    identification: 'Précisez Switch, OLED ou Lite ; cette page ne concerne pas la Switch 2. Notez adaptateur, station et côté de la commande concernée. Distinguez les commandes intégrées de la Lite d’un Joy-Con détachable.',
    failures: [
      {
        title: 'Switch qui ne s’allume plus ou reste sur un écran noir',
        description: 'Distinguez écran bloqué, batterie presque vide et absence de charge visible. Notez témoin, son ou menu accessible avant de supposer qu’une batterie neuve résoudrait le problème.',
        checks: [
          'Examinez extérieurement le chargeur et le port. N’insérez rien dans une prise abîmée et cessez les essais après un liquide.',
          'Testez hors station avec une alimentation adaptée, directement sur une prise murale fiable, selon la procédure Nintendo.',
          'Suivez les indications de charge ou de redémarrage forcé correspondant à l’affichage ; ne réinitialisez pas les données pour ce test.',
        ],
        diagnostic: 'Notez les réactions après recharge et les récidives. Une reprise ne valide pas tous les composants ; un défaut persistant demande un examen avec l’alimentation.',
      },
      {
        title: 'Switch ou OLED sans image sur la télévision',
        description: 'L’écran intégré s’éteint normalement quand l’image passe sur la télévision. Vérifiez la console hors station. Sur Switch Lite, l’absence de sortie TV est une limite du modèle, pas une panne.',
        checks: [
          'Vérifiez l’alimentation et la station compatibles ; notez leurs références ainsi que le comportement du voyant de sortie TV.',
          'Reliez la station directement au téléviseur, choisissez l’entrée HDMI et comparez un autre câble ou un autre port.',
          'Si la console est utilisable, consultez les mises à jour du système et de la station avec port Ethernet dans l’assistance Nintendo.',
        ],
        diagnostic: 'Conservez les comparaisons de câble, écran et station. La réussite en portable ne permet pas de décider seule si la station ou la console est défaillante.',
      },
      {
        title: 'Joystick qui dérive ou commande qui ne répond plus',
        description: 'Indiquez côté, commande et jeux touchés. Une affectation modifiée ou un comportement propre au logiciel peut ressembler à une panne. Sur Lite, distinguez commande intégrée et manette sans fil.',
        checks: [
          'Comparez la commande dans un autre jeu ou dans les menus, sans modifier plusieurs réglages à la fois.',
          'Vérifiez les affectations personnalisées et utilisez la calibration des sticks prévue dans les paramètres Nintendo.',
          'Lorsque cela s’applique, notez la différence entre un Joy-Con attaché et détaché et sa reconnaissance par la console.',
        ],
        diagnostic: 'Distinguez centre instable, amplitude limitée et bouton coincé. Ne versez pas de produit dans le joystick et ne l’ouvrez pas pour confirmer le symptôme.',
      },
    ],
    preparation: [
      'Notez le modèle et les réactions en portable, en charge directe et sur la télévision lorsque ce mode existe.',
      'Préservez les données accessibles ; ne communiquez pas les identifiants Nintendo ou le code du compte dans la description.',
      'Mentionnez un choc, un liquide, une ouverture précédente ou une cartouche restée coincée. Ne forcez pas un élément bloqué.',
      'Demandez au magasin quels accessoires doivent accompagner la console, surtout lorsque le défaut n’apparaît que dans la station.',
      'Avant tout colis, confirmez la destination et joignez la fiche du dossier. Gardez le talon pour retrouver votre demande et son suivi.',
    ],
    faq: [
      {question: 'Peut-on réparer une Switch Lite pour lui ajouter la télévision ?', answer: 'Nintendo ne prévoit pas de mode TV sur Switch Lite. Cette absence n’est pas une panne de sortie HDMI ; choisissez le modèle exact pour éviter une demande fondée sur une fonction qu’il ne possède pas.'},
      {question: 'Faut-il changer le joystick dès que le personnage bouge seul ?', answer: 'Vérifiez d’abord les affectations, la calibration et le comportement dans plusieurs contextes. Une dérive reproduite mérite un diagnostic ; la commande d’une pièce avant ces comparaisons peut viser le mauvais problème.'},
      {question: 'Dois-je joindre la station et le chargeur ?', answer: 'Cela dépend du défaut observé. Donnez leurs références et les résultats des essais. Le magasin précise les éléments utiles avant le dépôt ou l’envoi ; n’ajoutez pas automatiquement tous les accessoires au colis.'},
      {question: 'Quel est le parcours après ma demande ?', answer: 'Le dossier commence en attente d’envoi. Après réception et diagnostic, vous acceptez ou refusez la proposition. Après réparation, vous choisissez le retrait en magasin ou l’expédition incluse ; les retours après refus suivent leurs conditions distinctes.'},
    ],
    sources: [
      {title: 'Nintendo France · Switch éteinte ou écran vierge', url: 'https://www.nintendo.com/fr-fr/Assistance/Nintendo-Switch/La-console-Nintendo-Switch-ne-s-allume-pas-affiche-un-ecran-vierge-ou-ne-quitte-pas-le-mode-veille-1364360.html'},
      {title: 'Nintendo · Switch sans image TV et limite du modèle Lite', url: 'https://www.nintendo.com/en-gb/Support/Nintendo-Switch/Blank-Screen-or-No-Image-Displayed-on-the-TV-1364363.html'},
      {title: 'Nintendo · Calibration des commandes Switch', url: 'https://www.nintendo.com/en-gb/Support/Troubleshooting/How-to-Calibrate-the-Controllers-on-Nintendo-Switch-1508498.html'},
    ],
  },
  'xbox-one': {
    modelId: 'xbox-one',
    introduction: 'Xbox One originale, One S et One X peuvent présenter des symptômes proches avec des architectures différentes. Décrivez le modèle, les réactions et vos essais dans la demande Réparapid. L’atelier Maxxi Games au Kremlin-Bicêtre prépare son examen, puis précise la faisabilité et le montant d’une intervention avant votre décision.',
    identification: 'Distinguez One originale, One S et One X des Series S/X. L’originale possède une alimentation externe ; les One S/X ont une alimentation interne. Précisez aussi la présence d’un lecteur : la One S All-Digital n’a pas de touche d’éjection.',
    failures: [
      {
        title: 'Xbox One qui ne démarre plus : identifier d’abord l’alimentation',
        description: 'Sur l’originale, relevez le voyant du bloc externe et la réaction de la console. Les One S/X ont une alimentation interne. Distinguez brève réaction suivie d’un arrêt et absence totale de signe.',
        checks: [
          'Contrôlez la prise et les cordons hors tension ; ne poursuivez pas avec une fiche ou une isolation abîmée.',
          'Vérifiez les branchements correspondant à votre modèle et consultez la procédure Xbox de remise sous tension.',
          'Sur l’originale, notez le voyant du bloc avant et après l’essai ; n’utilisez pas un bloc d’un autre modèle.',
        ],
        diagnostic: 'Un voyant ne suffit pas à choisir une pièce. Gardez les références et l’historique du problème. Ne démontez jamais le bloc d’alimentation.',
      },
      {
        title: 'Console allumée, mais absence d’image HDMI',
        description: 'Notez quand le signal disparaît : allumage, menu ou lecture d’un contenu. Sur les modèles à plusieurs prises HDMI, vérifiez leur rôle : une entrée n’envoie pas l’image de la console au téléviseur.',
        checks: [
          'Contrôlez le port de sortie vers la télévision, l’entrée sélectionnée sur l’écran et la connexion du câble.',
          'Essayez un autre câble puis une autre entrée TV, en conservant la même console pour comparer.',
          'Retirez temporairement ampli, barre de son ou équipement de capture pour tester une liaison directe.',
        ],
        diagnostic: 'Notez vos essais et les incidents sur la prise. Les réglages vidéo et combinaisons de touches dépendent du modèle, notamment sans touche d’éjection. Ne forcez aucun connecteur.',
      },
      {
        title: 'Arrêts répétés pendant l’utilisation',
        description: 'Notez avertissement, arrêt sans message ou refus de redémarrage, avec l’installation et le logiciel utilisés. Une extinction ne mesure pas la température et ne désigne pas un composant précis.',
        checks: [
          'Éteignez la console et vérifiez que les ouvertures ne sont pas couvertes par des objets ou d’autres appareils.',
          'Placez-la dans un espace dégagé, en laissant également le bloc externe de l’originale libre de toute couverture.',
          'Arrêtez les essais si une odeur, un bruit inhabituel ou la même coupure revient ; conservez les circonstances observées.',
        ],
        diagnostic: 'L’examen distingue installation, alimentation et causes internes. Signalez les interventions passées ; multiplier les allumages ou remplacer des pièces au hasard peut compliquer le diagnostic.',
      },
    ],
    preparation: [
      'Indiquez le nom complet de la console et les références visibles des accessoires, en particulier le bloc externe d’une Xbox One originale.',
      'Conservez les codes d’erreur et les résultats des comparaisons de prise, câble et écran.',
      'Préservez les données encore accessibles sans lancer de formatage. Ne transmettez pas le mot de passe du compte Microsoft dans le formulaire.',
      'Signalez un disque coincé, un choc, un liquide ou une intervention passée. Ne forcez ni lecteur ni connecteur pour préparer le colis.',
      'Confirmez la destination et les éléments nécessaires avec le magasin avant envoi ; imprimez la fiche du dossier et gardez son talon.',
    ],
    faq: [
      {question: 'Le bloc externe de la Xbox One convient-il à une One S ou One X ?', answer: 'Non : ces versions utilisent une alimentation interne. Le nom complet de la console détermine les vérifications pertinentes. N’adaptez pas un connecteur ou un bloc externe pour essayer une autre architecture.'},
      {question: 'Une One S est-elle identique à une Series S pour le dépannage ?', answer: 'Non. Indiquez le nom inscrit sur l’appareil : ces générations diffèrent. Sa couleur ou sa forme ne suffisent pas à choisir accessoires et procédures.'},
      {question: 'Dois-je réinitialiser la Xbox avant de demander un diagnostic ?', answer: 'Cette page ne demande aucune suppression de données. Décrivez les écrans et erreurs observés, puis préservez ce qui reste accessible. Une console qui ne démarre pas ou n’affiche rien ne justifie pas à elle seule une réinitialisation.'},
      {question: 'Le devis et le retour sont-ils décidés dès l’envoi du formulaire ?', answer: 'Le formulaire ouvre une demande en attente d’envoi, sans paiement initial. La proposition suit le diagnostic et attend votre accord. Après réparation, retrait ou expédition incluse sont proposés ; les frais éventuels d’un retour après refus sont distincts.'},
    ],
    sources: [
      {title: 'Xbox · Alimentation des Xbox One, One S, One X et Series', url: 'https://support.xbox.com/fr-FR/help/hardware-network/console/console-wont-power-on'},
      {title: 'Xbox · Absence d’image, ports HDMI et variantes sans éjection', url: 'https://support.xbox.com/fr-FR/help/hardware-network/display-sound/tv-or-monitor-screen-is-blank-while-connected'},
    ],
  },
};
