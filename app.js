// Espace équipe Mon Djê, sur grand écran.
//
// Même base, mêmes règles : ce fichier ne sait rien faire que l'application
// du téléphone ne sache déjà. Ce qu'il apporte, c'est un clavier et un écran
// large — saisir trois cents produits au pouce n'était pas raisonnable.
//
// Aucune chaîne de compilation : trois fichiers, ouverts tels quels par le
// navigateur. Les droits sont ceux du serveur ; masquer un bouton ici
// n'interdit rien, c'est la base qui décide.

const URL_SUPABASE = 'https://xflrfpmsatikglixxtxs.supabase.co';
const CLE_PUBLIQUE = 'sb_publishable__o--lkXqrhp8MvCruh5aCA_AoBSlLLB';

const bd = supabase.createClient(URL_SUPABASE, CLE_PUBLIQUE);

// --- Petits outils ---------------------------------------------------------

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Tout ce qui vient de la base est saisi par des humains : jamais dans le HTML
// sans passer par ici.
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fcfa = (n) => String(n ?? 0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' F';

// L'argent d'UN COMMERCE (ventes, prix, marges) s'écrit dans SA monnaie : en franc, tel quel ; au Ghana, en cedis avec deux décimales
// (la base garde les pesewas : 12345 -> « 123,45 GH₵ »). Les montants de la plateforme (abonnements) restent en francs : fcfa().
const MONNAIES_CMS = { GHS: { symbole: 'GH₵', dec: 2 } };
const FRANC_CMS = { symbole: 'F', dec: 0 };
let monnaieCommerce = FRANC_CMS;
const monnaieDe = (code) => MONNAIES_CMS[code] ?? FRANC_CMS;
const reglerMonnaie = (code) => { monnaieCommerce = monnaieDe(code); };
const argent = (n, m = monnaieCommerce) => {
  if (n == null) return '—';
  const v = Number(n);
  const f = 10 ** m.dec, a = Math.abs(v);
  const entier = Math.floor(a / f);
  const en = window.MONDJE_LANGUE === 'en';
  const milliers = String(entier).replace(/\B(?=(\d{3})+(?!\d))/g, en && m.dec ? ',' : ' ');
  const decimales = m.dec ? (en ? '.' : ',') + String(Math.round(a - entier * f)).padStart(m.dec, '0') : '';
  return (v < 0 ? '-' : '') + milliers + decimales + ' ' + m.symbole;
};
// Ce que quelqu'un tape (« 12,50 ») devient la plus petite unité (1250) ; vide ou illisible -> NaN.
const montantSaisi = (txt, m = monnaieCommerce) => {
  const s = String(txt ?? '').replace(/[^\d.,-]/g, '');
  if (!/\d/.test(s)) return NaN;
  if (!m.dec) return parseInt(s, 10);
  const dernier = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  const apres = dernier >= 0 ? s.slice(dernier + 1) : '';
  const decimal = dernier >= 0 && apres.length >= 1 && apres.length <= m.dec;
  const entier = (decimal ? s.slice(0, dernier) : s).replace(/[.,]/g, '');
  return Math.round(Number(decimal ? entier + '.' + apres : entier) * 10 ** m.dec);
};
const jour = (iso) => (iso ? new Date(iso).toLocaleDateString((window.MONDJE_LOCALE || 'fr-FR')) : '—');
const quand = (iso) => new Date(iso).toLocaleString((window.MONDJE_LOCALE || 'fr-FR'),
  { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const TYPE_COMMERCE = {
  restauration: 'Restauration (tables)',
  boutique: 'Boutique',
  marche: 'Marché',
  vente_directe: 'Vente directe',
  location: 'Location',
  clinique: 'Clinique',
  atelier: 'Atelier',
};

const TAILLE_BOUTIQUE = {
  petite: 'Petite surface', moyenne: 'Surface moyenne', grande: 'Grande surface',
};

// Les mêmes activités que l'application (maquis/src/activites.ts) : sans elles, corriger un produit de boulangerie ici lui retirerait son activité.
const ACTIVITES = {
  bar_maquis: 'Bar / Maquis', restaurant: 'Restaurant', boutique: 'Boutique',
  boulangerie: 'Boulangerie, pâtisserie', marche: 'Marché', boucherie: 'Boucherie, poissonnerie', depot_boissons: 'Dépôt de boissons',
  quincaillerie: 'Quincaillerie, matériaux', cosmetiques: 'Cosmétiques, bijouterie', papeterie: 'Papeterie, librairie',
  telephonie: 'Téléphones et accessoires', vetements: 'Vêtements, friperie, chaussures', pieces_auto: 'Pièces auto et moto',
};

const MODES = {
  especes: 'Espèces', wave: 'Wave', orange_money: 'Orange Money',
  mtn_momo: 'MTN MoMo', moov_money: 'Moov Money', virement: 'Virement',
  offert: 'Mois offert',
};

const ETATS = {
  a_jour: ['À jour', 'ok'],
  echeance_proche: ['Échéance proche', 'accent'],
  expire: ['Expiré', 'danger'],
  jamais_paye: ['Jamais payé', 'danger'],
  suspendu: ['Suspendu', 'danger'],
};

const ACTIONS = {
  commerce_ouvert: 'Commerce ouvert',
  commerce_suspendu: 'Commerce suspendu',
  commerce_reactive: 'Commerce rouvert',
  formule_changee: 'Niveau changé',
  abonnement_encaisse: 'Abonnement encaissé',
  reinitialisation_code: 'Code secret réinitialisé',
  stock_charge: 'Stock chargé par Mon Djê',
  admin_cree: 'Compte d’équipe créé',
  admin_desactive: 'Accès d’un administrateur bloqué',
  admin_reactive: 'Accès d’un administrateur rendu',
};

const etiquette = (etat) => {
  const [libelle, couleur] = ETATS[etat] ?? [etat, 'accent'];
  return `<span class="etiquette ${couleur}">${esc(libelle)}</span>`;
};

const barre = (part) =>
  `<div class="barre"><span style="width:${Math.max(2, Math.min(100, Math.round(part * 100)))}%"></span></div>`;

function echoue(e) {
  console.error(e);
  alert(e?.message ?? 'Opération impossible. Vérifie ta connexion.');
}

// Les fonctions serveur répondent leur motif en français dans le corps ; la
// bibliothèque Supabase, elle, ne remonte que « non-2xx status code ». Sans
// cette lecture, un refus devient une énigme.
async function appelerFonction(nom, corps) {
  const { data, error } = await bd.functions.invoke(nom, { body: corps });
  if (!error) return data;
  const detail = await error.context?.json?.().catch(() => null);
  throw new Error(detail?.erreur ?? error.message ?? 'Erreur du serveur');
}

// --- Fiches ----------------------------------------------------------------
//
// Une fiche prend toute la page, comme dans l'application du téléphone : on
// traite un dossier, on ne le lit pas dans un coin pendant que la liste
// continue de réclamer l'attention. « Retour » ramène à la liste.

function ouvrirPanneau(titre, html) {
  $('#titrePage').textContent = titre;
  $('#actionsPage').innerHTML = '<button class="bouton sombre" id="retourListe">Retour</button>';
  $('#page').innerHTML = html;
  $('#retourListe').addEventListener('click', () => aller(pageCourante));
  window.scrollTo(0, 0);
}

// --- Session ---------------------------------------------------------------

let moi = null;   // { user, nom, role }

// Toujours la même main derrière le même clavier : l'adresse revient d'une
// fois sur l'autre. Le mot de passe, lui, ne reste jamais nulle part.
const ADRESSE_RETENUE = 'mondje_adresse';
$('#email').value = localStorage.getItem(ADRESSE_RETENUE) ?? '';
if ($('#email').value) $('#motDePasse').focus();

$('#formConnexion').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#erreurConnexion').textContent = '';
  const adresse = $('#email').value.trim();
  const { error } = await bd.auth.signInWithPassword({
    email: adresse,
    password: $('#motDePasse').value,
  });
  if (error) {
    $('#erreurConnexion').textContent = 'Adresse ou mot de passe incorrect.';
    return;
  }
  localStorage.setItem(ADRESSE_RETENUE, adresse);
  demarrer();
});

$('#deconnexion').addEventListener('click', async () => {
  await bd.auth.signOut();
  location.reload();
});

async function demarrer() {
  const { data: { user } } = await bd.auth.getUser();
  if (!user) return;

  // Un commerçant qui tomberait sur cette adresse n'y a rien à faire : la
  // base ne lui rendra aucune ligne, autant le lui dire tout de suite.
  const { data } = await bd.from('admin_plateforme')
    .select('nom, role, actif').eq('user_id', user.id).maybeSingle();
  if (!data || !data.actif) {
    $('#erreurConnexion').textContent =
      "Ce compte n'appartient pas à l'équipe Mon Djê. Les commerçants travaillent depuis l'application.";
    await bd.auth.signOut();
    return;
  }

  moi = { user, nom: data.nom, role: data.role };
  $('#connexion').classList.add('cache');
  $('#app').classList.remove('cache');
  $('#moi').innerHTML =
    `${esc(data.nom ?? user.email)}<br>${data.role === 'super_admin' ? 'Super administrateur' : 'Administrateur'}`;
  construireMenu();
  aller('accueil');
}

// --- Navigation ------------------------------------------------------------

const PAGES = {
  accueil: { titre: 'Tableau de bord', rendre: pageAccueil },
  dossiers: { titre: 'Demandes d’ouverture', rendre: pageDossiers },
  commerces: { titre: 'Commerces', rendre: pageCommerces },
  comptesDemo: { titre: 'Compte DEMO', rendre: pageComptesDemo },
  abonnements: { titre: 'Abonnements', rendre: pageAbonnements },
  usage: { titre: 'Usage', rendre: pageUsage },
  catalogue: { titre: 'Catalogue', rendre: pageCatalogue },
  propositions: { titre: 'Produits proposés', rendre: pagePropositions },
  messages: { titre: 'Messages', rendre: pageMessages },
  idees: { titre: 'Idées du site', rendre: pageIdees },
  activites: { titre: 'Activités demandées', rendre: pageActivitesDemandees },
  visites: { titre: 'Visites du site', rendre: pageVisites },
  journal: { titre: 'Journal des interventions', rendre: pageJournal },
  equipe: { titre: 'Équipe et niveaux', rendre: pageEquipe },
};

let pageCourante = 'accueil';

function construireMenu() {
  $('#nav').innerHTML = Object.entries(PAGES).map(([cle, p]) =>
    `<button class="onglet" data-page="${cle}">
       <span>${esc(p.titre)}</span><span class="pastille cache" data-pastille="${cle}"></span>
     </button>`).join('');
  $$('#nav .onglet').forEach((b) =>
    b.addEventListener('click', () => aller(b.dataset.page)));
}

async function aller(cle) {
  pageCourante = cle;
  reglerMonnaie(null);
  $$('#nav .onglet').forEach((b) => b.classList.toggle('actif', b.dataset.page === cle));
  $('#titrePage').textContent = PAGES[cle].titre;
  $('#actionsPage').innerHTML = '';
  $('#page').innerHTML = '<p class="info">Chargement…</p>';
  try {
    await PAGES[cle].rendre();
  } catch (e) {
    echoue(e);
    $('#page').innerHTML = '<p class="erreur">Chargement impossible.</p>';
  }
  rafraichirPastilles();
}

// Ce qui attend quelqu'un : demandes, produits proposés, messages non lus.
async function rafraichirPastilles() {
  const [d, p, m, i, a, ad] = await Promise.all([
    bd.from('demande_ouverture').select('id', { count: 'exact', head: true }).eq('statut', 'en_attente'),
    bd.from('proposition_produit').select('id', { count: 'exact', head: true }).eq('statut', 'en_attente'),
    bd.from('message').select('id', { count: 'exact', head: true }).eq('de_l_equipe', false).is('lu_le', null),
    bd.from('suggestion').select('id', { count: 'exact', head: true }).is('reponse', null),
    bd.from('abonnement_declaration').select('id', { count: 'exact', head: true }).eq('statut', 'declaree'),
    bd.from('demande_activite').select('id', { count: 'exact', head: true }).is('lue_le', null),
  ]);
  const poser = (cle, n) => {
    const e = $(`[data-pastille="${cle}"]`);
    if (!e) return;
    e.textContent = n;
    e.classList.toggle('cache', !n);
  };
  poser('dossiers', d.count ?? 0);
  poser('propositions', p.count ?? 0);
  poser('messages', m.count ?? 0);
  poser('idees', i.count ?? 0);
  poser('activites', ad.count ?? 0);
  poser('abonnements', a.count ?? 0);
}

// --- Tableau de bord -------------------------------------------------------

async function pageAccueil() {
  const [etats, paiements, commerces, usage] = await Promise.all([
    bd.from('abonnement_etat').select('*').order('nom'),
    bd.from('abonnement_paiement').select('structure_id, montant, cree_le'),
    bd.from('structure').select('id, nom, ville, type_commerce, actif, est_test'),
    bd.from('usage_commerce').select('*'),
  ]);
  // Un commerce de test n'est pas un client : on l'exclut de toutes les statistiques de l'équipe.
  const idsReels = new Set((commerces.data ?? []).filter((c) => !c.est_test).map((c) => c.id));
  const silencieux = (usage.data ?? [])
    .filter((l) => idsReels.has(l.structure_id) && l.actif && [1, 2, 0].includes(etatUsage(l).rang));
  const lignes = (etats.data ?? []).filter((l) => idsReels.has(l.structure_id));
  const ouverts = (commerces.data ?? []).filter((c) => !c.est_test && c.actif);
  const aRelancer = lignes.filter((l) => l.etat === 'expire' || l.etat === 'jamais_paye');
  const attendu = lignes.filter((l) => l.actif).reduce((n, l) => n + (l.prix_mensuel ?? 0), 0);

  // Recette par mois, calculée ici (et non via la vue abonnement_recette) pour pouvoir exclure les commerces de test.
  const recettes = Object.entries((paiements.data ?? [])
    .filter((p) => idsReels.has(p.structure_id))
    .reduce((acc, p) => {
      const mois = p.cree_le.slice(0, 7);
      const r = (acc[mois] ??= { mois, total: 0, nb_paiements: 0, commerces: new Set() });
      r.total += p.montant; r.nb_paiements++; r.commerces.add(p.structure_id);
      return acc;
    }, {}))
    .map(([, r]) => ({ mois: r.mois, total: r.total, nb_paiements: r.nb_paiements, nb_commerces: r.commerces.size }))
    .sort((a, b) => b.mois.localeCompare(a.mois))
    .slice(0, 6);
  const moisCourant = new Date().toISOString().slice(0, 7);
  const recetteDuMois = recettes.find((r) => r.mois === moisCourant)?.total ?? 0;

  const parType = compter(ouverts, (c) => TYPE_COMMERCE[c.type_commerce] ?? c.type_commerce);
  const parVille = compter(ouverts, (c) => (c.ville ?? 'Ville non renseignée').trim());
  const sommetType = parType[0]?.[1] ?? 1;
  const sommetVille = parVille[0]?.[1] ?? 1;

  $('#page').innerHTML = `
    <div class="grille">
      <div class="carte">
        <div class="info">Commerces ouverts</div>
        <div class="gros">${ouverts.length}</div>
      </div>
      <div class="carte">
        <div class="info">Attendu par mois</div>
        <div class="gros">${fcfa(attendu)}</div>
      </div>
      <div class="carte ${recetteDuMois ? 'ok' : ''}">
        <div class="info">Encaissé ce mois-ci</div>
        <div class="gros">${fcfa(recetteDuMois)}</div>
      </div>
      <div class="carte ${aRelancer.length ? 'danger' : ''}">
        <div class="info">À relancer</div>
        <div class="gros">${aRelancer.length}</div>
        <div class="info">expiré ou jamais payé</div>
      </div>
      <div class="carte ${silencieux.length ? 'danger' : ''}" style="cursor:pointer" onclick="aller('usage')">
        <div class="info">Silencieux</div>
        <div class="gros">${silencieux.length}</div>
        <div class="info">sans vente depuis 7 jours ou plus</div>
      </div>
    </div>

    <h2 style="margin-top:24px">Par secteur d'activité</h2>
    ${parType.map(([nom, n]) => `
      <div class="carte">
        <div class="rangee"><span class="nom">${esc(nom)}</span><span class="nom">${n}</span></div>
        <div style="margin-top:8px">${barre(n / sommetType)}</div>
      </div>`).join('') || '<p class="info">Aucun commerce ouvert.</p>'}

    <h2 style="margin-top:24px">Par ville</h2>
    ${parVille.map(([nom, n]) => `
      <div class="carte">
        <div class="rangee"><span class="nom">${esc(nom)}</span><span class="nom">${n}</span></div>
        <div style="margin-top:8px">${barre(n / sommetVille)}</div>
      </div>`).join('')}

    <h2 style="margin-top:24px">Où sont nos abonnés</h2>
    <div class="carte-ci" id="carteCI">
      <img src="../carte-ci.jpg" alt="Carte de la Côte d'Ivoire" />
    </div>

    <h2 style="margin-top:24px">Recette encaissée</h2>
    ${recettes.map((r) => `
      <div class="carte">
        <div class="rangee">
          <span class="nom">${esc(r.mois)}</span>
          <span class="nom">${fcfa(r.total)}</span>
        </div>
        <div class="info">${r.nb_commerces} commerce(s) · ${r.nb_paiements} versement(s)</div>
      </div>`).join('') || '<p class="info">Aucun versement enregistré.</p>'}`;

  poserPoints(parVille);
}

const compter = (liste, clef) => Object.entries(
  liste.reduce((acc, x) => { const c = clef(x); acc[c] = (acc[c] ?? 0) + 1; return acc; }, {})
).sort((a, b) => b[1] - a[1]);

// Un point par ville sur la carte. Une ville que la carte ne connaît pas reste
// comptée dans la liste de gauche : aucun abonné ne disparaît.
function poserPoints(parVille) {
  const zone = $('#carteCI');
  if (!zone) return;
  for (const [ville, n] of parVille) {
    const place = trouverVille(ville);
    if (!place) continue;
    const point = document.createElement('div');
    point.className = 'point';
    point.style.left = `${place.x * 100}%`;
    point.style.top = `${place.y * 100}%`;
    point.textContent = n;
    point.title = `${ville} : ${n} commerce(s)`;
    zone.appendChild(point);
  }
}

// --- Demandes d'ouverture --------------------------------------------------

async function pageDossiers() {
  // Une demande traitée quitte cette liste : acceptée, elle devient un commerce (module Commerces, « Comptes validés ») ;
  // refusée, elle y attend sous « Comptes rejetés », où on peut encore la valider si le commerce se justifie.
  const { data } = await bd.from('demande_ouverture').select('*').eq('statut', 'en_attente')
    .order('cree_le', { ascending: false }).limit(200);
  const demandes = data ?? [];

  // Deux demandes en attente pour le même commerce (même nom, même ville, même numéro) : sans doute une demande envoyée deux fois.
  const cle = (d) => [d.nom_commerce, d.ville].map((x) => String(x ?? '').trim().toLowerCase()).join('|') + '|' + String(d.telephone ?? '').replace(/\D/g, '');
  const comptes = {};
  demandes.forEach((d) => { comptes[cle(d)] = (comptes[cle(d)] ?? 0) + 1; });
  const doublon = (d) => comptes[cle(d)] > 1;

  $('#page').innerHTML = tableau(
    ['Commerce', 'Type', 'Ville', 'Propriétaire', 'Reçue le', 'État'],
    demandes.map((d) => ({
      id: d.id,
      cellules: [
        esc(d.nom_commerce),
        esc(TYPE_COMMERCE[d.type_commerce] ?? d.type_commerce),
        esc(d.commune ? `${d.ville} — ${d.commune}` : d.ville),
        `${esc(d.nom_proprietaire)}<div class="info">${esc(d.telephone)}</div>`,
        jour(d.cree_le),
        (d.statut === 'en_attente' ? '<span class="etiquette accent">En attente</span>'
          : d.statut === 'acceptee' ? '<span class="etiquette ok">Acceptée</span>'
          : '<span class="etiquette danger">Refusée</span>')
          + (doublon(d) ? ' <span class="etiquette danger">Doublon possible</span>' : ''),
      ],
    })),
    'Aucune demande en attente.'
  );

  brancherLignes((id) => ficheDemande(demandes.find((d) => d.id === id), doublon(demandes.find((d) => d.id === id))));
}

function ficheDemande(d, doublon = false) {
  const enAttente = d.statut === 'en_attente';
  ouvrirPanneau(d.nom_commerce, `
    ${doublon ? `<div class="carte danger"><div class="nom">Doublon possible</div>
      <p class="info">Une autre demande en attente porte le même nom de commerce, la même ville et le même numéro. Accepte-en une seule, et refuse l'autre avec le motif « envoyée deux fois ».</p></div>` : ''}
    ${champLecture('Type', TYPE_COMMERCE[d.type_commerce] ?? d.type_commerce)}
    ${d.taille_boutique ? champLecture('Taille', TAILLE_BOUTIQUE[d.taille_boutique] ?? d.taille_boutique) : ''}
    ${champLecture('Ville', d.commune ? `${d.ville} — ${d.commune}` : d.ville)}
    ${d.formule_souhaitee ? champLecture('Niveau choisi', NIVEAUX[d.formule_souhaitee] ?? d.formule_souhaitee) : ''}
    ${champLecture('Propriétaire', d.nom_proprietaire)}
    ${champLecture('WhatsApp', d.telephone)}
    ${champLecture('E-mail', d.email)}
    ${champLecture('Message', d.message)}
    ${d.parrain_nom ? champLecture('Parrainé par', `${d.parrain_nom} (code ${d.code_parrain}) — un mois offert à son premier paiement`) : ''}
    ${champLecture('Conditions acceptées', `version ${d.cgu_version}, le ${jour(d.cree_le)}`)}
    ${d.motif_refus ? champLecture('Motif du refus', d.motif_refus) : ''}
    ${enAttente ? `
      <div class="carte accent">
        <p class="info">
          Accepter crée le commerce et le compte du propriétaire. Les
          identifiants ne s'affichent qu'une fois : garde l'écran ouvert le
          temps de les envoyer sur son WhatsApp.
        </p>
        <button class="bouton ok" id="accepter">Accepter et créer le commerce</button>
      </div>
      <label>Motif du refus
        <input id="motif" placeholder="Ex : commerce déjà inscrit" />
      </label>
      <button class="bouton danger" id="refuser">Refuser la demande</button>
    ` : ''}
  `);

  if (!enAttente) return;

  $('#accepter').addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      const { data, error } = await bd.functions.invoke('creer-commerce', {
        body: { demande_id: d.id },
      });
      if (error) throw error;
      const code = data.code_secret ?? data.code_secret_provisoire;
      const numero = numeroWhatsApp(d.telephone);
      const bienvenue = messageBienvenue(d);
      const identifiants = messageIdentifiants(d, data.code_commerce, data.code_employe, code);
      const envoi = (message) => numero
        ? `<a class="bouton ok" style="display:inline-block;text-decoration:none" href="https://wa.me/${numero}?text=${encodeURIComponent(message)}" target="_blank" rel="noopener">Envoyer par WhatsApp</a>`
        : '<span class="info">Pas de numéro WhatsApp valide : utilise « Copier ».</span>';
      ouvrirPanneau('Commerce ouvert', `
        <div class="carte ok">
          ${champLecture('Code commerce', data.code_commerce)}
          ${champLecture('N° d’employé', data.code_employe)}
          ${champLecture('Code secret provisoire', code)}
        </div>
        <p class="erreur">
          Le code secret ne sera plus jamais affiché. Envoie les deux messages
          maintenant sur le WhatsApp du propriétaire (${esc(d.telephone)}), avant
          de quitter cette page.
        </p>
        <h3 style="margin:18px 0 6px">1. Message de bienvenue</h3>
        <p class="info">Installation, premiers pas, offre du pilote. Sans aucun code : on peut le renvoyer à volonté.</p>
        <pre class="message-type">${esc(bienvenue)}</pre>
        <div class="actions">${envoi(bienvenue)} <button class="bouton sombre" id="copierBienvenue">Copier</button></div>
        <h3 style="margin:22px 0 6px">2. Message des identifiants</h3>
        <p class="info">À envoyer à part, juste après : le code secret n'est pas mélangé au reste.</p>
        <pre class="message-type">${esc(identifiants)}</pre>
        <div class="actions">${envoi(identifiants)} <button class="bouton sombre" id="copierIdentifiants">Copier</button></div>
      `);
      const copier = (id, message) => $(id).addEventListener('click', async (ev) => {
        try { await navigator.clipboard.writeText(message); ev.target.textContent = 'Copié'; }
        catch { ev.target.textContent = 'Copie refusée par le navigateur'; }
      });
      copier('#copierBienvenue', bienvenue);
      copier('#copierIdentifiants', identifiants);
    } catch (err) {
      echoue(err);
      e.target.disabled = false;
    }
  });

  $('#refuser').addEventListener('click', async (e) => {
    const motif = $('#motif').value.trim();
    if (motif.length < 3) return alert('Indique un motif : le commerçant le lira.');
    e.target.disabled = true;
    const { error } = await bd.from('demande_ouverture')
      .update({ statut: 'refusee', motif_refus: motif }).eq('id', d.id);
    if (error) { echoue(error); e.target.disabled = false; return; }
    aller('dossiers');
  });
}

// --- Commerces -------------------------------------------------------------

// Depuis que l'acceptation des conditions garde son auteur, deux chemins
// relient structure et membre. Il faut donc nommer celui qu'on veut, sinon
// PostgREST refuse la jointure.
//
// Et le refus se lisait nulle part : l'erreur était jetée à la poubelle, la
// liste s'affichait vide, et on cherchait une panne de données. Une requête
// qui échoue doit le dire.
// Une ligne de tableau pour un commerce (réutilisée par la page Commerces et par Compte DEMO).
function ligneCommerce(c) {
  return {
    id: c.id,
    classe: c.est_test ? 'compte-test' : 'compte-client',
    cellules: [
      `${esc(c.nom)}<div class="info">${esc(c.membre.find((m) => m.roles.includes('proprietaire') && m.actif)?.nom ?? '')}</div>`,
      c.est_test ? '<span class="etiquette test">Compte de test</span>' : '<span class="etiquette ok">Compte client</span>',
      `<code>${esc(c.code)}</code>`,
      esc(TYPE_COMMERCE[c.type_commerce] ?? c.type_commerce),
      esc(c.ville ?? '—'),
      c.membre.filter((m) => m.actif).length,
      c.actif ? '<span class="etiquette ok">Ouvert</span>' : '<span class="etiquette danger">Suspendu</span>',
    ],
  };
}

async function chargerCommerces() {
  const { data, error } = await bd.from('structure')
    .select('id, nom, code, type_commerce, taille_boutique, ville, commune, telephone, telephone_fixe, pays, devise, actif, est_test, formule, abonnement_actif_jusquau, cree_le, membre!membre_structure_id_fkey(id, nom, code_employe, roles, fonction, actif)')
    .order('nom');
  if (error) throw error;
  return data ?? [];
}

async function pageCommerces() {
  // Les comptes DEMO et de test ont leur propre module (Compte DEMO) : ici, uniquement les vrais clients.
  const commerces = (await chargerCommerces()).filter((c) => !c.est_test);
  const { data: rejetees } = await bd.from('demande_ouverture').select('*').eq('statut', 'refusee')
    .order('cree_le', { ascending: false }).limit(200);
  const refus = rejetees ?? [];

  // Deux listes : les comptes validés (les commerces) et les comptes rejetés (les demandes refusées).
  const dessinerRejetes = () => {
    $('#listeCommerces').innerHTML = tableau(
      ['Commerce', 'Type', 'Ville', 'Propriétaire', 'Reçue le', 'Motif du refus'],
      refus.map((d) => ({
        id: d.id,
        cellules: [
          esc(d.nom_commerce),
          esc(TYPE_COMMERCE[d.type_commerce] ?? d.type_commerce),
          esc(d.commune ? `${d.ville} — ${d.commune}` : d.ville),
          `${esc(d.nom_proprietaire)}<div class="info">${esc(d.telephone)}</div>`,
          jour(d.cree_le),
          esc(d.motif_refus ?? '—'),
        ],
      })),
      'Aucun compte rejeté.'
    );
    brancherLignes((id) => ficheRejetee(refus.find((d) => d.id === id)));
  };
  const dessinerValides = () => {
    $('#listeCommerces').innerHTML = tableau(
      ['Commerce', 'Compte', 'Code', 'Type', 'Ville', 'Comptes', 'État'],
      commerces.map(ligneCommerce),
      'Aucun commerce.'
    );
    brancherLignes((id) => ficheCommerce(commerces.find((c) => c.id === id)));
  };

  $('#page').innerHTML = `
    <div class="actions" style="margin-bottom:12px">
      <button class="bouton" id="ongletValides">Comptes validés (${commerces.length})</button>
      <button class="bouton sombre" id="ongletRejetes">Comptes rejetés (${refus.length})</button>
    </div>
    <div id="listeCommerces"></div>`;
  const choisir = (rejetes) => {
    $('#ongletValides').classList.toggle('sombre', rejetes);
    $('#ongletRejetes').classList.toggle('sombre', !rejetes);
    (rejetes ? dessinerRejetes : dessinerValides)();
  };
  $('#ongletValides').addEventListener('click', () => choisir(false));
  $('#ongletRejetes').addEventListener('click', () => choisir(true));
  choisir(false);
}

// Les comptes DEMO et de test, à part des vrais commerces : ceux qui servent aux essais, aux tournages et aux formations.
async function pageComptesDemo() {
  const commerces = (await chargerCommerces()).filter((c) => c.est_test).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  $('#page').innerHTML = `
    <p class="info">Comptes marqués « test » (créés pour les essais, les tournages et la formation) : jamais de vrai client ici.</p>
    ${tableau(['Commerce', 'Compte', 'Code', 'Type', 'Ville', 'Comptes', 'État'], commerces.map(ligneCommerce), 'Aucun compte DEMO ou de test.')}`;
  brancherLignes((id) => ficheCommerce(commerces.find((c) => c.id === id)));
}

// Un compte rejeté peut être validé si le commerce se justifie : la demande repasse « en attente » et suit le parcours normal
// (accepter crée le commerce et le compte du propriétaire). Rien n'est effacé : le motif du refus reste lisible dans la fiche.
function ficheRejetee(d) {
  ouvrirPanneau(d.nom_commerce + ' — compte rejeté', `
    <div class="carte danger">
      ${champLecture('Motif du refus', d.motif_refus)}
    </div>
    ${champLecture('Type', TYPE_COMMERCE[d.type_commerce] ?? d.type_commerce)}
    ${champLecture('Ville', d.commune ? `${d.ville} — ${d.commune}` : d.ville)}
    ${champLecture('Propriétaire', d.nom_proprietaire)}
    ${champLecture('WhatsApp', d.telephone)}
    ${champLecture('E-mail', d.email)}
    ${champLecture('Message', d.message)}
    <div class="carte accent">
      <p class="info">
        Le commerce s'est justifié ? Valide-le : la demande revient en attente et tu peux alors créer son commerce.
      </p>
      <button class="bouton ok" id="revalider">Valider ce compte</button>
    </div>
  `);
  $('#revalider').addEventListener('click', async (e) => {
    if (!confirm(`Valider « ${d.nom_commerce} » malgré le refus ?`)) return;
    e.target.disabled = true;
    const { error } = await bd.from('demande_ouverture')
      .update({ statut: 'en_attente' }).eq('id', d.id);
    if (error) { echoue(error); e.target.disabled = false; return; }
    ficheDemande({ ...d, statut: 'en_attente' });
  });
}

async function ficheCommerce(c) {
  reglerMonnaie(c.devise);
  const il_y_a_30 = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const [etat, formules, paiements, interventions, visites] = await Promise.all([
    bd.from('abonnement_etat').select('*').eq('structure_id', c.id).maybeSingle(),
    bd.from('formule_abonnement').select('*').eq('actif', true).order('rang'),
    bd.from('abonnement_paiement').select('*').eq('structure_id', c.id)
      .order('cree_le', { ascending: false }).limit(12),
    bd.from('journal_lisible').select('*').eq('structure_id', c.id)
      .order('cree_le', { ascending: false }).limit(30),
    bd.from('vitrine_stat').select('visites, whatsapp, appels')
      .eq('structure_id', c.id).gte('jour', il_y_a_30),
  ]);
  const e = etat.data;
  const audience = (visites.data ?? []).reduce(
    (t, j) => ({ v: t.v + j.visites, w: t.w + j.whatsapp, a: t.a + j.appels }), { v: 0, w: 0, a: 0 });

  ouvrirPanneau(c.nom, `
    <div class="carte ${c.actif ? '' : 'danger'}">
      ${champLecture('Code commerce', c.code)}
      ${champLecture('Type', TYPE_COMMERCE[c.type_commerce] ?? c.type_commerce)}
      ${c.taille_boutique ? champLecture('Taille', TAILLE_BOUTIQUE[c.taille_boutique] ?? c.taille_boutique) : ''}
      ${champLecture('Ville', c.commune ? `${c.ville} — ${c.commune}` : c.ville)}
      ${champLecture('WhatsApp', c.telephone)}
      ${champLecture('Téléphone fixe', c.telephone_fixe)}
      ${champLecture('Ouvert le', jour(c.cree_le))}
      ${champLecture('Page publique (30 jours)',
        `${audience.v} visite(s) · ${audience.w} WhatsApp · ${audience.a} appel(s)`)}
    </div>

    <h3>Comptes</h3>
    <p class="info">
      Mon Djê ne garde aucun code secret : c'est ce qui permet au commerçant de
      dire « seule ma caissière a pu saisir cette vente ». Quand quelqu'un perd
      le sien, on en tire un nouveau — l'ancien meurt aussitôt.
    </p>
    ${c.membre.slice().sort((a, b) => a.code_employe - b.code_employe).map((m) => `
      <div class="carte" style="${m.actif ? '' : 'opacity:.5'}">
        <div class="rangee">
          <span class="nom">${String(m.code_employe).padStart(2, '0')} · ${esc(m.nom)}</span>
          <span class="info">${esc(m.roles.includes('autre') && m.fonction ? m.fonction : m.roles.join(', '))}${m.actif ? '' : ' · désactivé'}</span>
        </div>
        ${m.actif ? `<button class="bouton sombre petit" data-recoder="${esc(m.id)}"
          data-nom="${esc(m.nom)}" style="margin-top:8px">Nouveau code secret</button>` : ''}
      </div>`).join('')}

    <div class="carte ${e?.cgu_version === CGU_COURANTE ? '' : 'accent'}">
      <div class="info">Conditions d'utilisation</div>
      <div class="nom">${e?.cgu_version
        ? (e.cgu_version === CGU_COURANTE
            ? `À jour · acceptées le ${jour(e.cgu_acceptee_le)}`
            : `Version ${esc(e.cgu_version)} — pas encore la dernière`)
        : 'Jamais acceptées'}</div>
      ${e?.cgu_version === CGU_COURANTE ? '' : `<p class="info">
        Ce commerce n'a pas accepté les articles sur ce que l'équipe peut voir,
        sur nos conseils et sur sa page publique. Le rappel s'affiche sur son
        écran d'accueil ; s'il tarde, appelle-le.
      </p>`}
    </div>

    <h3>Son commerce au jour le jour</h3>
    <button class="bouton sombre" id="voirCarte">Carte et stock</button>
    <button class="bouton sombre" id="voirActivite">Historique de l'activité</button>
    <button class="bouton sombre" id="voirRapport">Rapport</button>
    <button class="bouton sombre" id="voirAnalyses">Analyses IA</button>
    <p class="info">
      Nous pouvons charger ses produits et son stock à sa demande. Une entrée
      saisie ici porte le nom de Mon Djê, jamais le sien.
    </p>

    <h3>Abonnement</h3>
    <div class="carte">
      <div class="rangee">
        <span class="nom">${esc(NIVEAUX[c.formule] ?? e?.formule_libelle ?? 'Sans niveau')}</span>
        ${etiquette(e?.etat ?? 'jamais_paye')}
      </div>
      <div class="info">
        ${e?.prix_mensuel != null ? `${fcfa(e.prix_mensuel)} par mois · ` : ''}
        ${e?.jusquau ? `payé jusqu'au ${jour(e.jusquau)}` : 'aucun paiement enregistré'}
      </div>
      <div class="info">Total encaissé : ${fcfa(e?.total_encaisse ?? 0)}</div>
    </div>

    <label>Niveau
      <select id="formule">
        ${(formules.data ?? []).map((f) =>
          `<option value="${esc(f.code)}" ${f.code === c.formule ? 'selected' : ''}>
             ${esc(f.libelle)} — ${fcfa(f.prix_mensuel)}/mois
           </option>`).join('')}
      </select>
    </label>

    <div class="ligne-champs">
      <label>Mois payés<input id="mois" type="number" min="1" max="24" value="1" /></label>
      <label>Montant reçu<input id="montant" type="number" min="0" value="${e?.prix_mensuel ?? 0}" /></label>
    </div>
    <label>Moyen de paiement
      <select id="mode">
        ${Object.entries(MODES).filter(([m]) => m !== 'offert')
          .map(([m, l]) => `<option value="${m}">${l}</option>`).join('')}
      </select>
    </label>
    <label>Référence (facultatif)<input id="reference" /></label>
    <button class="bouton ok" id="encaisser">Enregistrer le paiement</button>
    <button class="bouton sombre" id="offrir">Offrir un mois</button>

    <h3 style="margin-top:24px">Versements</h3>
    ${(paiements.data ?? []).map((p) => `
      <div class="carte">
        <div class="rangee">
          <span class="nom">${fcfa(p.montant)}</span>
          <span class="info">${quand(p.cree_le)}</span>
        </div>
        <div class="info">
          ${p.mois} mois · ${esc(MODES[p.mode] ?? p.mode)} · jusqu'au ${jour(p.periode_fin)}
          ${p.reference ? ` · ${esc(p.reference)}` : ''}
        </div>
      </div>`).join('') || '<p class="info">Aucun versement.</p>'}

    <h3 style="margin-top:24px">Historique des interventions</h3>
    ${(interventions.data ?? []).map((l) => `
      <div class="carte">
        <div class="rangee">
          <span class="nom">${esc(ACTIONS[l.action] ?? l.action)}</span>
          <span class="info">${quand(l.cree_le)}</span>
        </div>
        <div class="info">${esc(l.auteur)}${detailJournal(l)}</div>
      </div>`).join('') || '<p class="info">Aucune intervention.</p>'}

    <h3 style="margin-top:24px">Ouverture</h3>
    <button class="bouton ${c.actif ? 'danger' : 'ok'}" id="basculer">
      ${c.actif ? 'Suspendre ce commerce' : 'Rouvrir ce commerce'}
    </button>
    <p class="info">
      ${c.actif
        ? "Suspendre ferme la porte : plus personne ne peut se connecter, mais les ventes, le stock et les factures restent entiers."
        : 'Ce commerce est suspendu : son équipe ne peut pas se connecter.'}
    </p>
  `);

  $('#voirCarte').addEventListener('click', () => ficheCarte(c));
  $('#voirActivite').addEventListener('click', () => ficheActivite(c));
  $('#voirRapport').addEventListener('click', () => ficheRapport(c));
  $('#voirAnalyses').addEventListener('click', () => ficheAnalyses(c));

  $$('[data-recoder]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(`${b.dataset.nom} recevra un nouveau code secret, et l'ancien ne marchera plus. `
                 + `L'intervention est enregistrée au journal. Continuer ?`)) return;
    b.disabled = true;
    try {
      const data = await appelerFonction('reinitialiser-code',
        { structure_id: c.id, membre_id: b.dataset.recoder });
      montrerCode(c, data);
    } catch (e) {
      echoue(e);
      b.disabled = false;
    }
  }));

  $('#formule').addEventListener('change', async (ev) => {
    const { error } = await bd.rpc('admin_changer_formule', {
      p_structure: c.id, p_formule: ev.target.value,
    });
    if (error) return echoue(error);
    ficheCommerce({ ...c, formule: ev.target.value });
  });

  $('#encaisser').addEventListener('click', async (ev) => {
    const mois = parseInt($('#mois').value, 10);
    const montant = parseInt($('#montant').value, 10);
    if (!(mois > 0) || !(montant >= 0)) return alert('Indique la durée et le montant.');
    if (!confirm(`Enregistrer ${fcfa(montant)} pour ${mois} mois ?`)) return;
    ev.target.disabled = true;
    const { data, error } = await bd.rpc('admin_enregistrer_paiement', {
      p_structure: c.id, p_mois: mois, p_montant: montant,
      p_mode: $('#mode').value, p_reference: $('#reference').value.trim() || null,
      p_commentaire: null,
    });
    if (error) { echoue(error); ev.target.disabled = false; return; }
    alert(`Abonnement payé jusqu'au ${jour(data)}.`);
    ficheCommerce(c);
  });

  $('#offrir').addEventListener('click', async (ev) => {
    if (!confirm(`Offrir un mois à ${c.nom} ? Le geste est enregistré à 0 F.`)) return;
    ev.target.disabled = true;
    const { data, error } = await bd.rpc('admin_enregistrer_paiement', {
      p_structure: c.id, p_mois: 1, p_montant: 0, p_mode: 'offert',
      p_reference: null, p_commentaire: 'Mois offert',
    });
    if (error) { echoue(error); ev.target.disabled = false; return; }
    alert(`Mois offert : abonnement valable jusqu'au ${jour(data)}.`);
    ficheCommerce(c);
  });

  $('#basculer').addEventListener('click', async (ev) => {
    const suspendre = c.actif;
    if (!confirm(suspendre
      ? `${c.nom} ne pourra plus se connecter. Rien n'est effacé. Confirmer ?`
      : `${c.nom} pourra de nouveau travailler. Confirmer ?`)) return;
    ev.target.disabled = true;
    const { error } = await bd.rpc('admin_basculer_commerce', {
      p_structure: c.id, p_actif: !suspendre,
      p_motif: suspendre ? 'Suspension depuis le CMS' : null,
    });
    if (error) { echoue(error); ev.target.disabled = false; return; }
    aller('commerces');
  });
}

