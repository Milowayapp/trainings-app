// Ausgangsstand vom 08.12.2026
// [key, Name, Gruppe, Gewicht, Wdh-min, Wdh-max, Schritt, Art, Video-ID, im Plan]
// Art: m = Maschine/Kabel, h = je Hantel, l = je Seite (ohne Stange), a = Unterstützung, z = Zusatzgewicht
export const SEED = [
  ["brustpresse","Brustpresse","Brust",105,10,12,5,"m","Leverage_Chest_Press",0],
  ["brust-kh","Brust Hantel","Brust",38,6,8,2,"h","Dumbbell_Bench_Press",0],
  ["obere-brust-kh","Obere Brust Hantel","Brust",26,7,8,2,"h","Incline_Dumbbell_Press",1],
  ["bankdruecken","Bankdrücken Langhantel","Brust",30,7,9,1.25,"l","Barbell_Bench_Press_-_Medium_Grip",1],
  ["butterfly","Butterfly","Brust",95,7,9,5,"m","Butterfly",1],
  ["butterfly-kh","Butterfly Hantel","Brust",14,7,8,2,"h","Dumbbell_Flyes",0],

  ["curls-kh","Bizeps Curls Hanteln","Bizeps",14,7,8,2,"h","Dumbbell_Bicep_Curl",1],
  ["curls-bank","Schrägbank Curls (Bizeps auf Bank)","Bizeps",16,6,8,2,"h","Incline_Dumbbell_Curl",1],
  ["bizeps-kraftraum","Bizeps Maschine Kraftraum","Bizeps",27.5,7,8,2.5,"m","Machine_Preacher_Curls",0],
  ["bizeps-maschine","Bizeps Maschine","Bizeps",70,7,8,5,"m","Machine_Bicep_Curl",0],
  ["bizeps-kabel","Bizeps Kabelzug klein","Bizeps",80,8,10,5,"m","Standing_Biceps_Cable_Curl",1],

  ["schulterpresse","Schulterpresse","Schultern",70,8,11,5,"m","Machine_Shoulder_Military_Press",1],
  ["schulter-kh","Schulter Hanteln","Schultern",18,8,11,2,"h","Dumbbell_Shoulder_Press",1],
  ["duale-schulterpresse","Duale Schulterpresse","Schultern",27.5,7,9,2.5,"m","Leverage_Shoulder_Press",0],
  ["schulter-lh","Schulter Langhantel","Schultern",15,8,10,1.25,"l","Standing_Military_Press",0],
  ["schulterpresse-kh","Schulterpresse Hanteln","Schultern",16,9,9,2,"h","Dumbbell_Shoulder_Press",0],
  ["seitheben-maschine","Seitheben Maschine","Schultern",45,9,10,5,"m","Side_Lateral_Raise",1],
  ["seitheben-kh","Seitheben Hantel","Schultern",10,8,8,2,"h","Side_Lateral_Raise",0],

  ["rueckenheber","Rückenheber","Rücken",20,null,null,2.5,"z","Hyperextensions_Back_Extensions",0],
  ["deadlift","Deadlift","Rücken",25,7,9,2.5,"l","Barbell_Deadlift",0],
  ["klimmzug","Klimmzug Maschine","Rücken",35,7,9,5,"a","Pullups",0],
  ["reverse-butterfly","Reverse Butterfly","Rücken",40,7,9,5,"m","Reverse_Machine_Flyes",1],
  ["latzug-maschine","Latzug Maschine","Rücken",105,10,11,5,"m","Wide-Grip_Lat_Pulldown",1],
  ["latzug-frei","Latzug frei","Rücken",100,7,9,5,"m","Close-Grip_Front_Lat_Pulldown",0],
  ["ruderzug-maschine","Ruderzug Maschine","Rücken",71,9,10,5,"m","Leverage_Iso_Row",1],
  ["ruderzug-frei","Ruderzug frei","Rücken",85,8,9,5,"m","Seated_Cable_Rows",0],
  ["rudern-power","Rudern Power Maschine","Rücken",40,11,11,5,"m","Leverage_High_Row",0],
  ["rudern-lh","Rudern Langhantel","Rücken",15,7,8,1.25,"l","Bent_Over_Barbell_Row",0],

  ["trizeps-kabel","Trizeps Kabelzug klein","Trizeps",60,10,10,5,"m","Triceps_Pushdown",1],
  ["trizeps-kabel-1","Trizeps Kabelzug klein einarmig","Trizeps",35,7,8,2.5,"m","Cable_One_Arm_Tricep_Extension",0],
  ["trizeps-latzug-1","Trizeps am Latzug einarmig","Trizeps",30,7,8,2.5,"m","Cable_One_Arm_Tricep_Extension",0],
  ["trizeps-latzug","Trizeps am Latzug beidhändig","Trizeps",65,null,null,5,"m","Triceps_Pushdown",0],
  ["trizeps-kopf","Trizeps über Kopf","Trizeps",75,9,10,5,"m","Cable_Rope_Overhead_Triceps_Extension",1],
  ["dips","Dips mit Kette","Trizeps",0,10,12,2.5,"z","Dips_-_Triceps_Version",1],

  ["beinpresse","Beinpresse","Beine",160,8,9,10,"m","Leg_Press",1]
];
export const DAYS = {
  A: {no:1, name:"Brust, Bizeps, Schultern", groups:["Brust","Bizeps","Schultern"]},
  B: {no:2, name:"Rücken, Trizeps, Beine", groups:["Rücken","Trizeps","Beine"]}
};
export const SEED_DATE = "2026-12-08";
