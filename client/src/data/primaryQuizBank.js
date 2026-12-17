const LV = ["facile","moyen","difficile","défi"];
const rnd = (a,b)=>a+Math.floor(Math.random()*(b-a+1));
const shuffle = a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

function makeMath(L,g){
  const m=[10,20,50,100,500,1000][g-1], t=[3,5,9,10,12,12][g-1];
  let q,ans,ex,a,b,c;
  if(L==="facile"){ a=rnd(1,m); b=rnd(1,m);
    if(Math.random()<.5){ ans=a+b; q=`Calcule ${a} + ${b}.`; ex=`${a} + ${b} = ${ans}.`; }
    else { if(a<b){ const x=a; a=b; b=x; } ans=a-b; q=`Calcule ${a} − ${b}.`; ex=`${a} − ${b} = ${ans}.`; } }
  else if(L==="moyen"){ a=rnd(2,t); b=rnd(2,t);
    if(g>=4&&Math.random()<.5){ ans=a; q=`Calcule ${a*b} ÷ ${b}.`; ex=`${a*b} ÷ ${b} = ${a}, car ${a} × ${b} = ${a*b}.`; }
    else { ans=a*b; q=`Calcule ${a} × ${b}.`; ex=`${a} × ${b} = ${ans}.`; } }
  else if(L==="difficile"){ a=rnd(Math.ceil(m/2),m); b=rnd(1,Math.ceil(m/2)); c=rnd(1,a); ans=a+b-c;
    q=`Paul a ${a} billes. Il en gagne ${b}, puis il en perd ${c}. Combien de billes a-t-il maintenant ?`; ex=`${a} + ${b} − ${c} = ${ans}.`; }
  else if(g<=2){ ans=rnd(1,m/2); b=rnd(1,m/2); q=`Quel nombre manque : ? + ${b} = ${ans+b} ?`; ex=`${ans+b} − ${b} = ${ans}.`; }
  else if(Math.random()<.5){ a=rnd(2,9); b=rnd(2,9); c=rnd(2,t); ans=(a+b)*c; q=`Calcule (${a} + ${b}) × ${c}.`; ex=`D’abord la parenthèse : ${a} + ${b} = ${a+b}, puis ${a+b} × ${c} = ${ans}.`; }
  else { a=rnd(2,t); ans=rnd(2,t); q=`Quel nombre manque : ? × ${a} = ${a*ans} ?`; ex=`${a*ans} ÷ ${a} = ${ans}.`; }
  const s=new Set([ans]);
  for(const x of shuffle([1,2,3,4,5,6,10,-1,-2,-10])){ if(s.size>=4) break; if(ans+x>=0) s.add(ans+x); }
  for(let k=11;s.size<4;k++) s.add(ans+k);
  const ch=shuffle([...s]);
  return {subject:"Mathématiques",grade:"P"+g,domain:"Calcul",lang:"fr-FR",difficulty:L,
    duration:{facile:15,moyen:20,difficile:30,"défi":30}[L],q,choices:ch.map(String),answer:ch.indexOf(ans),explanation:ex};
}