// --- Abonnements -----------------------------------------------------------

// Les 9 fonctions de « Mes activités » de l'application (maquis/src/screens/MesActivites.tsx) : chacune représente un commerce.
const FONCTIONS = {
  vente: 'Vendre des produits', tables: 'Servir à des tables', location: 'Louer', services: 'Faire des prestations', versements: 'Gérance et abonnements',
  livraison: 'Livrer chez le client', rendezvous: 'Prendre des rendez-vous', fabrication: 'Fabriquer et vendre', elevage: 'Élevage', mobilemoney: 'Mobile Money', couture: 'Couture sur mesure', collecte: 'Acheter aux planteurs', depots: 'Recevoir des objets à traiter',
};

// Les trois niveaux de l'application.
const NIVEAUX = { essentiel: 'Essentiel', intermediaire: 'Intermédiaire', complet: 'Complet' };

// « 19/10/2026 à 14:32:05 » : la seconde sert à retrouver le paiement dans le compte Wave marchand.
const avecSecondes = (iso) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString((window.MONDJE_LOCALE || 'fr-FR'))} à ${d.toLocaleTimeString((window.MONDJE_LOCALE || 'fr-FR'), { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
};

async function pageAbonnements() {
  const [{ data }, { data: structures }] = await Promise.all([
    bd.from('abonnement_etat').select('*').order('nom'),
    bd.from('structure').select('id, est_test'),
  ]);
  const idsReels = new Set((structures ?? []).filter((s) => !s.est_test).map((s) => s.id));
  // Les comptes DEMO et de test n'étant pas des abonnés, on ne les compte pas ici (voir le module Compte DEMO).
  const lignes = (data ?? []).filter((l) => idsReels.has(l.structure_id));
  // Les commerces qui disent avoir payé avec le QR Wave de Mon Djê : rien n'est prolongé tant que l'équipe n'a pas retrouvé le paiement dans le compte Wave.
  const { data: dec, error: errDec } = await bd.from('abonnement_declaration')
    .select('*, structure (nom)').eq('statut', 'declaree').order('declare_le');
  if (errDec) throw errDec;
  const declarations = dec ?? [];
  const { data: plat } = await bd.from('plateforme').select('*').maybeSingle();
  const blocDeclarations = declarations.length
    ? `<h3>Paiements déclarés à vérifier (${declarations.length})</h3>
       <p class="info">Cherche chaque paiement dans le compte Wave de Mon Djê : le montant, le numéro Wave et l'heure. Confirmer prolonge l'abonnement.</p>`
      + declarations.map((d) => `
        <div class="carte">
          <div class="rangee"><span class="nom">${esc(d.structure?.nom ?? d.nom_commerce)}</span><span class="n">${fcfa(d.montant)}</span></div>
          <div class="info">${d.activite ? `<b>Fonction : ${esc(FONCTIONS[d.activite] ?? d.activite)}</b> · ` : `Abonnement${d.formule ? ' <b>' + esc(NIVEAUX[d.formule] ?? d.formule) + '</b>' : ''} · `}${d.mois} mois · déclaré le ${avecSecondes(d.declare_le)}</div>
          <div class="info">Numéro Wave : <b>${esc(d.numero_wave)}</b> · numéro du commerce : ${esc(d.numero_commerce)} · nom déclaré : ${esc(d.nom_commerce)}</div>
          <button class="bouton ok petit" data-confirmer="${esc(d.id)}">Confirmer le paiement</button>
          <button class="bouton danger petit" data-refuser="${esc(d.id)}">Refuser</button>
        </div>`).join('')
    : '';

  const parNiveau = Object.fromEntries(Object.keys(NIVEAUX).map((k) => [k, lignes.filter((l) => l.formule === k).length]));
  const aRisque = lignes.filter((l) => l.formule === 'complet' && (!l.jusquau || l.jusquau < (plat?.lancement_le ?? '9999'))).length;
  const blocPlateforme = `
    <h3>Lancement et niveaux</h3>
    <div class="carte">
      <p class="info">Jusqu'au lancement, tous les commerces ont le Complet gratuitement. À partir de cette date, le Complet se paie : un commerce en Complet qui n'a pas payé garde ses boutons
        pendant le délai ci-dessous, puis retombe en Intermédiaire (rien n'est effacé). Les fonctions supplémentaires de « Mes activités » sont gratuites aux trois niveaux.</p>
      <p class="info"><b>${parNiveau.essentiel}</b> Essentiel · <b>${parNiveau.intermediaire}</b> Intermédiaire · <b>${parNiveau.complet}</b> Complet${plat?.lancement_le ? ` · <b>${aRisque}</b> Complet non payé${aRisque > 1 ? 's' : ''} à la date du lancement` : ''}</p>
      <div class="ligne-champs">
        <label>Date du lancement (vide : pas encore décidé, tout est gratuit)<input id="lancement" type="date" value="${esc(plat?.lancement_le ?? '')}" /></label>
        <label>Délai avant la redescente du Complet (jours)<input id="delai" type="number" min="0" max="365" value="${plat?.delai_redescente_jours ?? 30}" /></label>
      </div>
      <button class="bouton" id="regler">Enregistrer</button>
    </div>`;

  $('#page').innerHTML = blocDeclarations + blocPlateforme + tableau(
    ['Commerce', 'Ville', 'Niveau', 'Prix', 'Payé jusqu’au', 'Total encaissé', 'État'],
    lignes.map((l) => ({
      id: l.structure_id,
      cellules: [
        esc(l.nom),
        esc(l.ville ?? '—'),
        esc(NIVEAUX[l.formule] ?? l.formule_libelle ?? 'Sans niveau'),
        `<span class="n">${fcfa(l.prix_mensuel ?? 0)}</span>`,
        jour(l.jusquau),
        `<span class="n">${fcfa(l.total_encaisse)}</span>`,
        etiquette(l.etat),
      ],
    })),
    'Aucun commerce.'
  );

  $('#regler').addEventListener('click', async (ev) => {
    const lancement = $('#lancement').value || null;
    const delai = parseInt($('#delai').value, 10);
    if (!(delai >= 0)) return alert('Indique le délai en jours.');
    if (!confirm(lancement
      ? `Lancement le ${jour(lancement)} : à partir de cette date, le Complet se paie. ${aRisque} commerce(s) en Complet n'ont pas payé et redescendront en Intermédiaire ${delai} jours après. Confirmer ?`
      : `Pas de date de lancement : tout reste gratuit pour tous les commerces. Confirmer ?`)) return;
    ev.target.disabled = true;
    const r1 = await bd.rpc('admin_regler_plateforme', { p_lancement: lancement, p_prix: plat?.prix_activite ?? 1000 });
    const r2 = r1.error ? r1 : await bd.rpc('admin_regler_delai_redescente', { p_jours: delai });
    const error = r2.error;
    if (error) { echoue(error); ev.target.disabled = false; return; }
    alert('Enregistré.');
    aller('abonnements');
  });
  $$('[data-confirmer]').forEach((b) => b.addEventListener('click', async () => {
    const d = declarations.find((x) => x.id === b.dataset.confirmer);
    const saisie = prompt(`Montant retrouvé dans le compte Wave pour ${d.structure?.nom ?? d.nom_commerce} (déclaré : ${fcfa(d.montant)}) :`, d.montant);
    if (saisie === null) return;
    const montant = parseInt(saisie, 10);
    if (!(montant > 0)) return alert('Indique le montant reçu.');
    const reference = prompt('Référence de la transaction Wave (facultatif) :', '') ?? '';
    if (!confirm(`Confirmer ${fcfa(montant)} pour ${d.mois} mois ? ${d.activite ? `La fonction « ${FONCTIONS[d.activite] ?? d.activite} » est activée tout de suite.` : 'L\'abonnement est prolongé tout de suite' + (d.formule ? ` et le commerce passe au niveau ${NIVEAUX[d.formule] ?? d.formule}` : '') + '.'}`)) return;
    b.disabled = true;
    const { data: fin, error } = await bd.rpc('admin_traiter_declaration_abonnement', {
      p_id: d.id, p_decision: 'confirmee', p_montant: montant, p_reference: reference.trim() || null,
    });
    if (error) { echoue(error); b.disabled = false; return; }
    alert(`${d.activite ? 'Fonction payée' : 'Abonnement payé'} jusqu'au ${jour(fin)}.`);
    aller('abonnements');
  }));
  $$('[data-refuser]').forEach((b) => b.addEventListener('click', async () => {
    const d = declarations.find((x) => x.id === b.dataset.refuser);
    const motif = prompt(`Pourquoi refuser le paiement déclaré par ${d.structure?.nom ?? d.nom_commerce} ? (le commerce lira ce motif)`, 'Paiement introuvable dans le compte Wave');
    if (motif === null) return;
    if (motif.trim().length < 3) return alert('Écris le motif du refus.');
    b.disabled = true;
    const { error } = await bd.rpc('admin_traiter_declaration_abonnement', { p_id: d.id, p_decision: 'refusee', p_motif: motif.trim() });
    if (error) { echoue(error); b.disabled = false; return; }
    aller('abonnements');
  }));

  brancherLignes(async (id) => {
    const { data: c } = await bd.from('structure')
      .select('id, nom, code, type_commerce, taille_boutique, ville, commune, telephone, telephone_fixe, pays, devise, actif, formule, abonnement_actif_jusquau, cree_le, membre!membre_structure_id_fkey(id, nom, code_employe, roles, actif)')
      .eq('id', id).single();
    ficheCommerce(c);
  });
}

// --- Usage -----------------------------------------------------------------
//
// Un abonnement payé ne dit pas si l'application sert. Ici : la dernière vente de chaque commerce,
// ce qu'il a vendu sur 7 et 30 jours. Un commerce actif qui ne vend plus va résilier — ou n'a jamais
// compris : c'est le moment de l'appeler, pas quand l'abonnement expire.

const joursDepuis = (iso) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000) : null);

