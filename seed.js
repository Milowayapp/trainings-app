// Ausgangsstand vom 08.12.2026
// [key, Name, Gruppe, Gewicht, Wdh-min, Wdh-max, Schritt, Art, Video-ID, im Plan]
// Art: m = Maschine/Kabel, h = je Hantel, l = je Seite (ohne Stange), a = Unterstützung, z = Zusatzgewicht
export const SEED = [
  ["brustpresse","Brustpresse","Brust",105,10,12,5,"m","0577",0],
  ["brust-kh","Brust Hantel","Brust",38,6,8,2,"h",null,0],
  ["obere-brust-kh","Obere Brust Hantel","Brust",26,7,8,2,"h","0314",1],
  ["bankdruecken","Bankdrücken Langhantel","Brust",30,7,9,1.25,"l","0025",1],
  ["butterfly","Butterfly","Brust",95,7,9,5,"m","drv-lever-pec-deck-fly",1],
  ["butterfly-kh","Butterfly Hantel","Brust",14,7,8,2,"h","0308",0],

  ["curls-kh","Bizeps Curls Hanteln","Bizeps",14,7,8,2,"h","0294",1],
  ["curls-bank","Bizeps auf Bank","Bizeps",16,6,8,2,"h","0318",1],
  ["bizeps-kraftraum","Bizeps Maschine Kraftraum","Bizeps",27.5,7,8,2.5,"m","0592",0],
  ["bizeps-maschine","Bizeps Maschine","Bizeps",70,7,8,5,"m","0592",0],
  ["bizeps-kabel","Bizeps Kabelzug klein","Bizeps",80,8,10,5,"m","0229",1],

  ["schulterpresse","Schulterpresse","Schultern",70,8,11,5,"m",null,1],
  ["schulter-kh","Schulter Hanteln","Schultern",18,8,11,2,"h","0289",1],
  ["duale-schulterpresse","Duale Schulterpresse","Schultern",27.5,7,9,2.5,"m",null,0],
  ["schulter-lh","Schulter Langhantel","Schultern",15,8,10,1.25,"l","0553",0],
  ["schulterpresse-kh","Schulterpresse Hanteln","Schultern",16,9,9,2,"h","0289",0],
  ["seitheben-maschine","Seitheben Maschine","Schultern",45,9,10,5,"m","0584",1],
  ["seitheben-kh","Seitheben Hantel","Schultern",10,8,8,2,"h","0334",0],

  ["rueckenheber","Rückenheber","Rücken",20,null,null,2.5,"z","0489",0],
  ["deadlift","Deadlift","Rücken",25,7,9,2.5,"l",null,0],
  ["klimmzug","Klimmzug Maschine","Rücken",35,7,9,5,"a",null,0],
  ["reverse-butterfly","Reverse Butterfly","Rücken",40,7,9,5,"m","0602",1],
  ["latzug-maschine","Latzug Maschine","Rücken",105,10,11,5,"m","drv-cable-bar-lateral-pulldown-wide-shoulder-grip",1],
  ["latzug-frei","Latzug frei","Rücken",100,7,9,5,"m","0198",0],
  ["ruderzug-maschine","Ruderzug Maschine","Rücken",71,9,10,5,"m",null,1],
  ["ruderzug-frei","Ruderzug frei","Rücken",85,8,9,5,"m","0208",0],
  ["rudern-power","Rudern Power Maschine","Rücken",40,11,11,5,"m",null,0],
  ["rudern-lh","Rudern Langhantel","Rücken",15,7,8,1.25,"l","0027",0],

  ["trizeps-kabel","Trizeps Kabelzug klein","Trizeps",60,10,10,5,"m","0200",1],
  ["trizeps-kabel-1","Trizeps Kabelzug klein einarmig","Trizeps",35,7,8,2.5,"m","0231",0],
  ["trizeps-latzug-1","Trizeps am Latzug einarmig","Trizeps",30,7,8,2.5,"m","0231",0],
  ["trizeps-latzug","Trizeps am Latzug beidhändig","Trizeps",65,null,null,5,"m","1723",0],
  ["trizeps-kopf","Trizeps über Kopf","Trizeps",75,9,10,5,"m","0194",1],
  ["dips","Dips mit Kette","Trizeps",0,10,12,2.5,"z","drv-triceps-dips",1],

  ["beinpresse","Beinpresse","Beine",160,8,9,10,"m","0740",1]
];
export const DAYS = {
  A: {name:"Brust, Bizeps, Schultern", groups:["Brust","Bizeps","Schultern"]},
  B: {name:"Rücken, Trizeps, Beine", groups:["Rücken","Trizeps","Beine"]}
};