const SUBJECTS=["Français","Mathématiques","Culture générale","Sport","Découverte du monde","Anglais","Kinyarwanda"];
const LVN={f:"facile",m:"moyen",d:"difficile"};
const RAW=[
["Français",1,"f","Quelle est la première lettre du mot « maman » ?","M",["P","A","N"],"Le mot maman commence par la lettre M."],
["Français",1,"m","Combien de syllabes entends-tu dans « ba-na-ne » ?","3",["1","2","4"],"Ba-na-ne se coupe en 3 syllabes."],
["Français",2,"f","Quel mot désigne un animal ?","chat",["table","livre","stylo"],"Le chat est un animal."],
["Français",2,"m","Complète : Le garçon ___ au ballon. (jouer)","joue",["jouent","jouons","jouez"],"Avec « le garçon » (il), on écrit joue."],
["Français",3,"f","Quel est le pluriel de « cheval » ?","chevaux",["chevals","chevaus","chevales"],"Les noms en -al font souvent leur pluriel en -aux."],
["Français",3,"m","Quel est le contraire de « grand » ?","petit",["gros","haut","long"],"Le contraire de grand est petit."],
["Français",4,"f","Dans « Les enfants chantent », quel est le verbe ?","chantent",["enfants","Les","Les enfants"],"Le verbe dit ce que font les enfants : ils chantent."],
["Français",4,"m","Conjugue « finir » au présent : nous ___","finissons",["finons","finissent","finirons"],"Finir au présent : nous finissons."],
["Français",5,"f","Quelle phrase est écrite correctement ?","Elles sont parties hier.",["Elles est parties hier.","Elle sont parti hier.","Elles sont parti hier."],"Le verbe s’accorde avec « elles » et le participe passé aussi."],
["Français",5,"m","Quel est le passé composé de « je mange » ?","j’ai mangé",["je mangeais","je mangerai","je suis mangé"],"Le passé composé se forme avec avoir + participe passé."],
["Français",6,"m","Quel est le participe passé du verbe « prendre » ?","pris",["prit","prendu","prenu"],"Le participe passé de prendre est pris."],
["Français",6,"d","Dans « Il court rapidement », quelle est la nature de « rapidement » ?","adverbe",["adjectif","nom","verbe"],"Rapidement dit comment il court : c’est un adverbe."],
["Français",6,"d","Quel temps est utilisé dans « Nous aurons fini demain » ?","futur antérieur",["futur simple","passé composé","plus-que-parfait"],"Auxiliaire au futur + participe passé : futur antérieur."],
["Culture générale",1,"f","De quelle couleur est le ciel par beau temps ?","bleu",["vert","rouge","noir"],"Par beau temps, le ciel est bleu."],
["Culture générale",2,"f","Combien y a-t-il de jours dans une semaine ?","7",["5","6","8"],"Une semaine compte 7 jours."],
["Culture générale",2,"m","Quelle est la capitale de la RD Congo ?","Kinshasa",["Goma","Lubumbashi","Kisangani"],"La capitale de la RD Congo est Kinshasa."],
["Culture générale",3,"f","Quel grand fleuve donne son nom à la RD Congo ?","le fleuve Congo",["le Nil","le Niger","le Zambèze"],"Le fleuve Congo traverse le pays."],
["Culture générale",3,"m","Quel est le plus grand océan du monde ?","l’océan Pacifique",["l’océan Atlantique","l’océan Indien","l’océan Arctique"],"Le Pacifique est le plus grand océan."],
["Culture générale",4,"f","Sur quel continent se trouve la RD Congo ?","l’Afrique",["l’Asie","l’Europe","l’Amérique"],"La RD Congo est en Afrique centrale."],
["Culture générale",4,"m","Quel grand lac borde les villes de Goma et de Gisenyi ?","le lac Kivu",["le lac Tanganyika","le lac Victoria","le lac Albert"],"Goma et Gisenyi sont au bord du lac Kivu."],
["Culture générale",5,"f","En quelle année la RD Congo est-elle devenue indépendante ?","1960",["1958","1962","1965"],"L’indépendance a été proclamée le 30 juin 1960."],
["Culture générale",5,"m","Quel est le plus long fleuve d’Afrique ?","le Nil",["le Congo","le Niger","le Zambèze"],"Le Nil est le plus long fleuve d’Afrique."],
["Culture générale",5,"d","Qui a été le premier Premier ministre de la RD Congo indépendante ?","Patrice Lumumba",["Joseph Kasa-Vubu","Mobutu Sese Seko","Laurent-Désiré Kabila"],"Patrice Lumumba a dirigé le premier gouvernement en 1960 ; Joseph Kasa-Vubu était le président."],
["Culture générale",6,"m","Où se trouve le siège de l’Union africaine ?","Addis-Abeba",["Nairobi","Kigali","Kinshasa"],"Le siège de l’Union africaine est à Addis-Abeba, en Éthiopie."],
["Culture générale",6,"d","Quelle est la plus haute montagne d’Afrique ?","le Kilimandjaro",["le mont Kenya","le Rwenzori","le mont Cameroun"],"Le Kilimandjaro, en Tanzanie, culmine à environ 5 895 m."],
["Sport",1,"f","Avec quoi joue-t-on au football ?","un ballon",["une raquette","un arc","une corde"],"Au football, on joue avec un ballon."],
["Sport",2,"f","Combien de joueurs une équipe de football a-t-elle sur le terrain ?","11",["5","7","9"],"Une équipe de football aligne 11 joueurs."],
["Sport",2,"m","Quel sport se joue avec un ballon au-dessus d’un filet ?","le volleyball",["le football","la natation","le judo"],"Au volleyball, on renvoie le ballon par-dessus le filet."],
["Sport",3,"f","Combien de joueurs une équipe de basketball a-t-elle sur le terrain ?","5",["6","7","11"],"Une équipe de basketball joue à 5."],
["Sport",3,"m","Quel est le rôle du gardien de but ?","empêcher le ballon d’entrer dans le but",["marquer tous les buts","arbitrer le match","distribuer les maillots"],"Le gardien protège le but de son équipe."],
["Sport",4,"f","Combien de temps dure un match de football (sans prolongation) ?","90 minutes",["60 minutes","45 minutes","120 minutes"],"Deux mi-temps de 45 minutes font 90 minutes."],
["Sport",4,"m","Pourquoi faut-il s’échauffer avant le sport ?","pour préparer les muscles et éviter les blessures",["pour être plus fatigué","pour gagner du temps","pour manger"],"L’échauffement prépare le corps à l’effort."],
["Sport",5,"f","Quelle est la longueur d’un tour de piste d’athlétisme ?","400 mètres",["100 mètres","200 mètres","800 mètres"],"Une piste standard mesure 400 m."],
["Sport",5,"m","Que veut dire avoir l’esprit sportif ?","respecter les règles et les adversaires",["gagner à tout prix","se moquer des perdants","tricher sans se faire voir"],"L’esprit sportif, c’est le respect et le fair-play."],
["Sport",6,"f","Tous les combien d’années ont lieu les Jeux olympiques d’été ?","4 ans",["2 ans","3 ans","5 ans"],"Les Jeux olympiques d’été ont lieu tous les 4 ans."],
["Sport",6,"d","Quelle organisation dirige le mouvement olympique ?","le CIO",["la FIFA","la CAF","l’UEFA"],"Le CIO est le Comité international olympique."],
["Découverte du monde",1,"f","Quel animal nous donne du lait ?","la vache",["la poule","le poisson","le serpent"],"La vache donne du lait."],
["Découverte du monde",1,"m","Que faut-il faire avant de manger ?","se laver les mains",["courir","dormir","se coucher"],"Se laver les mains évite les microbes."],
["Découverte du monde",2,"f","Combien de sens l’être humain possède-t-il ?","5",["3","4","6"],"La vue, l’ouïe, le goût, l’odorat et le toucher."],
["Découverte du monde",2,"m","Quelle partie de la plante absorbe l’eau dans le sol ?","les racines",["les feuilles","la fleur","le fruit"],"Les racines puisent l’eau et les sels minéraux."],
["Découverte du monde",3,"f","Quel organe pompe le sang dans le corps ?","le cœur",["le poumon","l’estomac","le foie"],"Le cœur envoie le sang dans tout le corps."],
["Découverte du monde",3,"m","Dans quel état est l’eau d’un glaçon ?","solide",["liquide","gazeux","aucun"],"L’eau gelée est solide."],
["Découverte du monde",4,"f","Quel gaz les plantes absorbent-elles pour fabriquer leur nourriture ?","le dioxyde de carbone",["l’oxygène","l’azote","l’hydrogène"],"Avec la lumière, elles transforment le dioxyde de carbone (photosynthèse)."],
["Découverte du monde",4,"m","Quel animal est un mammifère ?","la baleine",["le requin","le crocodile","la grenouille"],"La baleine allaite ses petits : c’est un mammifère."],
["Découverte du monde",5,"f","Combien de planètes compte le système solaire ?","8",["7","9","10"],"Mercure, Vénus, Terre, Mars, Jupiter, Saturne, Uranus, Neptune."],
["Découverte du monde",5,"m","Quelle maladie est transmise par la piqûre du moustique anophèle ?","le paludisme",["la rougeole","la tuberculose","la varicelle"],"Le paludisme se transmet par certains moustiques."],
["Découverte du monde",6,"m","Que transportent les globules rouges dans le sang ?","l’oxygène",["les microbes","les aliments","les os"],"Les globules rouges transportent l’oxygène."],
["Découverte du monde",6,"d","Qu’est-ce que le recyclage ?","réutiliser des matériaux usagés pour fabriquer de nouveaux objets",["jeter les déchets dans la nature","brûler tous les déchets","acheter plus d’objets neufs"],"Le recyclage protège l’environnement."],
["Anglais",1,"f","What color is a banana?","yellow",["blue","red","green"],"A banana is yellow."],
["Anglais",1,"m","How do you say « chat » in English?","cat",["dog","cow","bird"],"Chat means cat."],
["Anglais",2,"f","Choose the right word: I ___ a boy.","am",["is","are","be"],"We say I am."],
["Anglais",2,"m","What is the plural of « book » ?","books",["bookes","bookies","book"],"We add s: books."],
["Anglais",3,"f","Which day comes after Monday?","Tuesday",["Sunday","Wednesday","Friday"],"Monday, Tuesday, Wednesday…"],
["Anglais",3,"m","She ___ to school every day.","goes",["go","going","gone"],"With she, we say goes."],
["Anglais",4,"f","What is the past tense of « go » ?","went",["goed","gone","going"],"Go is irregular: go, went, gone."],
["Anglais",4,"f","Which planet do we live on?","Earth",["Mars","Jupiter","Venus"],"We live on planet Earth."],
["Anglais",4,"m","There ___ three books on the table.","are",["is","am","be"],"Three books is plural, so we say are."],
["Anglais",5,"f","What is the opposite of HOT?","cold",["warm","big","fast"],"The opposite of hot is cold."],
["Anglais",5,"m","She is taller ___ me.","than",["then","that","as"],"We use than to compare."],
["Anglais",6,"m","What is the comparative of « good » ?","better",["gooder","more good","best"],"Good, better, best."],
["Anglais",6,"d","Choose the correct sentence.","He doesn’t like football.",["He don’t like football.","He not like football.","He doesn’t likes football."],"With he, we use doesn’t + the base verb."],
["Kinyarwanda",1,"f","« Muraho » bivuga iki mu gifaransa ?","Bonjour",["Merci","Au revoir","Pardon"],"Muraho bisobanura Bonjour."],
["Kinyarwanda",1,"m","« Murakoze » bivuga iki mu gifaransa ?","Merci",["Bonjour","Au revoir","Pardon"],"Murakoze bisobanura Merci."],
["Kinyarwanda",2,"f","« Amazi » ni iki mu gifaransa ?","l’eau",["le lait","le pain","le feu"],"Amazi ni l’eau."],
["Kinyarwanda",2,"m","« Igitabo » ni iki mu gifaransa ?","le livre",["le stylo","la table","le cahier"],"Igitabo ni le livre."],
["Kinyarwanda",3,"f","Umwarimu ni nde ?","uwigisha abanyeshuri",["umuhinzi","umushoferi","umuganga"],"Umwarimu yigisha abanyeshuri mu ishuri."],
["Kinyarwanda",3,"m","Uzuza : rimwe, kabiri, ___","gatatu",["kane","gatanu","icumi"],"Ibikurikirana ni rimwe, kabiri, gatatu."],
["Kinyarwanda",4,"f","Ni uwuhe munsi ukurikira kuwa mbere ?","kuwa kabiri",["kuwa gatatu","kuwa gatanu","ku cyumweru"],"Kuwa mbere, kuwa kabiri, kuwa gatatu…"],
["Kinyarwanda",4,"m","« Amata » ni iki mu gifaransa ?","le lait",["l’eau","le miel","le beurre"],"Amata ni le lait."],
["Kinyarwanda",5,"f","« Inka » ni iyihe nyamaswa mu gifaransa ?","la vache",["la chèvre","le chien","le mouton"],"Inka ni la vache."],
["Kinyarwanda",5,"m","« Kurya » bivuga iki mu gifaransa ?","manger",["boire","dormir","lire"],"Kurya ni manger."],
["Kinyarwanda",6,"m","« Kwiga » bivuga iki mu gifaransa ?","apprendre",["manger","courir","chanter"],"Kwiga ni apprendre (étudier)."],
["Kinyarwanda",6,"d","« Kunywa » bivuga iki mu gifaransa ?","boire",["manger","lire","écrire"],"Kunywa ni boire."]
];