// Ouvert depuis plus d'une semaine et pas une vente depuis 7 jours : silencieux. Depuis 14 : en danger.
function etatUsage(l) {
  if (!l.actif) return { rang: 9, html: '<span class="etiquette">suspendu</span>' };
  const age = joursDepuis(l.cree_le);
  const sans = joursDepuis(l.derniere_vente);
  if (l.derniere_vente == null) {
    return age > 7
      ? { rang: 0, html: '<span class="etiquette danger">jamais vendu</span>' }
      : { rang: 5, html: '<span class="etiquette accent">vient d’ouvrir</span>' };
  }
  if (sans >= 14) return { rang: 1, html: `<span class="etiquette danger">${sans} j sans vente</span>` };
  if (sans >= 7) return { rang: 2, html: `<span class="etiquette accent">${sans} j sans vente</span>` };
  return { rang: 6, html: '<span class="etiquette ok">actif</span>' };
}

async function pageUsage() {
  const { data } = await bd.from('usage_commerce').select('*');
  const { data: structures } = await bd.from('structure').select('id, devise, est_test');
  const deviseDe = new Map((structures ?? []).map((s) => [s.id, s.devise]));
  const idsReels = new Set((structures ?? []).filter((s) => !s.est_test).map((s) => s.id));
  // Les comptes DEMO et de test n'ont pas leur place dans les statistiques d'usage des vrais commerces.
  const lignes = (data ?? []).filter((l) => idsReels.has(l.structure_id)).map((l) => ({ ...l, etat: etatUsage(l) }))
    .sort((a, b) => a.etat.rang - b.etat.rang || (b.ventes_30j - a.ventes_30j));

  $('#page').innerHTML = tableau(
    ['Commerce', 'Ville', 'Dernière vente', 'Ventes 7 j', 'Ventes 30 j', 'Factures 30 j', 'Équipe', 'Usage'],
    lignes.map((l) => ({
      id: l.structure_id,
      cellules: [
        esc(l.nom),
        esc(l.ville ?? '—'),
        l.derniere_vente ? jour(l.derniere_vente) : '—',
        `<span class="n">${argent(l.ventes_7j, monnaieDe(deviseDe.get(l.structure_id)))}</span>`,
        `<span class="n">${argent(l.ventes_30j, monnaieDe(deviseDe.get(l.structure_id)))}</span>`,
        `<span class="n">${l.factures_30j}</span>`,
        `${l.membres} pers.`,
        l.etat.html,
      ],
    })),
    'Aucun commerce.'
  );

  brancherLignes(async (id) => {
    const { data: c } = await bd.from('structure')
      .select('id, nom, code, type_commerce, taille_boutique, ville, commune, telephone, telephone_fixe, pays, devise, actif, formule, abonnement_actif_jusquau, cree_le, membre!membre_structure_id_fkey(id, nom, code_employe, roles, actif)')
      .eq('id', id).single();
    ficheCommerce(c);
  });
}

// --- Catalogue -------------------------------------------------------------

let rubriques = [];

async function pageCatalogue() {
  if (!rubriques.length) {
    const { data } = await bd.from('categorie_catalogue')
      .select('code, libelle, exemples, famille, sous_famille, rang').order('rang');
    rubriques = data ?? [];
  }

  $('#actionsPage').innerHTML =
    '<button class="bouton" id="nouveau">Ajouter un produit</button> '
    + '<button class="bouton" id="telechargerCatalogue">Télécharger le catalogue (Excel)</button>';
  $('#nouveau').addEventListener('click', () => ficheProduit(null));
  $('#telechargerCatalogue').addEventListener('click', telechargerCatalogue);

  $('#page').innerHTML = `
    <div class="carte">
      <div class="ligne-champs">
        <label>Activité
          <select id="filtreActivite">
            <option value="">Toutes</option>
            ${Object.entries(ACTIVITES).map(([c, l]) => `<option value="${c}">${l}</option>`).join('')}
          </select>
        </label>
        <label>Rubrique
          <select id="filtreRubrique">
            <option value="">Toutes</option>
            ${rubriques.map((r) => `<option value="${esc(r.code)}">${esc(r.famille)} — ${esc(r.libelle)}</option>`).join('')}
          </select>
        </label>
      </div>
      <label>Chercher<input id="recherche" placeholder="Nom du produit" /></label>
    </div>
    <div id="liste"></div>`;

  const charger = async () => {
    $('#liste').innerHTML = '<p class="info">Chargement…</p>';
    const activite = $('#filtreActivite').value;
    const rubrique = $('#filtreRubrique').value;
    const mot = $('#recherche').value.trim();
    let data;
    try {
      data = await lireTout(() => {
        let q = bd.from('catalogue_produit')
          .select('*, categorie_catalogue (libelle, famille)')
          .eq('actif', true).order('id');
        if (activite) q = q.contains('activites', [activite]);
        if (rubrique) q = q.eq('categorie', rubrique);
        if (mot) q = q.ilike('nom', `%${mot}%`);
        return q;
      });
    } catch (error) { return echoue(error); }

    const produits = data.sort((a, b) =>
      (a.categorie_catalogue?.famille ?? '').localeCompare(b.categorie_catalogue?.famille ?? '')
      || (a.categorie_catalogue?.libelle ?? '').localeCompare(b.categorie_catalogue?.libelle ?? '')
      || a.nom.localeCompare(b.nom));

    $('#liste').innerHTML =
      `<p class="info">${produits.length} produit(s).</p>` +
      tableau(
        ['Produit', 'Rubrique', 'Unité', 'Conditionnement', 'Proposé à'],
        produits.map((p) => ({
          id: p.id,
          cellules: [
            `${esc(p.nom)}${p.contenance ? ` <span class="info">${esc(p.contenance)}</span>` : ''}`,
            `${esc(p.categorie_catalogue?.libelle ?? p.categorie)}<div class="info">${esc(p.categorie_catalogue?.famille ?? '')}</div>`,
            esc(p.unite),
            p.taille_conditionnement ? `${esc(p.conditionnement)} de ${p.taille_conditionnement}` : '—',
            esc(p.activites.map((a) => ACTIVITES[a] ?? a).join(', ')),
          ],
        })),
        'Aucun produit pour ce filtre.'
      );
    brancherLignes((id) => ficheProduit(produits.find((p) => p.id === id)));
  };

  $('#filtreActivite').addEventListener('change', charger);
  $('#filtreRubrique').addEventListener('change', charger);
  let minuteur;
  $('#recherche').addEventListener('input', () => {
    clearTimeout(minuteur);
    minuteur = setTimeout(charger, 300);
  });
  charger();
}

// PostgREST ne rend que 1 000 lignes par appel : le catalogue en compte davantage, on le lit page par page (la requête doit être triée de façon stable).
async function lireTout(construire) {
  const tout = [];
  for (let debut = 0; ; debut += 1000) {
    const { data, error } = await construire().range(debut, debut + 999);
    if (error) throw error;
    tout.push(...data);
    if (data.length < 1000) return tout;
  }
}

// Le catalogue entier dans un classeur Excel, lu dans la base à l'instant du clic : il est donc toujours à jour, sans rien à régénérer.
// Pour que l'équipe voie l'existant (par métier, par rubrique) et repère ce qui manque.
async function telechargerCatalogue() {
  const bouton = $('#telechargerCatalogue');
  bouton.disabled = true;
  bouton.textContent = 'Préparation…';
  try {
    const [produits, rub] = await Promise.all([
      lireTout(() => bd.from('catalogue_produit').select('*').order('id')),
      bd.from('categorie_catalogue').select('code, libelle, exemples, famille, sous_famille, rang').order('rang'),
    ]);
    if (rub.error) throw rub.error;
    const parCode = new Map(rub.data.map((r) => [r.code, r]));
    const nbParRubrique = new Map();
    const nbParMetier = new Map();
    produits.filter((p) => p.actif).forEach((p) => {
      nbParRubrique.set(p.categorie, (nbParRubrique.get(p.categorie) ?? 0) + 1);
      p.activites.forEach((a) => nbParMetier.set(a, (nbParMetier.get(a) ?? 0) + 1));
    });
    const trie = produits.slice().sort((a, b) =>
      (parCode.get(a.categorie)?.rang ?? 1e9) - (parCode.get(b.categorie)?.rang ?? 1e9) || a.nom.localeCompare(b.nom) || (a.contenance ?? '').localeCompare(b.contenance ?? ''));
    const jour = new Date().toISOString().slice(0, 10);
    const feuilles = [
      {
        nom: 'Catalogue', largeurs: [42, 14, 12, 18, 14, 40, 36, 30, 8, 12],
        lignes: [['Produit', 'Contenance', 'Unité', 'Conditionnement', 'Taille du conditionnement', 'Rubrique', 'Famille', 'Métiers', 'Actif', 'Ajouté le']].concat(trie.map((p) => {
          const r = parCode.get(p.categorie);
          return [p.nom, p.contenance ?? '', p.unite, p.conditionnement ?? '', p.taille_conditionnement ?? '', r?.libelle ?? p.categorie,
            r ? `${r.famille}${r.sous_famille ? ' — ' + r.sous_famille : ''}` : '', p.activites.map((a) => ACTIVITES[a] ?? a).join(', '), p.actif ? 'oui' : 'non', (p.cree_le ?? '').slice(0, 10)];
        })),
      },
      {
        nom: 'Par métier', largeurs: [34, 22],
        lignes: [['Métier', 'Produits au catalogue']].concat(Object.entries(ACTIVITES).map(([c, l]) => [l, nbParMetier.get(c) ?? 0])),
      },
      {
        nom: 'Rubriques', largeurs: [36, 36, 44, 60, 20],
        lignes: [['Famille', 'Sous-famille', 'Rubrique', 'Exemples', 'Produits au catalogue']].concat(rub.data.map((r) => [r.famille, r.sous_famille ?? '', r.libelle, r.exemples ?? '', nbParRubrique.get(r.code) ?? 0])),
      },
    ];
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(construireXlsx(feuilles));
    lien.download = `Mon-Dje-catalogue-produits-${jour}.xlsx`;
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
  } catch (e) {
    alert(`Le catalogue n’a pas pu être préparé : ${e.message ?? e}`);
  } finally {
    bouton.disabled = false;
    bouton.textContent = 'Télécharger le catalogue (Excel)';
  }
}

function ficheProduit(p) {
  ouvrirPanneau(p ? 'Corriger le produit' : 'Nouveau produit', `
    <label>Nom<input id="pNom" value="${esc(p?.nom ?? '')}" placeholder="Ex : Huile de palme" /></label>
    <label>Contenance (facultatif)
      <input id="pContenance" value="${esc(p?.contenance ?? '')}" placeholder="Ex : 1 litre, 65 cl" />
    </label>
    <label>Rubrique
      <select id="pRubrique">
        ${rubriques.map((r) => `
          <option value="${esc(r.code)}" ${r.code === p?.categorie ? 'selected' : ''}>
            ${esc(r.famille)} — ${esc(r.libelle)}
          </option>`).join('')}
      </select>
    </label>
    <div class="ligne-champs">
      <label>Unité de vente
        <select id="pUnite">
          ${['pièce', 'bouteille', 'canette', 'kg', 'litre', 'sachet', 'paquet', 'boîte',
             'assiette', 'bol', 'dose', 'sac', 'tas', 'alvéole', 'pot', 'tablette', 'barre',
             'flacon', 'rouleau', 'tasse', 'brique', 'plaquette', 'bombe', 'ramette', 'coupe']
            .map((u) => `<option ${u === p?.unite ? 'selected' : ''}>${u}</option>`).join('')}
        </select>
      </label>
      <label>Taille du conditionnement
        <input id="pTaille" type="number" min="0" value="${p?.taille_conditionnement ?? ''}" placeholder="12" />
      </label>
    </div>
    <label>Nom du conditionnement
      <input id="pCond" value="${esc(p?.conditionnement ?? '')}" placeholder="casier, carton, sac…" />
    </label>
    <label>Proposé à</label>
    <div class="rangee" style="justify-content:flex-start; gap:16px; margin-bottom:16px">
      ${Object.entries(ACTIVITES).map(([c, l]) => `
        <label style="margin:0">
          <input type="checkbox" class="pActivite" value="${c}" style="width:auto"
            ${(p?.activites ?? ['boutique']).includes(c) ? 'checked' : ''} /> ${l}
        </label>`).join('')}
    </div>
    <button class="bouton ok" id="enregistrer">Enregistrer</button>
    ${p ? '<button class="bouton danger" id="retirer">Retirer du catalogue</button>' : ''}
    <p class="info">
      Le catalogue est commun à tous les commerces et ne porte jamais de prix :
      ils changent d'un quartier à l'autre.
    </p>
  `);

  $('#enregistrer').addEventListener('click', async (ev) => {
    const nom = $('#pNom').value.trim();
    const activites = $$('.pActivite').filter((c) => c.checked).map((c) => c.value);
    if (nom.length < 2) return alert('Il faut un nom.');
    if (!activites.length) return alert('Choisis au moins une activité.');
    const taille = parseInt($('#pTaille').value, 10);
    const ligne = {
      nom,
      contenance: $('#pContenance').value.trim() || null,
      categorie: $('#pRubrique').value,
      unite: $('#pUnite').value,
      conditionnement: taille > 1 ? ($('#pCond').value.trim() || 'lot') : null,
      taille_conditionnement: taille > 1 ? taille : null,
      activites,
    };
    ev.target.disabled = true;
    const { error } = p
      ? await bd.from('catalogue_produit').update(ligne).eq('id', p.id)
      : await bd.from('catalogue_produit').insert(ligne);
    if (error) {
      alert(error.code === '23505'
        ? 'Ce produit existe déjà au catalogue, avec la même contenance.'
        : error.message);
      ev.target.disabled = false;
      return;
    }
    aller('catalogue');
  });

  if (p) {
    $('#retirer').addEventListener('click', async () => {
      if (!confirm(`« ${p.nom} » ne sera plus proposé aux commerces. Ceux qui l'ont déjà le gardent. Confirmer ?`)) return;
      const { error } = await bd.from('catalogue_produit').update({ actif: false }).eq('id', p.id);
      if (error) return echoue(error);
      aller('catalogue');
    });
  }
}

// --- Produits proposés -----------------------------------------------------

async function pagePropositions() {
  if (!rubriques.length) {
    const { data } = await bd.from('categorie_catalogue')
      .select('code, libelle, exemples, famille, sous_famille, rang').order('rang');
    rubriques = data ?? [];
  }
  const { data } = await bd.from('proposition_produit')
    .select('*, structure:structure_id (nom)')
    .eq('statut', 'en_attente').order('cree_le');
  const propositions = data ?? [];

  $('#page').innerHTML = propositions.length ? propositions.map((p) => `
    <div class="carte">
      <div class="rangee">
        <span class="nom">${esc(p.nom)}${p.contenance ? ` ${esc(p.contenance)}` : ''}</span>
        <span class="info">${esc(p.structure?.nom ?? '')} · ${jour(p.cree_le)}</span>
      </div>
      <div class="info">
        ${esc(p.unite)}${p.taille_conditionnement ? ` · ${esc(p.conditionnement)} de ${p.taille_conditionnement}` : ''}
      </div>
      <div class="rangee" style="margin-top:12px; justify-content:flex-start; gap:8px">
        <button class="bouton petit" data-accepter="${p.id}">Ajouter au catalogue</button>
        <button class="bouton petit sombre" data-ecarter="${p.id}">Écarter</button>
      </div>
    </div>`).join('')
    : `<p class="info">
         Aucun produit proposé. Un commerçant en propose un quand il ajoute à sa
         carte un produit absent du catalogue.
       </p>`;

  $$('[data-accepter]').forEach((b) => b.addEventListener('click', () =>
    accepterProposition(propositions.find((p) => p.id === b.dataset.accepter))));

  $$('[data-ecarter]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Le produit reste sur la carte du commerce, mais n’entre pas au catalogue commun. Confirmer ?')) return;
    const { error } = await bd.from('proposition_produit')
      .update({ statut: 'refusee', traitee_par: moi.user.id, traitee_le: new Date().toISOString() })
      .eq('id', b.dataset.ecarter);
    if (error) return echoue(error);
    aller('propositions');
  }));
}