/** Fabrique une question à 4 choix mélangés (une seule bonne réponse). */
function mkQ(subject,g,lv,q,ans,wr,ex){
  const lang=subject==="Anglais"?"en-GB":subject==="Kinyarwanda"?"rw-RW":"fr-FR", ch=shuffle([ans,...wr]);
  return {id:"b-"+Math.random().toString(36).slice(2,8),subject,grade:"P"+g,domain:"",lang,difficulty:lv,
    duration:{facile:15,moyen:20,difficile:30,"défi":30}[lv],q,choices:ch,answer:ch.indexOf(ans),explanation:ex||""};
}
const pick=(a,n)=>shuffle(a.slice()).slice(0,n);
const NUMS_EN=["one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen","twenty"];
const NUMS_RW=["rimwe","kabiri","gatatu","kane","gatanu","gatandatu","karindwi","umunani","icyenda","icumi"];
const VERBS=["chanter","danser","parler","jouer","marcher","regarder","porter","trouver","donner"];
const END={je:"e",tu:"es",il:"e",nous:"ons",vous:"ez",ils:"ent"};
/** Générateurs : conjugaison (P2+), nombres en anglais (P1-P2) et en kinyarwanda (P1-P3). */
const GEN={
  "Français":g=>{ if(g<2) return null; const v=VERBS[rnd(0,VERBS.length-1)], st=v.slice(0,-2), P=Object.keys(END), p=P[rnd(0,5)], ans=st+END[p];
    const wr=pick([...new Set(Object.values(END).map(e=>st+e))].filter(x=>x!==ans),3);
    return mkQ("Français",g,g<=3?"facile":"moyen",`Conjugue « ${v} » au présent : ${p} ___`,ans,wr,`${p} ${ans} (verbe en -er au présent).`); },
  "Anglais":g=>{ if(g>2) return null; const n=rnd(1,g===1?10:20), ans=NUMS_EN[n-1];
    return mkQ("Anglais",g,"facile",`How do you say ${n} in English?`,ans,pick(NUMS_EN.slice(0,g===1?10:20).filter(x=>x!==ans),3),`${n} = ${ans}.`); },
  "Kinyarwanda":g=>{ if(g>3) return null; const n=rnd(1,10), ans=NUMS_RW[n-1];
    return mkQ("Kinyarwanda",g,"facile",`Umubare ${n} uvugwa ute mu Kinyarwanda ?`,ans,pick(NUMS_RW.filter(x=>x!==ans),3),`${n} = ${ans}.`); }
};