function accepterProposition(p) {
  ouvrirPanneau(`Ajouter « ${p.nom} »`, `
    <p class="info">Proposé par ${esc(p.structure?.nom ?? 'un commerce')}.</p>
    <label>Nom au catalogue<input id="aNom" value="${esc(p.nom)}" /></label>
    <label>Contenance<input id="aContenance" value="${esc(p.contenance ?? '')}" /></label>
    <label>Rubrique
      <select id="aRubrique">
        ${rubriques.map((r) => `
          <option value="${esc(r.code)}" ${r.code === p.categorie ? 'selected' : ''}>
            ${esc(r.famille)} — ${esc(r.libelle)}
          </option>`).join('')}
      </select>
    </label>
    <label>Proposé à</label>
    <div class="rangee" style="justify-content:flex-start; gap:16px; margin-bottom:16px">
      ${Object.entries(ACTIVITES).map(([c, l]) => `
        <label style="margin:0">
          <input type="checkbox" class="aActivite" value="${c}" style="width:auto" /> ${l}
        </label>`).join('')}
    </div>
    <button class="bouton ok" id="valider">Ajouter au catalogue</button>
  `);

  $('#valider').addEventListener('click', async (ev) => {
    const activites = $$('.aActivite').filter((c) => c.checked).map((c) => c.value);
    if (!activites.length) return alert('Choisis au moins une activité.');
    ev.target.disabled = true;
    const { data, error } = await bd.from('catalogue_produit').insert({
      nom: $('#aNom').value.trim(),
      contenance: $('#aContenance').value.trim() || null,
      categorie: $('#aRubrique').value,
      unite: p.unite,
      conditionnement: p.conditionnement,
      taille_conditionnement: p.taille_conditionnement,
      activites,
    }).select('id').single();
    if (error) {
      alert(error.code === '23505' ? 'Ce produit existe déjà au catalogue.' : error.message);
      ev.target.disabled = false;
      return;
    }
    await bd.from('proposition_produit').update({
      statut: 'acceptee', traitee_par: moi.user.id,
      traitee_le: new Date().toISOString(), catalogue_produit_id: data.id,
    }).eq('id', p.id);
    aller('propositions');
  });
}

// --- Messages --------------------------------------------------------------

async function pageMessages() {
  const { data } = await bd.from('message')
    .select('id, structure_id, de_l_equipe, texte, lu_le, cree_le, membre:membre_id (nom), structure:structure_id (nom)')
    .order('cree_le', { ascending: false }).limit(500);
  const messages = data ?? [];

  const fils = new Map();
  for (const m of messages) {
    const f = fils.get(m.structure_id) ?? {
      structure_id: m.structure_id, nom: m.structure?.nom ?? 'Commerce',
      dernier: m, nonLus: 0,
    };
    if (!m.de_l_equipe && !m.lu_le) f.nonLus++;
    fils.set(m.structure_id, f);
  }

  $('#page').innerHTML = [...fils.values()].map((f) => `
    <div class="carte ${f.nonLus ? 'accent' : ''}" data-fil="${f.structure_id}" style="cursor:pointer">
      <div class="rangee">
        <span class="nom">${esc(f.nom)}</span>
        ${f.nonLus
          ? `<span class="etiquette accent">${f.nonLus} non lu(s)</span>`
          : `<span class="info">${quand(f.dernier.cree_le)}</span>`}
      </div>
      <div class="info">${f.dernier.de_l_equipe ? 'Nous : ' : ''}${esc(f.dernier.texte.slice(0, 140))}</div>
    </div>`).join('') || `<p class="info">
      Aucun message. Les commerçants écrivent depuis « Assistance Mon Djê »,
      sur leur tableau de bord.
    </p>`;

  $$('[data-fil]').forEach((c) => c.addEventListener('click', () =>
    ouvrirFil(c.dataset.fil, fils.get(c.dataset.fil).nom)));
}

async function ouvrirFil(structureId, nom) {
  const { data } = await bd.from('message')
    .select('id, de_l_equipe, texte, lu_le, cree_le, membre:membre_id (nom)')
    .eq('structure_id', structureId).order('cree_le').limit(300);
  const fil = data ?? [];

  ouvrirPanneau(nom, `
    <div class="fil" id="fil">
      ${fil.map((m) => `
        <div class="bulle ${m.de_l_equipe ? 'nous' : 'eux'}">
          <div>${esc(m.texte)}</div>
          <div class="info">${m.de_l_equipe ? 'Mon Djê' : esc(m.membre?.nom ?? 'Le commerce')} · ${quand(m.cree_le)}</div>
        </div>`).join('') || '<p class="info">Aucun message.</p>'}
    </div>
    <label style="margin-top:16px">Répondre
      <textarea id="reponse" placeholder="Écrire un message"></textarea>
    </label>
    <button class="bouton ok" id="envoyer">Envoyer</button>
  `);

  $('#fil').scrollTop = $('#fil').scrollHeight;

  // Lu en ouvrant : l'autre côté voit que son message est arrivé.
  const aLire = fil.filter((m) => !m.de_l_equipe && !m.lu_le).map((m) => m.id);
  if (aLire.length) {
    await bd.from('message').update({ lu_le: new Date().toISOString() }).in('id', aLire);
    rafraichirPastilles();
  }

  $('#envoyer').addEventListener('click', async (ev) => {
    const texte = $('#reponse').value.trim();
    if (!texte) return;
    ev.target.disabled = true;
    const { error } = await bd.from('message').insert({
      structure_id: structureId, texte, de_l_equipe: true,
    });
    if (error) { echoue(error); ev.target.disabled = false; return; }
    ouvrirFil(structureId, nom);
  });
}

// --- Idées du site (mondje.ci/propositions) --------------------------------

async function pageIdees() {
  const { data } = await bd.from('suggestion').select('*').order('cree_le', { ascending: false }).limit(300);
  const liste = data ?? [];
  const etat = (s) => !s.reponse ? '<span class="etiquette accent">À répondre</span>'
    : s.publiee ? '<span class="etiquette ok">Publiée sur le site</span>' : '<span class="etiquette">Répondue</span>';

  $('#page').innerHTML = liste.map((s) => `
    <div class="carte ${s.reponse ? '' : 'accent'}" data-idee="${s.id}" style="cursor:pointer">
      <div class="rangee"><span class="nom">${esc(s.nom)}</span>${etat(s)}</div>
      <div class="info">${quand(s.cree_le)}${s.contact ? ` · ${esc(s.contact)}` : ''}</div>
      <div>${esc(s.texte.slice(0, 160))}${s.texte.length > 160 ? '…' : ''}</div>
    </div>`).join('') || `<p class="info">
      Aucun message pour l'instant. Les internautes écrivent depuis mondje.ci/propositions.
    </p>`;

  $$('[data-idee]').forEach((c) => c.addEventListener('click', () =>
    ficheIdee(liste.find((s) => s.id === c.dataset.idee))));
}

async function ficheIdee(s) {
  // Lue en l'ouvrant, comme les messages des commerces.
  if (!s.lue_le) {
    await bd.from('suggestion').update({ lue_le: new Date().toISOString() }).eq('id', s.id);
    rafraichirPastilles();
  }
  // Un contact qui ressemble à une adresse e-mail ou à un numéro : un lien pour répondre en privé.
  const mail = /^\S+@\S+\.\S+$/.test(s.contact ?? '') ? s.contact : '';
  const tel = !mail ? numeroWhatsApp(s.contact) : '';
  const lien = mail ? `<a class="bouton sombre" href="mailto:${esc(mail)}">Répondre par e-mail</a>`
    : tel ? `<a class="bouton sombre" href="https://wa.me/${tel}" target="_blank" rel="noopener">Répondre sur WhatsApp</a>` : '';

  ouvrirPanneau(s.nom, `
    <div class="carte">
      <div class="info">${quand(s.cree_le)}</div>
      <div style="white-space:pre-wrap;margin:8px 0 12px">${esc(s.texte)}</div>
      ${champLecture('Contact (jamais affiché sur le site)', s.contact)}
      ${lien}
      <div class="info" style="margin-top:10px">${s.publiable
        ? 'L’auteur accepte l’affichage de son message et de la réponse, avec son prénom.'
        : 'L’auteur n’a pas accepté l’affichage : la réponse ne peut passer que par son contact.'}</div>
    </div>
    <label style="margin-top:16px">Réponse
      <textarea id="reponseIdee" maxlength="2000" placeholder="Votre réponse">${esc(s.reponse ?? '')}</textarea>
    </label>
    <label style="display:flex;gap:8px;align-items:center">
      <input type="checkbox" id="publierIdee" ${s.publiee ? 'checked' : ''} ${s.publiable ? '' : 'disabled'} style="width:auto" />
      Afficher cet échange sur mondje.ci/propositions
    </label>
    <button class="bouton ok" id="enregistrerIdee">Enregistrer la réponse</button>
  `);

  $('#enregistrerIdee').addEventListener('click', async (ev) => {
    const reponse = $('#reponseIdee').value.trim();
    const publiee = $('#publierIdee').checked && !!reponse;
    ev.target.disabled = true;
    const { error } = await bd.from('suggestion').update({ reponse: reponse || null, publiee }).eq('id', s.id);
    if (error) { echoue(error); ev.target.disabled = false; return; }
    aller('idees');
  });
}

// --- Activités demandées (mondje.ci/mon-activite) ------------------------------
//
// Le formulaire guidé du site : on COMPTE les demandes par activité pour décider de l'ordre des chantiers, puis on ouvre chaque demande pour écrire à son auteur.

const ACTIVITES_DEMANDEES = {
  elevage_volaille: 'Élevage de volailles', elevage_betail: 'Élevage de bovins, ovins, caprins, porcs', pisciculture: 'Pisciculture',
  agriculture: 'Agriculture, maraîchage', collecte: 'Collecte de produits agricoles', mobile_money: 'Mobile Money, cybercafé',
  transport: 'Transport', ecole: 'École, formation', couture: 'Couture, menuiserie, sur commande', btp: 'Bâtiment, travaux', autre: 'Autre activité',
};
const A_SUIVRE_LIBELLES = {
  stock: 'Stock', pertes: 'Pertes et vols', employes: 'Argent des employés', credits: 'Clients à crédit', production: 'Production',
  rdv_livraisons: 'Rendez-vous et livraisons', saisons: 'Saisons et récoltes', sante: 'Santé et soins', depenses: 'Dépenses et bénéfice',
};
const TAILLES_DEMANDEES = { seul: 'Seul(e)', '2_a_5': '2 à 5 personnes', '6_ou_plus': '6 personnes ou plus' };
const VEND_PAR_LIBELLES = { sur_place: 'sur place', marche: 'au marché', revendeurs: 'à des revendeurs', en_ligne: 'par WhatsApp ou en ligne' };

async function pageActivitesDemandees() {
  const { data } = await bd.from('demande_activite').select('*').order('cree_le', { ascending: false }).limit(1000);
  const liste = data ?? [];

  // Le décompte : une ligne par activité, la plus demandée en haut, avec ce que ses auteurs veulent suivre.
  const parActivite = new Map();
  for (const d of liste) {
    const e = parActivite.get(d.activite) ?? { n: 0, nouvelles: 0, suivre: new Map() };
    e.n += 1;
    if (!d.lue_le) e.nouvelles += 1;
    for (const c of d.a_suivre ?? []) e.suivre.set(c, (e.suivre.get(c) ?? 0) + 1);
    parActivite.set(d.activite, e);
  }
  const decompte = [...parActivite.entries()].sort((a, b) => b[1].n - a[1].n).map(([cle, e]) => {
    const top = [...e.suivre.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([c, n]) => `${esc(A_SUIVRE_LIBELLES[c] ?? c)} (${n})`).join(' · ');
    return `<div class="rangee"><span class="nom">${esc(ACTIVITES_DEMANDEES[cle] ?? cle)}</span>
      <span><b>${e.n}</b> demande${e.n > 1 ? 's' : ''}${e.nouvelles ? ` · <span class="etiquette accent">${e.nouvelles} nouvelle${e.nouvelles > 1 ? 's' : ''}</span>` : ''}</span></div>
      ${top ? `<div class="info">Ils veulent suivre : ${top}</div>` : ''}`;
  }).join('<hr style="border:0;border-top:1px solid var(--trait);margin:10px 0">');

  const cartes = liste.map((d) => `
    <div class="carte ${d.lue_le ? '' : 'accent'}" data-activite="${d.id}" style="cursor:pointer">
      <div class="rangee"><span class="nom">${esc(d.nom)}</span>${d.lue_le ? '' : '<span class="etiquette accent">Nouvelle</span>'}</div>
      <div class="info">${quand(d.cree_le)} · ${esc(ACTIVITES_DEMANDEES[d.activite] ?? d.activite)}${d.ville ? ` · ${esc(d.ville)}` : ''}</div>
      ${d.detail ? `<div>${esc(d.detail)}</div>` : ''}
    </div>`).join('');

  $('#page').innerHTML = liste.length
    ? `<div class="carte"><div class="nom" style="margin-bottom:8px">Combien de demandes par activité</div>${decompte}</div>${cartes}`
    : '<p class="info">Aucune demande pour l’instant. Elles arrivent depuis mondje.ci/mon-activite.</p>';

  $$('[data-activite]').forEach((c) => c.addEventListener('click', () =>
    ficheActiviteDemandee(liste.find((d) => d.id === c.dataset.activite))));
}

async function ficheActiviteDemandee(d) {
  // Lue en l'ouvrant, comme les idées du site.
  if (!d.lue_le) {
    await bd.from('demande_activite').update({ lue_le: new Date().toISOString() }).eq('id', d.id);
    rafraichirPastilles();
  }
  const mail = /^\S+@\S+\.\S+$/.test(d.contact ?? '') ? d.contact : '';
  const tel = !mail ? numeroWhatsApp(d.contact) : '';
  const lien = mail ? `<a class="bouton sombre" href="mailto:${esc(mail)}">Écrire par e-mail</a>`
    : tel ? `<a class="bouton sombre" href="https://wa.me/${tel}" target="_blank" rel="noopener">Écrire sur WhatsApp</a>` : '';
  const suivre = (d.a_suivre ?? []).map((c) => A_SUIVRE_LIBELLES[c] ?? c).join(', ');
  const vend = (d.vend_par ?? []).map((c) => VEND_PAR_LIBELLES[c] ?? c).join(', ');

  ouvrirPanneau(d.nom, `
    <div class="carte">
      <div class="info">${quand(d.cree_le)}</div>
      ${champLecture('Activité', ACTIVITES_DEMANDEES[d.activite] ?? d.activite)}
      ${champLecture('Précision', d.detail)}
      ${champLecture('Ville', d.ville)}
      ${champLecture('Taille', TAILLES_DEMANDEES[d.taille])}
      ${champLecture('Vend ou livre', vend)}
      ${champLecture('Veut suivre', suivre)}
      ${champLecture('Ce qui lui fait perdre de l’argent', d.probleme)}
      ${champLecture('Contact (jamais affiché)', d.contact)}
      ${lien}
    </div>
    <label style="margin-top:16px">Note de l’équipe
      <textarea id="noteActivite" maxlength="1000" placeholder="Suite donnée, démonstration proposée…">${esc(d.note ?? '')}</textarea>
    </label>
    <button class="bouton ok" id="enregistrerActivite">Enregistrer la note</button>
  `);

  $('#enregistrerActivite').addEventListener('click', async (ev) => {
    ev.target.disabled = true;
    const { error } = await bd.from('demande_activite').update({ note: $('#noteActivite').value.trim() || null }).eq('id', d.id);
    if (error) { echoue(error); ev.target.disabled = false; return; }
    aller('activites');
  });
}

// --- Visites du site (mondje.ci) ---------------------------------------------
//
// Le compteur est anonyme (aucun cookie, aucun identifiant) : on lit des totaux par jour, par page et par provenance.
// « Visite » = un onglet qui arrive sur le site ; « page vue » = chaque page ouverte, y compris la suite d'une même visite.

async function pageVisites() {
  const depuis = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
  const [site, commerces] = await Promise.all([
    bd.from('site_stat').select('jour, page, origine, visites, pages').gte('jour', depuis(59)).limit(5000),
    bd.from('vitrine_stat').select('visites, whatsapp, appels').gte('jour', depuis(29)),
  ]);
  if (site.error) throw site.error;
  const lignes = site.data ?? [];
  const somme = (liste, champ) => liste.reduce((n, l) => n + l[champ], 0);
  const depuisJour = (n) => lignes.filter((l) => l.jour >= depuis(n));
  const aujourdhui = lignes.filter((l) => l.jour === depuis(0));
  const carte = (titre, liste) => `
    <div class="carte">
      <div class="info">${titre}</div>
      <div class="gros">${somme(liste, 'visites')}</div>
      <div class="info">${somme(liste, 'pages')} page(s) vue(s)</div>
    </div>`;

  // 14 derniers jours, le plus récent en haut.
  const par14 = Array.from({ length: 14 }, (_, i) => {
    const j = depuis(i);
    return { jour: j, v: somme(lignes.filter((l) => l.jour === j), 'visites') };
  });
  const sommet = Math.max(1, ...par14.map((d) => d.v));

  const regrouper = (liste, cle) => {
    const m = new Map();
    for (const l of liste) {
      const k = cle(l);
      const t = m.get(k) ?? { v: 0, p: 0 };
      t.v += l.visites; t.p += l.pages;
      m.set(k, t);
    }
    return [...m.entries()].sort((a, b) => b[1].v - a[1].v || b[1].p - a[1].p);
  };
  const derniers30 = depuisJour(29);
  const parPage = regrouper(derniers30, (l) => l.page);
  const parOrigine = regrouper(derniers30.filter((l) => l.origine !== 'interne'), (l) => l.origine);
  const cm = commerces.data ?? [];

  $('#page').innerHTML = `
    <div class="grille">
      ${carte('Aujourd’hui', aujourdhui)}
      ${carte('7 derniers jours', depuisJour(6))}
      ${carte('30 derniers jours', derniers30)}
      <div class="carte">
        <div class="info">Pages des commerces · 30 jours</div>
        <div class="gros">${somme(cm, 'visites')}</div>
        <div class="info">${somme(cm, 'whatsapp')} WhatsApp · ${somme(cm, 'appels')} appel(s)</div>
      </div>
    </div>

    <h3 style="margin:22px 0 8px">Visites par jour</h3>
    <div class="carte">
      ${par14.map((d) => `
        <div class="rangee" style="margin:6px 0">
          <span style="width:96px;flex:none">${jour(d.jour)}</span>
          <span style="flex:1">${barre(d.v / sommet)}</span>
          <span class="n" style="width:40px;text-align:right">${d.v}</span>
        </div>`).join('')}
    </div>

    <h3 style="margin:22px 0 8px">D’où viennent les visiteurs · 30 jours</h3>
    ${tableau(['Provenance', 'Visites'], parOrigine.map(([o, t]) => ({ cellules: [esc(o), `<span class="n">${t.v}</span>`] })),
      'Aucune visite pour l’instant.')}
    <p class="info">« direct » : lien tapé, favori ou application qui ne dit pas d’où l’on vient. Pour suivre une publication, ajoutez
      <b>?s=facebook</b> (ou tiktok, whatsapp…) au lien partagé : mondje.ci/?s=facebook.</p>

    <h3 style="margin:22px 0 8px">Pages les plus ouvertes · 30 jours</h3>
    ${tableau(['Page', 'Visites', 'Pages vues'], parPage.slice(0, 20).map(([pg, t]) => ({
      cellules: [esc(pg), `<span class="n">${t.v}</span>`, `<span class="n">${t.p}</span>`] })), 'Aucune page ouverte pour l’instant.')}
  `;
}

// --- Journal ---------------------------------------------------------------

function detailJournal(l) {
  const d = l.detail ?? {};
  const bouts = [];
  if (d.montant != null) bouts.push(`${fcfa(d.montant)} pour ${d.mois} mois`);
  if (d.jusquau) bouts.push(`jusqu'au ${jour(d.jusquau)}`);
  if (d.formule) bouts.push(`formule ${d.formule}`);
  if (d.motif) bouts.push(d.motif);
  if (d.nom && d.montant == null) bouts.push(d.nom);
  if (l.membre) bouts.push(l.membre);
  return bouts.length ? ` · ${esc(bouts.join(' · '))}` : '';
}

async function pageJournal() {
  const { data } = await bd.from('journal_lisible').select('*')
    .order('cree_le', { ascending: false }).limit(500);
  const lignes = data ?? [];

  $('#page').innerHTML = `
    <p class="sous">
      Chaque intervention de l'équipe, la plus récente d'abord. Rien ne s'y
      efface : c'est ce qui répond en cas de contrôle.
    </p>` + tableau(
    ['Quand', 'Action', 'Qui', 'Commerce', 'Détail'],
    lignes.map((l) => ({
      cellules: [
        quand(l.cree_le),
        esc(ACTIONS[l.action] ?? l.action),
        `${esc(l.auteur)}${l.auteur_role === 'super_admin' ? '<div class="info">super admin</div>' : ''}`,
        esc(l.commerce ?? '—'),
        detailJournal(l).replace(/^ · /, '') || '—',
      ],
    })),
    'Aucune intervention enregistrée.'
  );
}

// --- Équipe et formules ----------------------------------------------------

async function pageEquipe() {
  const [comptes, formules] = await Promise.all([
    bd.from('admin_plateforme').select('user_id, nom, role, actif, cree_le').order('cree_le'),
    bd.from('formule_abonnement').select('*').eq('actif', true).order('rang'),
  ]);
  const superAdmin = moi.role === 'super_admin';

  $('#page').innerHTML = `
    <h2>Niveaux d'abonnement</h2>
    <p class="info">
      Le prix s'applique aux prochains paiements ; ceux déjà encaissés gardent
      leur montant. Le Complet a un second prix : celui des 12 mois payés d'un coup.
    </p>
        ${(formules.data ?? []).map((f) => `
          <div class="carte">
            <div class="rangee">
              <span class="nom">${esc(f.libelle)}</span>
              <span>
                <input type="number" min="0" value="${f.prix_mensuel}" title="Prix par mois"
                  data-prix="${esc(f.code)}" style="width:120px; display:inline-block" />
                ${f.prix_annuel != null ? `<input type="number" min="1" value="${f.prix_annuel}" title="Prix pour 12 mois"
                  data-annuel="${esc(f.code)}" style="width:120px; display:inline-block" />` : ''}
                <button class="bouton petit" data-enregistrer="${esc(f.code)}">Enregistrer</button>
              </span>
            </div>
            <div class="info">
              ${esc(f.description ?? '')}
              ${f.max_comptes ? ` · jusqu'à ${f.max_comptes} comptes` : ' · comptes sans limite'}
            </div>
          </div>`).join('')}

    <h2 style="margin-top:24px">Comptes de l'équipe</h2>
        ${(comptes.data ?? []).map((c) => `
          <div class="carte ${c.actif ? '' : 'danger'}">
            <div class="rangee">
              <span class="nom">${esc(c.nom ?? 'Sans nom')}</span>
              <span class="info">${c.role === 'super_admin' ? 'Super administrateur' : 'Administrateur'}</span>
            </div>
            <div class="info">Depuis le ${jour(c.cree_le)}${c.actif ? '' : ' · accès bloqué'}</div>
            ${superAdmin && c.role !== 'super_admin' ? `
              <button class="bouton petit ${c.actif ? 'danger' : 'ok'}" style="margin-top:8px"
                data-bloquer="${c.user_id}" data-actif="${c.actif}">
                ${c.actif ? "Bloquer l'accès" : "Rendre l'accès"}
              </button>` : ''}
          </div>`).join('')}

        ${superAdmin ? `
          <h3>Ajouter un administrateur</h3>
          <label>Nom et prénom<input id="nNom" /></label>
          <label>Adresse e-mail<input id="nEmail" type="email" /></label>
          <label>Mot de passe provisoire<input id="nMotDePasse" /></label>
          <button class="bouton" id="creerAdmin">Créer le compte</button>
          <p class="info">
            Un administrateur ouvre des commerces, valide les produits et répond
            aux commerçants. Il ne crée pas de compte d'équipe : toi seul.
          </p>` : '<p class="info">Seul le super administrateur crée des comptes d’équipe.</p>'}

        <h3 style="margin-top:24px">Mon compte</h3>
        <label>Mon nom dans l'équipe<input id="monNom" value="${esc(moi.nom ?? '')}" /></label>
        <button class="bouton sombre" id="enregistrerNom">Enregistrer mon nom</button>
        <label style="margin-top:16px">Nouveau mot de passe
          <input id="monMotDePasse" type="password" placeholder="10 caractères au moins" />
        </label>
        <button type="button" class="lien voir" data-voir="monMotDePasse">Voir</button>
    <button class="bouton sombre" id="changerMotDePasse">Changer mon mot de passe</button>`;

  $$('[data-enregistrer]').forEach((b) => b.addEventListener('click', async () => {
    const code = b.dataset.enregistrer;
    const prix = parseInt($(`[data-prix="${code}"]`).value, 10);
    if (!(prix >= 0)) return alert('Indique un montant en FCFA.');
    const champAnnuel = $(`[data-annuel="${code}"]`);
    const annuel = champAnnuel ? parseInt(champAnnuel.value, 10) : null;
    if (champAnnuel && !(annuel > 0)) return alert('Indique le prix de l’année en FCFA.');
    const { error } = await bd.from('formule_abonnement')
      .update(champAnnuel ? { prix_mensuel: prix, prix_annuel: annuel } : { prix_mensuel: prix }).eq('code', code);
    if (error) return echoue(error);
    b.textContent = 'Enregistré';
    setTimeout(() => { b.textContent = 'Enregistrer'; }, 1500);
  }));

  $$('[data-bloquer]').forEach((b) => b.addEventListener('click', async () => {
    const actif = b.dataset.actif === 'true';
    if (!confirm(actif
      ? 'Ce compte ne pourra plus se connecter, et sa session ouverte se ferme. Confirmer ?'
      : 'Rendre l’accès à ce compte ?')) return;
    try {
      await appelerFonction('gerer-equipe',
        { action: actif ? 'desactiver' : 'reactiver', user_id: b.dataset.bloquer });
      aller('equipe');
    } catch (e) { echoue(e); }
  }));

  if (superAdmin) {
    $('#creerAdmin').addEventListener('click', async (ev) => {
      const nom = $('#nNom').value.trim();
      const email = $('#nEmail').value.trim();
      const motDePasse = $('#nMotDePasse').value;
      if (nom.length < 2 || !email || motDePasse.length < 10) {
        return alert('Nom, adresse e-mail, et mot de passe d’au moins 10 caractères.');
      }
      ev.target.disabled = true;
      try {
        await appelerFonction('gerer-equipe',
          { action: 'creer', nom, email, mot_de_passe: motDePasse });
        alert(`Compte créé. ${nom} se connecte avec ${email} et ce mot de passe ; demande-lui de le changer.`);
        aller('equipe');
      } catch (e) {
        echoue(e);
        ev.target.disabled = false;
      }
    });
  }

  $('#enregistrerNom').addEventListener('click', async () => {
    const nom = $('#monNom').value.trim();
    const { error } = await bd.from('admin_plateforme')
      .update({ nom }).eq('user_id', moi.user.id);
    if (error) return echoue(error);
    moi.nom = nom;
    $('#moi').innerHTML =
      `${esc(nom)}<br>${moi.role === 'super_admin' ? 'Super administrateur' : 'Administrateur'}`;
    alert('Nom enregistré.');
  });

  $('#changerMotDePasse').addEventListener('click', async () => {
    const mdp = $('#monMotDePasse').value;
    if (mdp.length < 10) return alert('Au moins 10 caractères : ce compte ouvre tous les commerces.');
    const { error } = await bd.auth.updateUser({ password: mdp });
    if (error) return echoue(error);
    $('#monMotDePasse').value = '';
    alert('Mot de passe changé. Utilise-le à ta prochaine connexion.');
  });
}

// --- Briques d'affichage ---------------------------------------------------

function tableau(colonnes, lignes, vide) {
  if (!lignes.length) return `<p class="info">${esc(vide)}</p>`;
  return `<div class="tableau"><table>
    <thead><tr>${colonnes.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>
      ${lignes.map((l) => `
        <tr class="${[l.id ? 'cliquable' : '', l.classe || ''].join(' ').trim()}" ${l.id ? `data-id="${esc(l.id)}"` : ''}>
          ${l.cellules.map((c) => `<td>${c}</td>`).join('')}
        </tr>`).join('')}
    </tbody>
  </table></div>`;
}

// Un mot de passe tape a l'aveugle se tape de travers. Un seul ecouteur pour
// toute la page : les champs naissent et meurent au fil des ecrans.
document.addEventListener('click', (ev) => {
  const bouton = ev.target.closest('[data-voir]');
  if (!bouton) return;
  const champ = document.getElementById(bouton.dataset.voir);
  if (!champ) return;
  const cache = champ.type === 'password';
  champ.type = cache ? 'text' : 'password';
  bouton.textContent = cache ? 'Cacher' : 'Voir';
});

const brancherLignes = (ouvrir) =>
  $$('tr[data-id]').forEach((tr) => tr.addEventListener('click', () => ouvrir(tr.dataset.id)));

// --- Le rapport d'un commerce ----------------------------------------------
//
// Les chiffres viennent tous de rapport_commerce(), en base. Ici on ne calcule
// que des additions de ce qu'elle a renvoyé, et on met en phrases.
//
// Les conseils sont des règles, pas des devinettes : chacun s'appuie sur un
// chiffre affiché juste à côté, que le commerçant peut vérifier. Un conseil
// dont on ne voit pas d'où il sort n'est pas suivi.

const JOURS = { 1: 'la journée', 7: 'la semaine', 30: 'le mois' };

// La gravité vient du serveur : elle décide de la couleur du cadre, ici comme
// sur le téléphone du commerçant.
const GRAVITE = { urgent: 'danger', attention: 'accent', info: '' };

// La version que porte l'application aujourd'hui. À changer ici en même temps
// que dans maquis/src/cgu.ts : le CMS ne fait que constater l'écart.
const CGU_COURANTE = '2026-11-b';