/** Candidats d’une matière pour la classe g (puis g-1 et g+1 si la banque est trop courte). */
function poolFor(s,g){
  let out=[];
  for(const d of [0,-1,1]){ const gg=g+d; if(gg<1||gg>6) continue;
    out=out.concat(RAW.filter(r=>r[0]===s&&r[1]===gg).map(r=>mkQ(r[0],gg,LVN[r[2]],r[3],r[4],r[5],r[6])));
    if(GEN[s]) for(let i=0;i<40;i++){ const q=GEN[s](gg); if(q) out.push(q); }
    if(out.length>=6) break; }
  return out;
}

/** Construit la liste : une matière par question (Mixte = les 7 à tour de rôle), niveau demandé ou niveau voisin le plus proche. */
function buildPool(c){
  const g=+c.cls.slice(1), subs=c.subject==="Mixte"?SUBJECTS:[c.subject], full=c.level==="Quiz Complet";
  const cache={}, seen=new Set(), out=[];
  for(let k=0,guard=0;out.length<c.count&&guard<c.count*8;k++,guard++){
    const s=subs[k%subs.length], t=full?k%4:LV.indexOf(c.level.toLowerCase()); let q=null;
    if(s==="Mathématiques"){ for(let i=0;i<20&&!q;i++){ const m=makeMath(LV[t],g); if(!seen.has(m.q)) q=m; } }
    else { const cand=(cache[s]=cache[s]||poolFor(s,g)).filter(x=>!seen.has(x.q));
      if(cand.length){ const dist=x=>Math.abs(LV.indexOf(x.difficulty)-t), best=Math.min(...cand.map(dist)); q=shuffle(cand.filter(x=>dist(x)===best))[0]; } }
    if(q){ seen.add(q.q); out.push(q); }
  }
  if(c.order==="random") shuffle(out);
  else if(full) out.sort((x,y)=>LV.indexOf(x.difficulty)-LV.indexOf(y.difficulty));
  return out;
}


export const SUBJECTS_LIST = SUBJECTS;
export const LEVELS = ["Facile","Moyen","Difficile","Défi","Quiz Complet"];
export function spokenText(t){
  return t.replace(/\?(?= [×+])/g,"un nombre").replace(/×/g," fois ").replace(/÷/g," divisé par ").replace(/−/g," moins ")
          .replace(/\+/g," plus ").replace(/=/g," égale ").replace(/[()]/g,", ");
}
export function buildQuiz(config){
  return buildPool({
    cls: config.grade,
    subject: config.subject,
    level: config.level,
    count: config.count,
    order: config.order,
  });
}