async function ficheRapport(c, jours = 7) {
  reglerMonnaie(c.devise);
  const { data: r, error } = await bd.rpc('rapport_commerce',
    { p_structure: c.id, p_jours: jours });
  if (error) return echoue(error);

  const dortTotal = r.dormants.reduce((n, d) => n + d.valeur, 0);
  const margeTotale = r.meilleurs.every((m) => m.marge != null)
    ? r.meilleurs.reduce((n, m) => n + m.marge, 0) : null;

  ouvrirPanneau(`${c.nom} — rapport`, `
    <button class="bouton sombre" id="retourFiche3">Retour à la fiche</button>
    <div style="display:flex;gap:8px;margin:12px 0">
      ${[1, 7, 30].map((j) => `<button class="bouton ${j === jours ? '' : 'sombre'} petit"
          data-periode="${j}">${j === 1 ? 'Hier et aujourd’hui' : j + ' jours'}</button>`).join('')}
    </div>

    <div class="grille">
      <div class="carte">
        <div class="info">Encaissé sur ${JOURS[jours] ?? jours + ' jours'}</div>
        <div class="gros">${argent(r.ventes.total)}</div>
        <div class="info">${r.ventes.factures} facture(s) · panier moyen ${argent(r.ventes.panier_moyen)}</div>
      </div>
      <div class="carte ${dortTotal > 0 ? 'accent' : ''}">
        <div class="info">Argent immobilisé en rayon</div>
        <div class="gros">${argent(dortTotal)}</div>
        <div class="info">${r.dormants.length} produit(s) sans une seule vente</div>
      </div>
      <div class="carte ${(r.non_remis.montant ?? 0) > 0 ? 'danger' : ''}">
        <div class="info">Encaissé, pas encore remis à la caisse</div>
        <div class="gros">${argent(r.non_remis.montant ?? 0)}</div>
        <div class="info">${r.non_remis.vendeurs ?? 0} vendeur(s)</div>
      </div>
      ${margeTotale == null ? '' : `<div class="carte ok">
        <div class="info">Marge sur les dix meilleurs</div>
        <div class="gros">${argent(margeTotale)}</div>
      </div>`}
    </div>

    <h3>Ce qu’il faut faire</h3>
    ${(r.conseils ?? []).map((c) =>
      `<div class="carte ${GRAVITE[c.gravite] ?? ''}">
         <div class="nom">${esc(c.titre)}</div>
         <p class="info">${esc(c.texte)}</p>
       </div>`).join('')
      || '<p class="info">Rien à signaler sur cette période.</p>'}

    <h3>Ce qui se vend</h3>
    ${r.meilleurs.length === 0 ? '<p class="info">Aucune vente sur la période.</p>' : `
      <div class="tableau"><table>
        <thead><tr><th>Produit</th><th class="n">Quantité</th><th class="n">Chiffre</th><th class="n">Marge</th><th>Part</th></tr></thead>
        <tbody>${r.meilleurs.map((m) => `<tr>
          <td>${esc(m.nom)}</td>
          <td class="n">${m.quantite}</td>
          <td class="n">${argent(m.montant)}</td>
          <td class="n">${m.marge == null ? '<span class="info">—</span>' : argent(m.marge)}</td>
          <td style="width:30%">${barre(m.montant / r.meilleurs[0].montant)}</td>
        </tr>`).join('')}</tbody>
      </table></div>`}

    <h3>Ce qui ne bouge pas</h3>
    ${r.dormants.length === 0 ? '<p class="info">Tout le stock a tourné. C’est rare, et c’est bon signe.</p>' : `
      <div class="tableau"><table>
        <thead><tr><th>Produit</th><th class="n">En rayon</th><th class="n">Sans vente depuis</th><th class="n">Argent retenu</th></tr></thead>
        <tbody>${r.dormants.map((d) => `<tr>
          <td>${esc(d.nom)}</td>
          <td class="n">${d.quantite}</td>
          <td class="n">${d.jours_sans_vente} jour(s)</td>
          <td class="n">${argent(d.valeur)}${d.au_prix_achat ? '' : ' <span class="info">à la vente</span>'}</td>
        </tr>`).join('')}</tbody>
      </table></div>`}

    <h3>Ce qui manque</h3>
    ${r.ruptures.length === 0 ? '<p class="info">Aucun produit au seuil.</p>' : `
      <div class="tableau"><table>
        <thead><tr><th>Produit</th><th class="n">Restant</th><th class="n">Seuil</th><th class="n">Vendus</th><th>Tenue</th></tr></thead>
        <tbody>${r.ruptures.map((x) => `<tr>
          <td>${esc(x.nom)}</td>
          <td class="n">${x.quantite} ${esc(x.unite)}</td>
          <td class="n">${x.seuil_alerte ?? '—'}</td>
          <td class="n">${x.vendus}</td>
          <td>${esc(tenue(x, jours))}</td>
        </tr>`).join('')}</tbody>
      </table></div>`}

    <h3>Les heures qui travaillent</h3>
    ${r.heures.length === 0 ? '<p class="info">Aucune vente sur la période.</p>' : `
      <div class="tableau"><table><tbody>${r.heures.map((h) => `<tr>
        <td style="width:70px">${String(h.heure).padStart(2, '0')} h</td>
        <td style="width:120px" class="n">${argent(h.montant)}</td>
        <td>${barre(h.montant / Math.max(...r.heures.map((y) => y.montant)))}</td>
      </tr>`).join('')}</tbody></table></div>`}

    ${r.annulations.length === 0 ? '' : `<h3>Les annulations</h3>
      <div class="tableau"><table><tbody>${r.annulations.map((a) => `<tr>
        <td>${esc(a.qui)}</td><td class="n">${a.nombre} commande(s) annulée(s)</td>
      </tr>`).join('')}</tbody></table></div>`}

    ${r.ecarts.length === 0 ? '' : `<h3>Les écarts de caisse</h3>
      <div class="tableau"><table><tbody>${r.ecarts.map((e) => `<tr>
        <td>${quand(e.quand)}</td><td>${esc(e.qui)}</td>
        <td class="n">${argent(e.ecart)}</td><td>${esc(e.motif ?? '')}</td>
      </tr>`).join('')}</tbody></table></div>`}

    <p class="info" style="margin-top:20px">
      Période du ${quand(r.debut)}${window.MONDJE_LANGUE === 'en' ? ' to ' : ' au '}${quand(r.fin)}. Tous les chiffres sont
      calculés sur la base, jamais estimés.
    </p>
  `);

  $('#retourFiche3').addEventListener('click', () => ficheCommerce(c));
  $$('[data-periode]').forEach((b) =>
    b.addEventListener('click', () => ficheRapport(c, Number(b.dataset.periode))));
}

// --- Les analyses par IA d'un commerce ---------------------------------------
//
// Ce que le propriétaire a reçu du « cerveau numérique » : celles qu'il a demandées et celles du lundi, avec son accord.
// L'équipe lit ; elle n'écrit jamais ici. Le texte est celui que le propriétaire voit (prénoms compris).

async function ficheAnalyses(c) {
  const [{ data: analyses, error }, { data: choix }] = await Promise.all([
    bd.from('analyse_ia')
      .select('id, cree_le, jours, texte, automatique, modele, jetons_entree, jetons_sortie')
      .eq('structure_id', c.id).order('cree_le', { ascending: false }).limit(20),
    bd.from('analyse_ia_consentement').select('consenti, cree_le')
      .eq('structure_id', c.id).order('cree_le', { ascending: false }).limit(1),
  ]);
  if (error) return echoue(error);

  const accord = choix?.[0];
  ouvrirPanneau(`${c.nom} — analyses IA`, `
    <button class="bouton sombre" id="retourFiche4">Retour à la fiche</button>
    <div class="carte ${accord?.consenti ? 'ok' : ''}" style="margin-top:12px">
      <div class="nom">${accord?.consenti ? 'Accord du propriétaire : oui' : accord ? 'Accord retiré par le propriétaire' : 'Le propriétaire n’a jamais répondu'}</div>
      <p class="info">${accord
        ? `Dernier choix le ${quand(accord.cree_le)}.`
        : 'Sans son accord, rien ne part chez le fournisseur d’IA.'}
        ${accord?.consenti ? 'Chaque lundi, s’il a vendu, il reçoit l’analyse de sa semaine avec une notification.' : ''}</p>
    </div>

    <h3>Les analyses rendues</h3>
    ${(analyses ?? []).length === 0 ? '<p class="info">Aucune analyse pour l’instant.</p>' : analyses.map((a) => `
      <div class="carte">
        <div class="nom">${quand(a.cree_le)} · ${a.jours} jours
          ${a.automatique ? '<span class="etiquette ok">automatique</span>' : '<span class="etiquette accent">demandée</span>'}</div>
        <p style="white-space:pre-wrap;margin:8px 0">${esc(a.texte)}</p>
        <p class="info">${esc(a.modele)}${a.jetons_entree ? ` · ${a.jetons_entree} jetons lus, ${a.jetons_sortie ?? '?'} écrits` : ''}</p>
      </div>`).join('')}
    <p class="info" style="margin-top:16px">
      Les chiffres envoyés au fournisseur sont anonymisés : ni le nom du commerce, ni ceux du personnel, ni les motifs tapés à la main.
    </p>
  `);
  $('#retourFiche4').addEventListener('click', () => ficheCommerce(c));
}

// Combien de temps le stock restant tient au rythme constaté.
function tenue(x, jours) {
  if (x.quantite <= 0) return 'En rupture';
  if (!x.vendus) return 'Ne se vend pas';
  const parJour = x.vendus / jours;
  const reste = Math.floor(x.quantite / parJour);
  return reste <= 0 ? 'Moins d’un jour' : `Environ ${reste} jour(s)`;
}

// --- Carte et stock d'un commerce -------------------------------------------
//
// Charger trois cents articles au pouce sur un téléphone n'est pas raisonnable :
// c'est exactement ce que le clavier apporte. Le commerçant qui nous le demande
// gagne une soirée, et nous gagnons un client qui démarre vraiment.

async function ficheCarte(c) {
  reglerMonnaie(c.devise);
  const [produits, stock, rubriques] = await Promise.all([
    bd.from('produit').select('id, nom, prix_vente, prix_achat, unite, actif, categorie')
      .eq('structure_id', c.id).order('nom'),
    bd.from('stock_actuel').select('produit_id, quantite').eq('structure_id', c.id),
    bd.from('categorie_catalogue').select('code, libelle, rang').order('rang'),
  ]);

  const quantites = new Map((stock.data ?? []).map((l) => [l.produit_id, l.quantite]));
  const libelle = new Map((rubriques.data ?? []).map((r) => [r.code, r.libelle]));
  const rang = new Map((rubriques.data ?? []).map((r) => [r.code, r.rang]));
  const liste = (produits.data ?? []).slice().sort((a, b) =>
    (rang.get(a.categorie) ?? 1e9) - (rang.get(b.categorie) ?? 1e9)
    || String(a.nom).localeCompare(b.nom));

  let rubriqueCourante = null;
  ouvrirPanneau(c.nom + ' — carte et stock', `
    <button class="bouton sombre" id="retourFiche">Retour à la fiche</button>
    <button class="bouton" id="ajouterCatalogue">Ajouter des produits du catalogue</button>
    <button class="bouton" id="importerFichier">Importer un fichier Excel / CSV</button>

    ${liste.length === 0
      ? '<p class="info">Ce commerce n’a aucun produit. Commence par le catalogue.</p>'
      : `<p class="info">
           Saisis une quantité en face des produits livrés, puis enregistre. Les
           champs laissés vides ne bougent rien.
         </p>
         <div class="tableau"><table>
           <thead><tr>
             <th>Produit</th><th class="n">Achat</th><th class="n">Vente</th>
             <th class="n">Marge</th><th class="n">En stock</th>
             <th class="n">Entrée à saisir</th>
           </tr></thead>
           <tbody>
           ${liste.map((p) => {
             const r = libelle.get(p.categorie) ?? 'Sans rubrique';
             const entete = r !== rubriqueCourante
               ? `<tr><td colspan="6" class="info" style="padding-top:14px">${esc(r)}</td></tr>` : '';
             rubriqueCourante = r;
             return entete + `<tr>
               <td>${esc(p.nom)}${p.actif ? '' : ' <span class="info">· retiré de la carte</span>'}
                   <div class="info">${esc(p.unite)}</div></td>
               <td class="n">${p.prix_achat == null ? '<span class="info">—</span>' : argent(p.prix_achat)}</td>
               <td class="n">${p.prix_vente ? argent(p.prix_vente) : '<span class="etiquette accent">prix à saisir</span>'}</td>
               <td class="n">${marge(p)}</td>
               <td class="n">${quantites.get(p.id) ?? 0}</td>
               <td class="n"><input data-entree="${esc(p.id)}" type="number" min="1"
                     style="width:110px;text-align:right" /></td>
             </tr>`;
           }).join('')}
           </tbody>
         </table></div>
         <button class="bouton ok" id="enregistrerEntrees">Enregistrer les entrées</button>`}
  `);

  $('#retourFiche').addEventListener('click', () => ficheCommerce(c));
  $('#ajouterCatalogue').addEventListener('click', () => ficheCatalogueCommerce(c));
  $('#importerFichier').addEventListener('click', () => ficheImportFichier(c));

  const bouton = $('#enregistrerEntrees');
  if (!bouton) return;
  bouton.addEventListener('click', async () => {
    const entrees = $$('[data-entree]')
      .map((i) => ({ produit_id: i.dataset.entree, quantite: parseInt(i.value, 10) }))
      .filter((e) => Number.isInteger(e.quantite) && e.quantite > 0);
    if (!entrees.length) return alert('Aucune quantité saisie.');
    const total = entrees.reduce((n, e) => n + e.quantite, 0);
    if (!confirm(`${entrees.length} produit(s), ${total} unité(s) ajoutées au stock de ${c.nom}. `
                 + `L’entrée portera le nom de Mon Djê. Confirmer ?`)) return;
    bouton.disabled = true;
    try {
      await appelerFonction('charger-stock-commerce', { structure_id: c.id, entrees });
      ficheCarte(c);
    } catch (e) {
      echoue(e);
      bouton.disabled = false;
    }
  });
}

// Importer la liste de produits d'un commerce depuis son fichier (le modèle Excel du site, enregistré en CSV). Les mêmes règles que
// dans l'application (cms/importer.js est compilé depuis maquis/src/importer.ts) : on lit, on montre ce qui passe et ce qui est refusé,
// puis seulement on écrit. Le fichier ne quitte pas ce navigateur : seules les lignes valides partent vers le serveur.
async function ficheImportFichier(c) {
  reglerMonnaie(c.devise);
  const importeur = await import('./importer.js');
  const { data: existants } = await bd.from('produit').select('nom').eq('structure_id', c.id);
  let analyse = null;

  ouvrirPanneau(c.nom + ' — importer un fichier', `
    <button class="bouton sombre" id="retourCarte">Retour à la carte</button>
    <p class="info">
      Le fichier du commerçant : le modèle Excel de mondje.ci, enregistré en <b>CSV</b> (Fichier &gt; Enregistrer sous &gt; « CSV UTF-8 »).
      Colonnes : Nom, Unité, Prix de vente, Prix d’achat, Stock. Seuls le nom et le prix de vente sont obligatoires.
      Un produit déjà sur sa carte n’est jamais écrasé. ${importeur.MAX_LIGNES} lignes au plus.
    </p>
    <label>Fichier (.csv)<input id="fichierImport" type="file" accept=".csv,.txt,text/csv" /></label>
    <div id="apercuImport"></div>
    <button class="bouton ok" id="lancerImport" style="display:none">Importer</button>
  `);

  $('#retourCarte').addEventListener('click', () => ficheCarte(c));
  $('#fichierImport').addEventListener('change', async (ev) => {
    const fichier = ev.target.files[0];
    if (!fichier) return;
    $('#lancerImport').style.display = 'none';
    if (/\.xlsx?$/i.test(fichier.name)) {
      $('#apercuImport').innerHTML = '<p class="erreur">Ce fichier est un classeur Excel. Dans Excel : Fichier &gt; Enregistrer sous &gt; « CSV UTF-8 », puis choisis le .csv.</p>';
      return;
    }
    const octets = new Uint8Array(await fichier.arrayBuffer());
    let texte = new TextDecoder('utf-8').decode(octets);
    if (importeur.aDesCaracteresAbimes(texte)) texte = importeur.decoderAnsi(octets);   // Excel français : Windows-1252
    analyse = importeur.analyserImport(texte, (existants ?? []).map((p) => p.nom), monnaieCommerce.dec);
    const a = analyse;
    if (a.illisible) { $('#apercuImport').innerHTML = `<p class="erreur">${esc(a.illisible)}</p>`; return; }
    $('#apercuImport').innerHTML = `
      <div class="carte ${a.valides.length ? 'ok' : 'danger'}">
        <div class="nom">${a.valides.length} produit(s) prêt(s) à importer · ${a.refus.length} ligne(s) refusée(s)</div>
        ${a.tropLong ? `<div class="info">Fichier trop long : seules les ${importeur.MAX_LIGNES} premières lignes sont lues.</div>` : ''}
      </div>
      ${a.valides.length ? `<div class="tableau"><table>
        <thead><tr><th>Produit</th><th>Unité</th><th class="n">Vente</th><th class="n">Achat</th><th class="n">Stock</th></tr></thead>
        <tbody>${a.valides.slice(0, 60).map((l) => `<tr><td>${esc(l.nom)}</td><td>${esc(l.unite)}</td>
          <td class="n">${argent(l.prixVente)}</td><td class="n">${l.prixAchat == null ? '—' : argent(l.prixAchat)}</td><td class="n">${l.stock}</td></tr>`).join('')}</tbody>
      </table></div>${a.valides.length > 60 ? `<p class="info">… et ${a.valides.length - 60} autre(s).</p>` : ''}` : ''}
      ${a.refus.length ? `<h3>Refusées</h3><div class="tableau"><table><tbody>${a.refus.slice(0, 60).map((r) =>
        `<tr><td>ligne ${r.ligne}</td><td>${esc(r.nom)}</td><td class="info">${esc(r.raison)}</td></tr>`).join('')}</tbody></table></div>` : ''}
    `;
    if (a.valides.length) $('#lancerImport').style.display = '';
  });

  $('#lancerImport').addEventListener('click', async (ev) => {
    if (!analyse?.valides.length) return;
    const total = analyse.valides.reduce((n, l) => n + l.stock, 0);
    if (!confirm(`${analyse.valides.length} produit(s) et ${total} unité(s) de stock ajoutés chez ${c.nom}. `
                 + `L’entrée de stock portera le nom de Mon Djê. Confirmer ?`)) return;
    ev.target.disabled = true;
    try {
      const r = await appelerFonction('importer-produits-commerce', {
        structure_id: c.id,
        lignes: analyse.valides.map((l) => ({ nom: l.nom, unite: l.unite, prix_vente: l.prixVente, prix_achat: l.prixAchat, stock: l.stock })),
      });
      alert(`${r.crees} produit(s) créé(s)${r.ignores ? `, ${r.ignores} déjà présent(s) ignoré(s)` : ''}.`);
      ficheCarte(c);
    } catch (e) {
      echoue(e);
      ev.target.disabled = false;
    }
  });
}

// Ce qui reste au commerçant sur chaque vente. Muet tant que le prix d'achat
// manque : un chiffre faux vaut moins que pas de chiffre.
function marge(p) {
  if (p.prix_achat == null || !p.prix_vente) return '<span class="info">—</span>';
  const gain = p.prix_vente - p.prix_achat;
  const part = Math.round((gain / p.prix_vente) * 100);
  return `${argent(gain)} <span class="info">${part} %</span>`;
}

// Le catalogue, filtré par rubrique : deux cent cinquante lignes d'un coup ne
// se lisent pas, même sur grand écran.
// `choix` : l'activité que l'équipe a choisie dans la liste (un commerce peut tenir plusieurs métiers) ; à défaut, celle de son type
// (les mêmes règles que l'application, maquis/src/activites.ts).
async function ficheCatalogueCommerce(c, choix) {
  reglerMonnaie(c.devise);
  const activite = choix ?? ({ restauration: 'bar_maquis', marche: 'marche', vente_directe: 'marche' }[c.type_commerce] ?? 'boutique');
  const [articles, deja] = await Promise.all([
    bd.from('catalogue_produit')
      .select('id, nom, contenance, categorie, unite, categorie_catalogue (libelle, rang)')
      .eq('actif', true).contains('activites', [activite]).order('nom'),
    bd.from('produit').select('nom').eq('structure_id', c.id),
  ]);

  const nomComplet = (a) => (a.contenance ? a.nom + ' ' + a.contenance : a.nom);
  const pris = new Set((deja.data ?? []).map((p) => String(p.nom).trim().toLowerCase()));
  const libres = (articles.data ?? [])
    .filter((a) => !pris.has(nomComplet(a).trim().toLowerCase()))
    .sort((x, y) => (x.categorie_catalogue?.rang ?? 1e9) - (y.categorie_catalogue?.rang ?? 1e9)
      || nomComplet(x).localeCompare(nomComplet(y)));

  const desRubriques = [...new Map(libres.map((a) =>
    [a.categorie, a.categorie_catalogue?.libelle ?? a.categorie])).entries()];

  ouvrirPanneau(c.nom + ' — ajouter des produits', `
    <button class="bouton sombre" id="retourCarte">Retour à la carte</button>
    <p class="info">
      Le prix d'achat est facultatif : sans lui, pas de marge ni d'argent
      immobilisé, mais le produit se vend quand même.
      Saisis un prix de vente en face des produits qu'il vend. Sans prix, le produit
      arrive sur sa carte mais reste invendable tant qu'il n'a pas fixé le sien :
      un article à 0 F ne doit jamais partir en caisse.
    </p>
    <div class="ligne-champs">
      <label>Métier
        <select id="choixActivite">
          ${Object.entries(ACTIVITES).map(([code, lib]) =>
            `<option value="${code}"${code === activite ? ' selected' : ''}>${esc(lib)}</option>`).join('')}
        </select>
      </label>
      <label>Rubrique
        <select id="filtreRubrique">
          <option value="">Toutes les rubriques</option>
          ${desRubriques.map(([code, lib]) =>
            `<option value="${esc(code)}">${esc(lib)}</option>`).join('')}
        </select>
      </label>
      <label>Chercher<input id="filtreNom" placeholder="Nom du produit" /></label>
    </div>
    <div id="listeCatalogue"></div>
    <button class="bouton ok" id="ajouterLesProduits">Ajouter les produits</button>
  `);

  // Les prix saisis survivent au changement de filtre : on les garde ici, pas
  // dans le HTML qu'on redessine.
  const prix = new Map();
  const achats = new Map();

  const dessiner = () => {
    const r = $('#filtreRubrique').value;
    const mot = $('#filtreNom').value.trim().toLowerCase();
    const vus = libres.filter((a) =>
      (!r || a.categorie === r) && (!mot || nomComplet(a).toLowerCase().includes(mot)));
    let courante = null;
    $('#listeCatalogue').innerHTML = vus.length === 0
      ? '<p class="info">Rien à ajouter ici : tout est déjà sur sa carte.</p>'
      : `<div class="tableau"><table><tbody>${vus.slice(0, 400).map((a) => {
          const lib = a.categorie_catalogue?.libelle ?? a.categorie;
          const entete = lib !== courante
            ? `<tr><td colspan="3" class="info" style="padding-top:14px">${esc(lib)}</td></tr>` : '';
          courante = lib;
          return entete + `<tr>
            <td>${esc(nomComplet(a))}<div class="info">${esc(a.unite)}</div></td>
            <td class="n"><input data-achat="${esc(a.id)}" type="number" min="0" step="any"
                  placeholder="Achat" value="${esc(achats.get(a.id) ?? '')}"
                  style="width:100px;text-align:right" /></td>
            <td class="n"><input data-prix="${esc(a.id)}" type="number" min="0" step="any"
                  placeholder="Vente" value="${esc(prix.get(a.id) ?? '')}"
                  style="width:100px;text-align:right" /></td>
          </tr>`;
        }).join('')}</tbody></table></div>`
        + (vus.length > 400 ? '<p class="info">Affichage limité à 400 lignes : affine la recherche.</p>' : '');
  };

  dessiner();
  $('#filtreRubrique').addEventListener('change', () => { garderPrix(); dessiner(); });
  $('#filtreNom').addEventListener('input', () => { garderPrix(); dessiner(); });
  $('#retourCarte').addEventListener('click', () => ficheCarte(c));
  $('#choixActivite').addEventListener('change', (e) => ficheCatalogueCommerce(c, e.target.value));

  function garderPrix() {
    const noter = (carte, attribut) => $$(`[data-${attribut}]`).forEach((i) => {
      if (i.value.trim()) carte.set(i.dataset[attribut], i.value.trim());
      else carte.delete(i.dataset[attribut]);
    });
    noter(prix, 'prix');
    noter(achats, 'achat');
  }

  $('#ajouterLesProduits').addEventListener('click', async (ev) => {
    garderPrix();
    const produits = [...prix.entries()]
      .map(([catalogue_id, v]) => {
        const achat = montantSaisi(achats.get(catalogue_id));
        return {
          catalogue_id,
          prix: montantSaisi(v),
          ...(Number.isInteger(achat) ? { prix_achat: achat } : {}),
        };
      })
      .filter((p) => Number.isInteger(p.prix) && p.prix >= 0);
    if (!produits.length) return alert('Saisis au moins un prix.');
    ev.target.disabled = true;
    try {
      const r = await appelerFonction('ajouter-produits-commerce', { structure_id: c.id, produits });
      alert(`${r.ajoutes} produit(s) ajouté(s) à la carte de ${c.nom}.`
            + (r.ignores ? `\n${r.ignores} déjà présent(s), laissé(s) tels quels.` : '')
            + (r.sans_prix ? `\n${r.sans_prix} sans prix : invendables tant que le propriétaire n’a pas fixé le sien.` : ''));
      ficheCarte(c);
    } catch (e) {
      echoue(e);
      ev.target.disabled = false;
    }
  });
}

// --- L'activité d'un commerce ----------------------------------------------

const GENRES = {
  encaissement: 'Encaissement', paiement_declare: 'Paiement déclaré',
  contestation: 'Contestation', paiement_annule: 'Paiement annulé', correction: 'Paiement corrigé',
  commande_annulee: 'Commande annulée',
  stock_entree: 'Entrée de stock', stock_perte: 'Perte',
  stock_ajustement: 'Ajustement', stock_retour: 'Retour',
  caisse_ouverte: 'Caisse ouverte', caisse_fermee: 'Caisse fermée',
  intervention: 'Intervention Mon Djê',
};

async function ficheActivite(c) {
  reglerMonnaie(c.devise);
  const { data, error } = await bd.from('activite_commerce')
    .select('*').eq('structure_id', c.id).order('quand', { ascending: false }).limit(300);
  if (error) return echoue(error);

  ouvrirPanneau(c.nom + ' — historique', `
    <button class="bouton sombre" id="retourFiche2">Retour à la fiche</button>
    <label>N'afficher que
      <select id="filtreGenre">
        <option value="">Tout</option>
        ${Object.entries(GENRES).map(([g, l]) =>
          `<option value="${g}">${esc(l)}</option>`).join('')}
      </select>
    </label>
    <div id="frise"></div>
  `);

  const dessiner = () => {
    const g = $('#filtreGenre').value;
    const vus = (data ?? []).filter((l) => !g || l.genre === g);
    $('#frise').innerHTML = vus.length === 0
      ? '<p class="info">Rien à montrer.</p>'
      : `<div class="tableau"><table>
           <thead><tr><th>Quand</th><th>Quoi</th><th>Qui</th><th>Détail</th><th class="n">Montant</th></tr></thead>
           <tbody>${vus.map((l) => `<tr>
             <td>${quand(l.quand)}</td>
             <td>${esc(GENRES[l.genre] ?? l.genre)}</td>
             <td>${esc(l.qui)}</td>
             <td>${esc(ACTIONS[l.resume] ?? l.resume)}</td>
             <td class="n">${l.montant == null ? '' : argent(l.montant)}</td>
           </tr>`).join('')}</tbody>
         </table></div>
         <p class="info">${vus.length} évènement(s), du plus récent au plus ancien.</p>`;
  };

  dessiner();
  $('#filtreGenre').addEventListener('change', dessiner);
  $('#retourFiche2').addEventListener('click', () => ficheCommerce(c));
}

// Les deux messages envoyés à un commerce accepté. Le tutoiement est celui de l'application et des conditions.
// Le montant de l'abonnement n'est pas écrit ici : il s'affiche dans l'application avant tout paiement.
function messageBienvenue(d) {
  const prenom = String(d.nom_proprietaire ?? '').trim().split(/\s+/)[0];
  if (d.pays === 'GH') {
    return `Hello${prenom ? ` ${prenom}` : ''}, welcome to Mon Djê! 🎉
Your request for “${d.nom_commerce}” has been accepted.

🎁 Your first month is free. If you then use Mon Djê regularly, you keep a launch rate at half price. The amount is always shown before any payment.

To get started (5 minutes):

1️⃣ Install the app on your Android phone (version 7 or newer), from the Play Store:
https://play.google.com/store/apps/details?id=ci.mondje.app
No Play Store on your phone? Use the page https://mondje.ci/telecharger/?lang=en (Chrome may show “Potentially dangerous file”: tap “Download anyway”, then “Install anyway”, not “OK”).
⚠️ Only install the app from the Play Store or from mondje.ci: a file received from elsewhere can be a fake copy that steals your codes.

2️⃣ Open the app. I will send you your business code, your employee no. and your temporary secret code in another message.

3️⃣ Change your secret code (Profile → Change my code), then read and accept the terms of use.

4️⃣ Add your products: choose them from the Mon Djê catalogue, enter them one by one, or import your Excel list with our template (https://mondje.ci/modeles/). Then create one account for each person on your team (the “Staff” button on your home screen): your business code is also given to your staff so they can sign in.

📖 The step-by-step guide, by role: https://mondje.ci/guide/?lang=en

A question? Reply here or write to us on WhatsApp: +225 05 65 75 03 03.
An idea to improve Mon Djê? https://mondje.ci/propositions/?lang=en

Good luck and good sales!
The Mon Djê team`;
  }
  return `Bonjour${prenom ? ` ${prenom}` : ''}, bienvenue sur Mon Djê ! 🎉
Ta demande pour « ${d.nom_commerce} » est acceptée.

🎁 Ton premier mois est offert. Si tu te sers ensuite de Mon Djê régulièrement, tu gardes un tarif de lancement à moitié prix. Le montant s'affiche toujours avant tout paiement.

Pour commencer (5 minutes) :

1️⃣ Installe l'application sur ton téléphone Android (version 7 ou plus récente), depuis le Play Store :
https://play.google.com/store/apps/details?id=ci.mondje.app
Pas de Play Store sur ton téléphone ? Utilise la page https://mondje.ci/telecharger/ (Chrome peut afficher « Fichier potentiellement dangereux » : touche « Télécharger quand même », puis « Installer quand même », pas « OK »).
⚠️ N'installe l'application que depuis le Play Store ou depuis mondje.ci : un fichier reçu d'ailleurs peut être une fausse copie qui vole tes codes.

2️⃣ Ouvre l'application. Je t'envoie dans un autre message ton code commerce, ton n° d'employé et ton code secret provisoire.

3️⃣ Change ton code secret (Profil → Changer mon code secret), puis lis et accepte les conditions d'utilisation.

4️⃣ Ajoute tes produits : choisis-les dans le catalogue Mon Djê, saisis-les un par un, ou importe ta liste Excel avec notre modèle (https://mondje.ci/modeles/). Puis crée un compte par personne de ton équipe (bouton « Personnel » sur ton accueil) : ton code commerce se donne aussi à ton personnel pour se connecter.

📖 Le guide pas à pas, par rôle : https://mondje.ci/guide/

Une question ? Réponds ici ou écris-nous sur WhatsApp : 05 65 75 03 03.
Une idée pour améliorer Mon Djê ? https://mondje.ci/propositions/

Bon courage et bonnes ventes !
L'équipe Mon Djê`;
}

function messageIdentifiants(d, codeCommerce, codeEmploye, codeSecret) {
  const prenom = String(d.nom_proprietaire ?? '').trim().split(/\s+/)[0];
  if (d.pays === 'GH') {
    return `${prenom ? `${prenom}, here are` : 'Here are'} your Mon Djê sign-in details for “${d.nom_commerce}”:

• Business code: ${codeCommerce}
• Employee no.: ${codeEmploye}
• Temporary secret code: ${codeSecret}

Change this secret code as soon as you first sign in (Profile → Change my code). Do not give it to anyone, not even to us: Mon Djê will never ask you for it.`;
  }
  return `${prenom ? `${prenom}, voici` : 'Voici'} tes identifiants Mon Djê pour « ${d.nom_commerce} » :

• Code commerce : ${codeCommerce}
• N° d'employé : ${codeEmploye}
• Code secret provisoire : ${codeSecret}

Change ce code secret dès ta première connexion (Profil → Changer mon code secret). Ne le donne à personne, pas même à nous : Mon Djê ne te le demandera jamais.`;
}

// Un code neuf ne s'affiche qu'une fois : il n'est écrit nulle part, ni chez
// nous ni dans la base. Cette page est le seul endroit où on le voit, d'où le
// message tout prêt à envoyer au commerçant avant de quitter l'écran.
function montrerCode(commerce, r) {
  const message = commerce.pays === 'GH'
    ? `${r.membre}, your Mon Djê secret code for “${r.structure}” has been reset.\n\n`
      + `• Business code: ${r.code_commerce}\n• Employee no.: ${r.code_employe}\n• New secret code: ${r.code_secret}\n\n`
      + `Your old code no longer works. Change this one as soon as you sign in (Profile → Change my code).\n`
      + `If you did not ask for this, let us know right away.`
    :
    `${r.membre}, ton code secret Mon Djê pour « ${r.structure} » a été réinitialisé.

`
    + `• Code commerce : ${r.code_commerce}
`
    + `• N° d'employé : ${r.code_employe}
`
    + `• Nouveau code secret : ${r.code_secret}

`
    + `Ton ancien code ne marche plus. Change celui-ci dès ta connexion `
    + `(Profil → Changer mon code secret).
`
    + `Si tu n'as rien demandé, préviens-nous tout de suite.`;
  const numero = numeroWhatsApp(r.telephone ?? commerce.telephone);

  ouvrirPanneau('Nouveau code secret', `
    <div class="carte accent">
      ${champLecture('Personne', `${r.membre} · ${r.structure}`)}
      ${champLecture('Code commerce', r.code_commerce)}
      ${champLecture("N° d'employé", r.code_employe)}
      ${champLecture('Code secret', r.code_secret)}
      <p class="info">
        Ce code ne se réaffichera jamais. Envoie-le maintenant ; s'il se perd,
        il faudra en tirer un autre.
      </p>
    </div>
    ${numero
      ? `<a class="bouton ok" style="display:inline-block;text-decoration:none"
           href="https://wa.me/${numero}?text=${encodeURIComponent(message)}"
           target="_blank" rel="noopener">Envoyer par WhatsApp</a>`
      : '<p class="info">Ce commerce n’a pas de numéro WhatsApp enregistré.</p>'}
    <button class="bouton sombre" id="copier">Copier le message</button>
  `);

  $('#copier').addEventListener('click', async (ev) => {
    try {
      await navigator.clipboard.writeText(message);
      ev.target.textContent = 'Message copié';
    } catch {
      ev.target.textContent = 'Copie refusée par le navigateur';
    }
  });
}

// Wave, WhatsApp et les autres veulent le numéro au format international ;
// les commerces saisissent « 0505522776 ».
function numeroWhatsApp(tel) {
  const chiffres = String(tel ?? '').replace(/\D/g, '');
  if (chiffres.length === 10 && chiffres.startsWith('0')) return `225${chiffres}`;
  if (chiffres.length === 13 && chiffres.startsWith('225')) return chiffres;
  return chiffres.length >= 8 ? chiffres : '';
}

const champLecture = (libelle, valeur) => valeur
  ? `<div class="info">${esc(libelle)}</div><div class="nom" style="margin-bottom:10px">${esc(valeur)}</div>`
  : '';

// --- Démarrage -------------------------------------------------------------

bd.auth.getSession().then(({ data }) => { if (data.session) demarrer(); });
