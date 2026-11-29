/* Language layer. The page is written in English; this file turns every text into Hungarian as it reaches the screen
   (and back again when the switch is used). Keys are the English texts exactly as the page writes them.
   Texts with numbers or names inside are handled by RULES. Loaded before every other script. */
(function () {
'use strict';
const HU = {
  // ---- shell
  "Study in 3D": "Tanulj 3D-ben",
  "The heart": "A szív", "Biology · ages 12 to 15": "Biológia · 12–15 éveseknek",
  "The seasons": "Az évszakok", "Geography · ages 10 to 13": "Földrajz · 10–13 éveseknek",
  "Subject": "Tantárgy", "Model controls": "A modell vezérlői", "Activity": "Tevékenység",

  // ---- heart: stage and controls
  "3D model of the human heart": "Az emberi szív 3D modellje",
  "← the owner's right": "← a test jobb oldala", "the owner's left →": "a test bal oldala →",
  "Drag to turn · scroll or pinch to zoom · click a part": "Húzd a forgatáshoz · görgess vagy csippents a nagyításhoz · kattints egy részre",
  "Oxygen in the body": "Oxigén a testben", "Heart muscle energy": "A szívizom energiája",
  "Atria": "Pitvarok", "Ventricles": "Kamrák",
  "Building the heart": "Épül a szív",
  "Shaping the four chambers": "A négy szívüreg megformálása", "Hollowing out the blood spaces": "A vér helyének kivájása",
  "Growing the muscle wall": "Az izomfal felépítése", "Filling it with blood": "Feltöltés vérrel",
  "The 3D library did not load. Check your connection and reload.": "A 3D könyvtár nem töltődött be. Ellenőrizd a kapcsolatot, és töltsd újra az oldalt.",
  "This browser could not start 3D graphics.": "Ez a böngésző nem tudta elindítani a 3D grafikát.",
  "View": "Nézet", "Whole": "Egész", "Cut open": "Felvágva", "See-through": "Átlátszó", "Cut depth": "Vágás mélysége",
  "Show": "Megjelenítés", "Names": "Nevek", "Textbook colours": "Tankönyvi színek", "Body": "Test",
  "One heartbeat": "Egy szívverés", "Heartbeat": "Szívverés", "Pause": "Szünet", "Play": "Indítás",
  "beats a minute ·": "ütés percenként ·", "resting": "nyugalom", "Slow motion": "Lassítás", "Sound": "Hang",
  "The atria squeeze and top up the ventricles.": "A pitvarok összehúzódnak, és teletöltik a kamrákat.",
  "The ventricles squeeze. Blood leaves for the lungs and the body.": "A kamrák összehúzódnak. A vér a tüdő és a test felé indul.",
  "The heart relaxes and fills up again.": "A szív elernyed, és újra megtelik.",
  "Open Heart Lab": "Nyitott Szív Labor",
  "A heart you can turn, open up and slow down. Lower secondary biology, ages 12 to 15.": "Egy szív, amelyet körbeforgathatsz, kinyithatsz és lelassíthatsz. Biológia felső tagozatosoknak, 12–15 éveseknek.",
  "Explore": "Felfedezés", "Follow the blood": "A vér útja", "Quiz": "Kvíz",
  "Real colours. Blood is never blue: oxygen-poor blood is dark red. Books use blue so you can tell the two apart.": "Valódi színek. A vér sosem kék: az oxigénszegény vér sötétvörös. A könyvek azért használnak kéket, hogy meg tudd különböztetni a kettőt.",
  "Switched to see-through so the valve shows.": "Átlátszó nézetre váltottam, hogy látszódjon a billentyű.",
  "Opened the heart so you can see the septum.": "Felvágtam a szívet, hogy lásd a szívsövényt.",
  "Head and brain": "Fej és agy", "Right arm": "Jobb kar", "Left arm": "Bal kar", "Right lung": "Jobb tüdő", "Left lung": "Bal tüdő", "Belly and legs": "Has és lábak",

  // ---- heart: explore
  "Start here": "Kezdd itt", "Pick any part of the heart": "Válaszd ki a szív bármelyik részét",
  "Click it on the model or choose a name below.": "Kattints rá a modellen, vagy válassz lent egy nevet.",
  "Cut the heart open and drag the depth slider.": "Vágd fel a szívet, és húzd a mélység csúszkáját.",
  "Push the heartbeat up to a sprint, or switch on slow motion.": "Pörgesd fel a szívverést sprintre, vagy kapcsold be a lassítást.",
  "Switch on Body to see where every vessel leads, then zoom out.": "Kapcsold be a Test nézetet, hogy lásd, hová vezet minden ér, aztán távolíts.",
  "Turn off textbook colours to see what a heart really looks like.": "Kapcsold ki a tankönyvi színeket, hogy lásd, milyen egy szív valójában.",
  "Play: Be the Heart": "Játék: Légy te a szív!",
  "Chambers": "Szívüregek", "Blood vessels": "Erek", "Valves and wall": "Billentyűk és fal",
  "Chamber": "Szívüreg", "Vein": "Véna", "Veins": "Vénák", "Artery": "Artéria", "Valve": "Billentyű", "Wall": "Fal",
  "Oxygen-rich blood": "Oxigéndús vér", "Oxygen-poor blood": "Oxigénszegény vér", "Did you know?": "Tudtad?",

  "Right atrium": "Jobb pitvar", "Collects blood coming back from the body.": "A testből visszatérő vért gyűjti össze.",
  "Blood returns here after delivering oxygen to the body. The right atrium holds it for a moment, then squeezes it down into the right ventricle.": "Ide érkezik vissza a vér, miután oxigént szállított a testnek. A jobb pitvar egy pillanatig tárolja, majd lenyomja a jobb kamrába.",
  "A tiny patch of cells in this wall is your natural pacemaker. It sends the signal that starts every heartbeat.": "Ennek a falában van egy apró sejtcsoport, a szinuszcsomó: ez a szív természetes ritmuskeltője. Innen indul a jel, amely minden szívverést elindít.",
  "Right ventricle": "Jobb kamra", "Pumps blood to the lungs.": "A tüdőbe pumpálja a vért.",
  "The right ventricle pushes oxygen-poor blood up into the pulmonary artery. The lungs are close by, so this wall can be thinner than the left one. Cut the heart open and compare them.": "A jobb kamra az oxigénszegény vért a tüdőartériába nyomja. A tüdő közel van, ezért ennek a kamrának vékonyabb a fala, mint a balnak. Vágd fel a szívet, és hasonlítsd össze őket!",
  "Both ventricles pump the same amount of blood with each beat. Only the pressure is different.": "A két kamra minden ütéssel ugyanannyi vért pumpál. Csak a nyomás különbözik.",
  "Left atrium": "Bal pitvar", "Collects fresh blood from the lungs.": "A tüdőből érkező friss vért gyűjti össze.",
  "Oxygen-rich blood arrives through the four pulmonary veins. The left atrium passes it down into the left ventricle.": "Az oxigéndús vér a négy tüdővénán át érkezik. A bal pitvar továbbadja a bal kamrának.",
  "Left and right are named from the owner's point of view. That is why the left atrium is on your right when you face the heart.": "A bal és a jobb oldalt a szív gazdája szerint nevezzük el. Ezért van a bal pitvar a te jobb kezed felől, amikor szemből nézed a szívet.",
  "Left ventricle": "Bal kamra", "Pumps blood to the whole body.": "Az egész testbe pumpálja a vért.",
  "The strongest chamber. It has to push blood all the way to your brain and your toes, so its wall is about three times thicker than the right ventricle's.": "A legerősebb szívüreg. Az agyadtól a lábujjadig mindenhová el kell juttatnia a vért, ezért a fala körülbelül háromszor vastagabb, mint a jobb kamráé.",
  "The tip of this ventricle taps against your chest. That is the beat you can feel on the left side.": "Ennek a kamrának a csúcsa nekiütődik a mellkasodnak. Ezt a dobbanást érzed a bal oldalon.",
  "Superior vena cava": "Felső üres véna", "Brings blood back from the upper body.": "A felsőtestből hozza vissza a vért.",
  "One of the two largest veins. It carries oxygen-poor blood down from your head and arms into the right atrium.": "A két legnagyobb véna egyike. Az oxigénszegény vért a fejedből és a karjaidból vezeti a jobb pitvarba.",
  "Superior simply means upper. Its partner below is the inferior, or lower, vena cava.": "Latin neve vena cava, ami üreges, üres vénát jelent. Alsó párja az alsó üres véna.",
  "Inferior vena cava": "Alsó üres véna", "Brings blood back from the lower body.": "Az alsótestből hozza vissza a vért.",
  "It carries oxygen-poor blood up from your legs and belly into the right atrium.": "Az oxigénszegény vért a lábadból és a hasadból vezeti fel a jobb pitvarba.",
  "This is the widest vein you have, about as wide as your thumb.": "Ez a legtágabb vénád: körülbelül olyan széles, mint a hüvelykujjad.",
  "Pulmonary artery": "Tüdőartéria", "Carries blood to the lungs.": "A tüdőbe viszi a vért.",
  "It leaves the right ventricle and splits in two, one branch for each lung. Arteries carry blood away from the heart, so this is an artery even though its blood is low in oxygen.": "A jobb kamrából indul, és kettéágazik: egy-egy ág megy mindkét tüdőfélbe. Az artériák a szívtől elfelé viszik a vért, ezért ez is artéria, pedig oxigénszegény vér folyik benne.",
  "Pulmonary comes from the Latin word for lung.": "Magyarul tüdőverőérnek is hívják. Az artériák régi magyar neve verőér, mert bennük lüktet a pulzus.",
  "Pulmonary veins": "Tüdővénák", "Bring fresh blood back from the lungs.": "A tüdőből hozzák vissza a friss vért.",
  "Four veins, two from each lung, carry oxygen-rich blood into the left atrium. Veins carry blood toward the heart.": "Négy véna, mindkét tüdőfélből kettő, vezeti az oxigéndús vért a bal pitvarba. A vénák a szív felé viszik a vért.",
  "These are the only veins in your body that carry oxygen-rich blood.": "A testedben csak ezekben a vénákban folyik oxigéndús vér.",
  "Aorta": "Aorta", "Carries blood out to the body.": "A testbe viszi ki a vért.",
  "The largest artery. All the blood for your body leaves through it. Three branches on top of the arch go to your head and arms, and the rest curves down behind the heart.": "A legnagyobb artéria. A tested összes vére ezen át hagyja el a szívet. Az ív tetejéről három ág indul a fejed és a karjaid felé, a többi a szív mögött lefelé kanyarodik.",
  "The aorta is about as wide as a garden hose.": "Az aorta körülbelül olyan vastag, mint egy kerti locsolócső.",
  "Tricuspid valve": "Háromhegyű billentyű", "One-way door into the right ventricle.": "Egyirányú ajtó a jobb kamrába.",
  "Three flaps between the right atrium and the right ventricle. They open to let blood down and shut when the ventricle squeezes.": "Három vitorla a jobb pitvar és a jobb kamra között. Kinyílnak, hogy leengedjék a vért, és bezárulnak, amikor a kamra összehúzódik.",
  "In a real heart, thin cords hold the flaps so they cannot flip backwards. People call them heart strings.": "Az igazi szívben vékony ínhúrok tartják a vitorlákat, hogy ne fordulhassanak ki visszafelé.",
  "Pulmonary valve": "Tüdőartéria-billentyű", "One-way door out to the lungs.": "Egyirányú ajtó a tüdő felé.",
  "Three pocket-shaped flaps at the exit of the right ventricle. They let blood out to the lungs and stop it sliding back.": "Három zseb alakú tasak a jobb kamra kijáratánál. Kiengedik a vért a tüdő felé, és nem hagyják visszacsúszni.",
  "When this valve and the aortic valve snap shut, you hear the second heart sound: dub.": "Amikor ez és az aortabillentyű becsapódik, a második szívhangot hallod.",
  "Mitral valve": "Kéthegyű billentyű", "One-way door into the left ventricle.": "Egyirányú ajtó a bal kamrába.",
  "The door between the left atrium and the left ventricle. It has two flaps, so it is also called the bicuspid valve.": "Ajtó a bal pitvar és a bal kamra között. Két vitorlája van; mitrális billentyűnek is hívják.",
  "It is named after a mitre, a bishop's hat, because of its shape.": "A mitrális név a püspöksüvegre, a mitrára utal, mert arra hasonlít az alakja.",
  "Aortic valve": "Aortabillentyű", "One-way door out to the body.": "Egyirányú ajtó a test felé.",
  "Three flaps at the exit of the left ventricle. They open when the ventricle squeezes and close to stop blood falling back from the aorta.": "Három tasak a bal kamra kijáratánál. Kinyílnak, amikor a kamra összehúzódik, és bezárulnak, hogy a vér ne folyhasson vissza az aortából.",
  "It opens and closes about 100,000 times a day.": "Naponta körülbelül 100 000-szer nyílik és záródik.",
  "Septum": "Szívsövény", "Keeps the two sides apart.": "Elválasztja a két oldalt.",
  "The muscular wall between the left and right ventricles. It stops oxygen-rich and oxygen-poor blood from mixing.": "Izmos fal a bal és a jobb kamra között. Megakadályozza, hogy az oxigéndús és az oxigénszegény vér összekeveredjen.",
  "Because of this wall, your heart works as two pumps side by side.": "E fal miatt a szíved úgy működik, mint két egymás melletti pumpa.",

  // ---- heart: tour
  "Back from the body": "Vissza a testből",
  "This drop of blood has been around the body and given away most of its oxygen. It returns through the two largest veins, one from above and one from below.": "Ez a vércsepp körbejárta a testet, és leadta az oxigénje nagy részét. A két legnagyobb vénán érkezik vissza: az egyiken felülről, a másikon alulról.",
  "Both veins empty into the right atrium. Blood gathers here while the door below is shut.": "Mindkét véna a jobb pitvarba ömlik. Itt gyűlik a vér, amíg az alatta lévő ajtó zárva van.",
  "The atrium squeezes and the tricuspid valve opens. Watch its three flaps. They only swing one way.": "A pitvar összehúzódik, és kinyílik a háromhegyű billentyű. Figyeld a három vitorláját: csak egy irányba nyílnak.",
  "Now the right ventricle squeezes. The tricuspid valve snaps shut behind the blood, so the only way out is up.": "Most a jobb kamra húzódik össze. A háromhegyű billentyű becsapódik a vér mögött, így az csak felfelé távozhat.",
  "Off to the lungs": "Irány a tüdő",
  "Out through the pulmonary valve and into the pulmonary artery, which splits toward the two lungs.": "Ki a tüdőartéria-billentyűn át a tüdőartériába, amely a két tüdőfél felé ágazik.",
  "In the lungs": "A tüdőben",
  "In the finest vessels of the lungs the blood lets go of carbon dioxide and picks up oxygen. Watch the oxygen fly in: the cell turns bright red.": "A tüdő legvékonyabb ereiben a vér leadja a szén-dioxidot, és oxigént vesz fel. Figyeld, ahogy berepül az oxigén: a vörösvértest élénkpirosra vált.",
  "Back to the heart": "Vissza a szívbe",
  "Four pulmonary veins bring the fresh blood into the left atrium.": "A négy tüdővéna a bal pitvarba vezeti a friss vért.",
  "Down through the mitral valve, the only heart valve with two flaps instead of three.": "Le a kéthegyű billentyűn át: ez az egyetlen szívbillentyű, amelynek három helyett két vitorlája van.",
  "The thick left ventricle gives the hardest squeeze of all. Compare its wall with the right ventricle's.": "A vastag falú bal kamra húzódik össze a legerősebben. Hasonlítsd össze a falát a jobb kamráéval!",
  "Out to the body": "Ki a testbe",
  "Through the aortic valve, into the aorta and off to your head, arms, belly and legs. There the blood hands over its oxygen and heads back to the right atrium. At rest the whole trip takes about a minute. Then it starts again.": "Az aortabillentyűn át az aortába, és onnan a fejedbe, a karjaidba, a hasadba és a lábaidba. Ott a vér leadja az oxigént, majd elindul vissza a jobb pitvarba. Nyugalomban az egész út körülbelül egy percig tart. Aztán kezdődik elölről.",
  "Back": "Vissza", "Next stop": "Következő állomás", "Start again": "Újra elölről",
  "Follow the glowing blood cell. Slow motion makes the valves easier to watch.": "Kövesd a világító vörösvértestet! Lassítva könnyebb megfigyelni a billentyűket.",

  // ---- heart: quiz
  "Which chamber pumps blood to the whole body?": "Melyik szívüreg pumpálja a vért az egész testbe?",
  "Which chamber receives blood coming back from the body?": "Melyik szívüregbe érkezik a testből visszatérő vér?",
  "Which chamber pumps blood to the lungs?": "Melyik szívüreg pumpálja a vért a tüdőbe?",
  "Which chamber receives oxygen-rich blood from the lungs?": "Melyik szívüregbe érkezik az oxigéndús vér a tüdőből?",
  "Click the aorta.": "Kattints az aortára!",
  "Which vessel carries oxygen-poor blood to the lungs?": "Melyik ér viszi az oxigénszegény vért a tüdőbe?",
  "Which vessels bring oxygen-rich blood back from the lungs?": "Mely erek hozzák vissza az oxigéndús vért a tüdőből?",
  "Which vein brings blood back from your head and arms?": "Melyik véna hozza vissza a vért a fejedből és a karjaidból?",
  "Which vein brings blood back from your legs?": "Melyik véna hozza vissza a vért a lábaidból?",
  "Which wall keeps oxygen-rich and oxygen-poor blood apart?": "Melyik fal választja el az oxigéndús és az oxigénszegény vért?",
  "Which valve sits between the left atrium and the left ventricle?": "Melyik billentyű van a bal pitvar és a bal kamra között?",
  "Which valve stops blood falling back from the aorta?": "Melyik billentyű akadályozza meg, hogy a vér visszafolyjon az aortából?",
  "Which valve sits between the right atrium and the right ventricle?": "Melyik billentyű van a jobb pitvar és a jobb kamra között?",
  "Which valve opens to let blood leave for the lungs?": "Melyik billentyű nyílik ki, hogy a vér a tüdő felé távozhasson?",
  "Check yourself": "Tedd próbára magad", "Can you find it on the heart?": "Megtalálod a szíven?",
  "Start the quiz": "Kvíz indítása", "Result": "Eredmény",
  "Every one first time. You know your way around a heart.": "Mindet elsőre! Remekül kiismered magad a szíven.",
  "Nearly all of them. One more round should do it.": "Majdnem mind megvolt. Még egy kör, és sikerül.",
  "A good start. Explore the parts you missed, then try again.": "Jó kezdet. Nézd meg a kihagyott részeket, aztán próbáld újra!",
  "Try again": "Újra", "Back to exploring": "Vissza a felfedezéshez",
  "Correct.": "Helyes!", "See my score": "Mutasd az eredményt", "Next question": "Következő kérdés",
  "Click the part on the model.": "Kattints a megfelelő részre a modellen!",

  // ---- heart: game
  "Game": "Játék", "Be the Heart": "Légy te a szív!",
  "Run a heart by hand. In each level you take over one of its jobs and have to keep a body supplied with oxygen.": "Működtess kézzel egy szívet! Minden szinten átveszed az egyik feladatát, és el kell látnod egy testet oxigénnel.",
  "Squeeze": "Összehúzás", "Teamwork": "Csapatmunka", "Broken valves": "Elromlott billentyűk", "Pacemaker": "Ritmuskeltő",
  "Hold to squeeze the ventricles. Let go so they can fill again.": "Tartsd lenyomva a kamrák összehúzásához. Engedd el, hogy újra megtelhessenek.",
  "Tap the atria just before each ventricle squeeze to top the ventricles up.": "Koppints a pitvarokra közvetlenül a kamrák összehúzása előtt, hogy teletöltsd a kamrákat.",
  "The heart beats by itself, but its valves are stuck. Work them by hand.": "A szív magától ver, de a billentyűi beragadtak. Működtesd őket kézzel!",
  "One tap is one heartbeat. Keep up as the body starts to move.": "Egy koppintás egy szívverés. Tartsd a lépést, amikor a test mozogni kezd.",
  "You are the ventricles, the heart's two big pumps. Squeeze to push blood out to the lungs and the body. Let go so they can fill again.": "Te vagy a két kamra, a szív két nagy pumpája. Húzd össze őket, hogy kinyomd a vért a tüdőbe és a testbe. Engedd el, hogy újra megtelhessenek.",
  "hold to squeeze the ventricles": "tartsd lenyomva a kamrák összehúzásához",
  "Watch the Ventricles gauge. Squeeze when it is full, let go when it is empty.": "Figyeld a Kamrák mérőjét! Akkor húzd össze, amikor tele van, és engedd el, amikor kiürült.",
  "A ventricle works in two strokes. Squeezing pushes blood out; relaxing lets new blood in. Squeeze again too early and there is almost nothing to push. In a real heart the squeeze lasts about a third of a second and the refill about half a second.": "A kamra két ütemben dolgozik. Az összehúzódás kinyomja a vért, az elernyedés új vért enged be. Ha túl korán húzod össze újra, szinte nincs mit kinyomnia. Az igazi szívben az összehúzódás körülbelül egyharmad másodpercig, a telődés körülbelül fél másodpercig tart.",
  "Now you also work the atria, the two small chambers on top. Tap them just before each ventricle squeeze: da-DUM.": "Most a pitvarokat is te működteted: ez a két kis üreg van felül. Közvetlenül a kamrák összehúzása előtt koppints rájuk: ta-TAM.",
  "tap to squeeze the atria": "koppints a pitvarok összehúzásához",
  "This body is walking and needs more blood. Without the top-up from the atria you will not keep up.": "Ez a test sétál, ezért több vérre van szüksége. A pitvarok rátöltése nélkül nem fogod bírni az iramot.",
  "The atria are helper pumps. Most blood drops into the ventricles by itself. The atria squeeze just before the ventricles and add the last fifth. That is why every heartbeat has two parts: atria first, ventricles a moment later.": "A pitvarok segédpumpák. A vér nagy része magától lefolyik a kamrákba. A pitvarok közvetlenül a kamrák előtt húzódnak össze, és hozzáadják az utolsó ötödöt. Ezért áll minden szívverés két részből: előbb a pitvarok, egy pillanattal később a kamrák.",
  "This heart beats by itself, in slow motion, but its valves are stuck. You have to work the doors by hand.": "Ez a szív magától ver, lassítva, de a billentyűi beragadtak. Kézzel kell működtetned az ajtókat.",
  "hold to open the inflow doors while the ventricles relax": "tartsd lenyomva a beömlő billentyűk nyitásához, amíg a kamrák elernyednek",
  "hold to open the outflow doors while they squeeze": "tartsd lenyomva a kiömlő billentyűk nyitásához, amíg a kamrák összehúzódnak",
  "Follow the moving bars: hold the key whose bar is crossing the line. Never hold both.": "Kövesd a mozgó sávokat: azt a gombot tartsd lenyomva, amelyiknek a sávja épp a vonalon halad át. Soha ne tartsd mindkettőt egyszerre!",
  "Valves are one-way doors. The inflow doors (tricuspid and mitral) must be shut while the ventricles squeeze, or blood goes back into the atria. The outflow doors (pulmonary and aortic) must be shut while the ventricles relax, or blood falls back out of the arteries. In a healthy heart nobody works the valves: the blood pushes them open, and its backwash slams them shut. Those two slams are the lub and the dub you hear. A leaking valve makes a whoosh that doctors call a murmur.": "A billentyűk egyirányú ajtók. A beömlő billentyűknek (a háromhegyűnek és a kéthegyűnek) zárva kell lenniük, amíg a kamrák összehúzódnak, különben a vér visszafolyik a pitvarokba. A kiömlő billentyűknek (a tüdőartéria- és az aortabillentyűnek) zárva kell lenniük, amíg a kamrák elernyednek, különben a vér visszaesik az artériákból. Az egészséges szívben senki sem működteti a billentyűket: a vér nyomja ki őket, és a visszaáramló vér csapja be őket. Ez a két csattanás az a két szívhang, amelyet hallasz. A szivárgó billentyű surrogó hangot ad, ezt hívják az orvosok szívzörejnek.",
  "Now you are the pacemaker. Each tap is one signal: the atria squeeze, then the ventricles, all by themselves. Match your pace to what the body is doing.": "Most te vagy a ritmuskeltő. Minden koppintás egy jel: összehúzódnak a pitvarok, aztán a kamrák, teljesen maguktól. Igazítsd a tempódat ahhoz, amit a test éppen csinál.",
  "tap once for every heartbeat": "koppints egyet minden szívveréshez",
  "Too slow and the body runs out of oxygen. Too fast and the heart muscle runs out of energy, because it only refuels between beats.": "Ha túl lassú vagy, a test kifogy az oxigénből. Ha túl gyors, a szívizom fogy ki az energiából, mert csak két ütés között tud feltöltődni.",
  "The pacemaker is a small patch of cells in the right atrium. Each signal from it makes the atria squeeze and, a moment later, the ventricles. Working muscles need more oxygen, so the pacemaker fires faster: about 70 beats a minute at rest and up to around 200 in a sprint at your age. Faster is not always better. The heart muscle gets its own blood between beats, so a racing heart at rest only wastes energy.": "A ritmuskeltő, más néven szinuszcsomó egy kis sejtcsoport a jobb pitvarban. Minden jelére összehúzódnak a pitvarok, majd egy pillanattal később a kamrák. A dolgozó izmoknak több oxigén kell, ezért a ritmuskeltő gyorsabban ad jelet: nyugalomban percenként körülbelül 70-szer, sprint közben a te korodban akár 200-szor is. A gyorsabb nem mindig jobb. A szívizom két ütés között kapja meg a saját vérét, ezért a nyugalomban kalapáló szív csak pazarolja az energiát.",
  "The body is walking. It needs more oxygen.": "A test sétál. Több oxigén kell neki.",
  "Running now. The muscles take more oxygen from every cell. Speed up.": "Most fut. Az izmok minden vörösvértestből több oxigént vesznek fel. Gyorsíts!",
  "Sprint! As fast as it will go.": "Sprint! Amilyen gyorsan csak megy!",
  "Resting again. Slow down and let the heart recover.": "Újra pihen. Lassíts, és hagyd, hogy a szív kipihenje magát.",
  "Start": "Indítás", "All levels": "Összes szint", "Stop": "Leállítás",
  "A strong, steady heart": "Erős, egyenletes szív", "The body got through it": "A test átvészelte",
  "Just enough to keep going": "Épp elég volt a folytatáshoz", "The body ran short of oxygen": "A test kifogyott az oxigénből",
  "Oxygen in the green zone": "Oxigén a zöld sávban", "Blood delivered": "Szállított vér", "Full beats": "Teli ütések",
  "Atria top-ups that got through": "Sikeres pitvari rátöltések", "Leaked backwards": "Visszaszivárgott", "Signals sent too soon": "Túl korán küldött jelek",
  "Play again": "Még egyszer", "Next level": "Következő szint", "What you just did": "Amit az előbb csináltál",
  "atria squeezed against shut doors": "a pitvarok zárt billentyűknek feszültek",
  "too soon: the muscle is still busy": "túl korai: az izom még dolgozik",
  "Inflow doors": "Beömlő", "Outflow doors": "Kiömlő", "Beat": "Ütés", "Space": "Szóköz",
  "I · inflow": "I · beömlés", "O · outflow": "O · kiömlés", "tap to start the heart": "koppints, hogy elinduljon a szív",

  // ---- seasons
  "3D model of the Earth going round the Sun": "A Nap körül keringő Föld 3D modellje",
  "Not to scale: sizes, distances and spin speed": "Nem méretarányos: a méretek, a távolságok és a forgás sebessége",
  "Drag to turn · scroll or pinch to zoom · click the Earth to move your pin": "Húzd a forgatáshoz · görgess vagy csippents a nagyításhoz · kattints a Földre a jelölő áthelyezéséhez",
  "Whole orbit": "Teljes pálya", "Close to Earth": "A Föld közelről", "Spin": "Forgás", "Date": "Dátum", "Run the year": "Év lejátszása",
  "What if the tilt changed?": "Mi lenne, ha más lenne a dőlés?", "tilt": "dőlés", "Real tilt": "Valódi dőlés",
  "Daylight at your pin through the year": "A nappal hossza a jelölődnél az év során",
  "Tilted Earth Lab": "Ferde Föld Labor",
  "Find out why we have seasons by moving the Earth yourself. Geography and science, ages 10 to 13.": "Derítsd ki, miért vannak évszakok: mozgasd te magad a Földet! Földrajz és természettudomány, 10–13 éveseknek.",
  "Why seasons?": "Miért?", "Challenges": "Feladatok",
  "Jan": "jan.", "Feb": "febr.", "Mar": "márc.", "Apr": "ápr.", "May": "máj.", "Jun": "jún.", "Jul": "júl.", "Aug": "aug.", "Sep": "szept.", "Oct": "okt.", "Nov": "nov.", "Dec": "dec.",
  "Sun": "Nap", "North Pole": "Északi-sark", "12 h": "12 óra",
  "Amsterdam": "Amszterdam", "Singapore": "Szingapúr", "Your pin": "A jelölőd",
  "spring": "tavasz", "summer": "nyár", "autumn": "ősz", "winter": "tél", "no seasons": "nincsenek évszakok",
  "none": "nincs", "24 hours": "24 óra", "below the horizon": "a horizont alatt",
  "On the model right now": "A modellen most", "Northern half": "Északi félgömb", "Southern half": "Déli félgömb",
  "Daylight at your pin": "Nappal hossza a jelölőnél", "Sun at midday there": "A Nap délben ott", "Distance to the Sun": "Távolság a Naptól", "Notice:": "Figyeld meg:",
  "Put your pin on": "Tedd a jelölőt ide",
  "Or click anywhere on the globe. The circle through your pin is the path it travels in one day: yellow in sunlight, dark blue at night.": "Vagy kattints bárhová a földgömbön. A jelölőn átmenő kör az az út, amelyet a hely egy nap alatt megtesz: napfényben sárga, éjszaka sötétkék.",
  "Things to try": "Próbáld ki",
  "Drag the date through a whole year and watch the yellow part of the circle grow and shrink.": "Húzd végig a dátumot egy teljes éven, és figyeld, ahogy a kör sárga része nő és csökken.",
  "Put the pin on Tromsø, then on Singapore, and compare the daylight curves.": "Tedd a jelölőt Tromsøre, aztán Szingapúrra, és hasonlítsd össze a nappal hosszának görbéit.",
  "Set the tilt to zero. Then set it to 45 degrees.": "Állítsd a dőlést nullára. Aztán állítsd 45 fokra.",
  "With no tilt the Sun stays above the equator. Every place gets 12 hours of daylight all year, and the seasons are gone.": "Dőlés nélkül a Nap mindig az Egyenlítő fölött áll. Mindenhol egész évben 12 órás a nappal, és nincsenek évszakok.",
  "The Earth is closest to the Sun in early January, in the middle of the northern winter. So distance cannot be what causes the seasons.": "A Föld január elején van a legközelebb a Naphoz, az északi tél közepén. Tehát nem a távolság okozza az évszakokat.",
  "Neither half leans toward the Sun right now. Day and night are almost the same length everywhere.": "Most egyik félgömb sem dől a Nap felé. A nappal és az éjszaka mindenütt majdnem egyforma hosszú.",
  "The northern half leans toward the Sun. It gets longer days and steeper sunlight, so it warms up. The southern half gets the opposite.": "Az északi félgömb a Nap felé dől. Hosszabbak a nappalai, és meredekebben éri a napfény, ezért felmelegszik. A déli félgömbön fordítva van.",
  "The southern half leans toward the Sun, so it is summer there. The northern half gets short days and low, weak sunlight.": "A déli félgömb dől a Nap felé, ezért ott nyár van. Az északi félgömbön rövidek a nappalok, és alacsonyról, gyengén süt a Nap.",
  "Days are getting longer in the north and shorter in the south.": "Északon hosszabbodnak, délen rövidülnek a nappalok.",
  "Days are getting shorter in the north and longer in the south.": "Északon rövidülnek, délen hosszabbodnak a nappalok.",
  "A leaning planet": "Egy ferde bolygó",
  "The Earth spins around its axis, an imaginary rod through the North and South Poles. That axis leans over by 23.4 degrees. Drag the model around: the lean never changes direction.": "A Föld a tengelye körül forog: ez egy képzeletbeli rúd az Északi- és a Déli-sarkon át. Ez a tengely 23,4 fokkal megdől. Forgasd körbe a modellt: a dőlés iránya sosem változik.",
  "June: the north leans in": "Június: észak a Nap felé dől",
  "In June the northern half leans toward the Sun. Look at the circle through Amsterdam: most of it is yellow, in sunlight, so the day is long. The Sun also stands high, so its light hits the ground steeply and warms it more.": "Júniusban az északi félgömb a Nap felé dől. Nézd meg az Amszterdamon átmenő kört: a nagy része sárga, vagyis napfényben van, ezért hosszú a nappal. A Nap magasan is jár, így a fénye meredeken éri a talajt, és jobban felmelegíti.",
  "December: the north leans away": "December: észak elfordul a Naptól",
  "Half a year later the Earth is on the other side of the Sun. The axis still points the same way, so now the north leans away. Amsterdam spends most of each spin in the dark. In Sydney it is summer.": "Fél évvel később a Föld a Nap túloldalán jár. A tengely ugyanarra mutat, ezért most észak dől el a Naptól. Amszterdam minden fordulat nagy részét sötétben tölti. Sydney-ben ilyenkor nyár van.",
  "March and September": "Március és szeptember",
  "Twice a year neither half leans toward the Sun. On these days, the equinoxes, day and night are about 12 hours each everywhere on Earth.": "Évente kétszer egyik félgömb sem dől a Nap felé. Ezeken a napokon, a napéjegyenlőségkor, a nappal és az éjszaka a Földön mindenütt körülbelül 12 órás.",
  "The whole year at once": "Az egész év egyben",
  "Watch the year run. All the way round the orbit the axis keeps pointing the same way. That is why each half of the Earth gets its turn to lean toward the Sun.": "Figyeld, ahogy telik az év! A tengely a pálya mentén végig ugyanarra mutat. Ezért kerül sorra mindkét félgömb, hogy a Nap felé dőljön.",
  "It is not about distance": "Nem a távolságon múlik",
  "Many people think summer comes when the Earth is closer to the Sun. Check the distance in the Explore tab: the Earth is closest in early January, in the middle of the northern winter.": "Sokan azt hiszik, akkor van nyár, amikor a Föld közelebb van a Naphoz. Nézd meg a távolságot a Felfedezés fülön: a Föld január elején van a legközelebb, az északi tél közepén.",
  "Try it: no tilt": "Próbáld ki: dőlés nélkül",
  "Slide the tilt down to zero. Day length stops changing and the seasons disappear. Then try a bigger tilt and see what happens to an Amsterdam winter.": "Húzd a dőlést nullára! A nappalok hossza többé nem változik, és eltűnnek az évszakok. Aztán próbálj ki nagyobb dőlést, és nézd meg, mi történik az amszterdami téllel.",
  "Next step": "Következő lépés",
  "Every control still works while you read. Change the date or the tilt and see for yourself.": "Olvasás közben is működik minden vezérlő. Állíts a dátumon vagy a dőlésen, és nézd meg magad!",
  "Can you make it happen?": "Meg tudod csinálni?", "Start the challenges": "Feladatok indítása",
  "Every one first time. You can explain the seasons better than most adults.": "Mindet elsőre! Jobban el tudod magyarázni az évszakokat, mint a legtöbb felnőtt.",
  "Nearly all first time. One more round should do it.": "Majdnem mind elsőre sikerült. Még egy kör, és megvan.",
  "A good start. Walk through Why seasons? again, then have another go.": "Jó kezdet. Nézd végig újra a Miért? fület, aztán próbáld meg még egyszer.",
  "That does it.": "Sikerült!", "Next challenge": "Következő feladat", "Check": "Ellenőrzés",
  // ---- states of matter
  "States of matter": "Halmazállapotok",
  "Physics · ages 10 to 14": "Fizika · 10–14 éveseknek",
  "A closed glass box of water molecules on a heater": "Vízmolekulák zárt üvegdobozban, egy főzőlapon",
  "oxygen": "oxigén",
  "hydrogen": "hidrogén",
  "bond": "kötés",
  "Drag to turn · scroll or pinch to zoom": "Húzd a forgatáshoz · görgess vagy csippents a nagyításhoz",
  "Heater": "Főzőlap",
  "Cooling or heating": "Hűtés vagy melegítés",
  "off": "kikapcsolva",
  "Off": "Ki",
  "Start again as ice": "Újra jégből",
  "Bonds": "Kötések",
  "Follow one": "Kövess egyet",
  "Heating curve: temperature and the heat put in": "Melegítési görbe: a hőmérséklet és a közölt hő",
  "States of Matter Lab": "Halmazállapot Labor",
  "Heat a box of water molecules from ice to steam and back, and see what the molecules do. Physics, ages 10 to 14.": "Melegíts fel egy doboznyi vízmolekulát jégtől gőzig, majd hűtsd vissza, és nézd meg, mit csinálnak közben a molekulák. Fizika, 10–14 éveseknek.",
  "Why?": "Miért?",
  "Ice": "Jég",
  "Ice melting": "Olvad a jég",
  "Water freezing": "Fagy a víz",
  "Water": "Víz",
  "Water boiling": "Forr a víz",
  "Steam turning to water": "A gőz vízzé alakul",
  "Steam": "Gőz",
  "The molecules hold on to their neighbours in a fixed pattern. They can only shake in place, and the warmer the ice, the harder they shake.": "A molekulák rendezett mintázatban kapaszkodnak a szomszédaikba. Csak a helyükön rezeghetnek, és minél melegebb a jég, annál erősebben rezegnek.",
  "The temperature stays at 0 °C. All the heat goes into breaking the bonds that hold the molecules in place, so the ice falls apart into water.": "A hőmérséklet 0 °C-on marad. Az összes hő arra megy el, hogy felbontsa a molekulákat a helyükön tartó kötéseket, így a jég szétesik, és vízzé válik.",
  "The temperature stays at 0 °C. The molecules slow down enough to lock into place again, and they give out heat as they do.": "A hőmérséklet 0 °C-on marad. A molekulák annyira lelassulnak, hogy újra a helyükre kapaszkodnak, és közben hőt adnak le.",
  "The molecules still cling to each other, but they slide past one another. That is why water flows and takes the shape of its container.": "A molekulák még összetapadnak, de elcsúsznak egymás mellett. Ezért folyik a víz, és ezért veszi fel az edény alakját.",
  "The temperature stays at 100 °C. The heat tears molecules away from the water completely. This takes much more energy than melting.": "A hőmérséklet 100 °C-on marad. A hő teljesen kiszakítja a molekulákat a vízből. Ehhez sokkal több energia kell, mint az olvadáshoz.",
  "The temperature stays at 100 °C. Slow steam molecules stick to the water again and give out the heat they took to escape.": "A hőmérséklet 100 °C-on marad. A lassú gőzmolekulák újra a vízhez tapadnak, és leadják azt a hőt, amely a kiszakadáshoz kellett nekik.",
  "The molecules are far apart and fly in straight lines until they hit something. A gas fills the whole box.": "A molekulák messze vannak egymástól, és egyenesen repülnek, amíg bele nem ütköznek valamibe. A gáz kitölti az egész dobozt.",
  "Ice: the heat changes its temperature.": "Jég: a hő a hőmérsékletét változtatja.",
  "Water: the heat changes its temperature.": "Víz: a hő a hőmérsékletét változtatja.",
  "Steam: the heat changes its temperature.": "Gőz: a hő a hőmérsékletét változtatja.",
  "The thermometer stays at 0 °C until all the ice has melted.": "A hőmérő 0 °C-on áll, amíg az összes jég el nem olvad.",
  "The thermometer stays at 0 °C until all the water has frozen.": "A hőmérő 0 °C-on áll, amíg az összes víz meg nem fagy.",
  "The thermometer stays at 100 °C until all the water has boiled away.": "A hőmérő 100 °C-on áll, amíg az összes víz el nem forr.",
  "The thermometer stays at 100 °C until all the steam has turned back into water.": "A hőmérő 100 °C-on áll, amíg az összes gőz vissza nem alakul vízzé.",
  "strong cooling": "erős hűtés",
  "cooling": "hűtés",
  "heating": "melegítés",
  "strong heating": "erős melegítés",
  "In the box right now": "A dobozban most",
  "Temperature": "Hőmérséklet",
  "What the molecules do:": "Mit csinálnak a molekulák:",
  "melting": "olvadás",
  "boiling": "forrás",
  "heat added": "közölt hő",
  "Turn the heater up and watch the thermometer stop at 0 °C and again at 100 °C.": "Kapcsold fel a főzőlapot, és figyeld, ahogy a hőmérő megáll 0 °C-nál, majd 100 °C-nál is.",
  "Compare the flat parts of the heating curve. Which needs more heat, melting or boiling?": "Hasonlítsd össze a melegítési görbe vízszintes szakaszait. Melyikhez kell több hő: az olvadáshoz vagy a forráshoz?",
  "Switch on Follow one and compare how far a molecule gets in ice, water and steam.": "Kapcsold be a Kövess egyet gombot, és hasonlítsd össze, milyen messzire jut egy molekula jégben, vízben és gőzben.",
  "Cool the steam right down and watch the ice crystal build itself again.": "Hűtsd le teljesen a gőzt, és nézd, ahogy a jégkristály újra felépül.",
  "Water is made of molecules": "A víz molekulákból áll",
  "Every water molecule is one oxygen atom (red) with two hydrogen atoms (white). In ice the molecules hold on to each other with weak links called hydrogen bonds, shown as thin lines, and sit in a fixed pattern.": "Minden vízmolekula egy oxigénatomból (piros) és két hidrogénatomból (fehér) áll. A jégben a molekulák gyenge kötésekkel, úgynevezett hidrogénkötésekkel kapaszkodnak egymásba (ezeket mutatják a vékony vonalak), és rendezett mintázatban ülnek.",
  "Warming the ice": "A jég melegítése",
  "The heater is on. The molecules shake in place, and the warmer the ice gets, the harder they shake. Watch the thermometer climb toward 0 °C.": "Be van kapcsolva a főzőlap. A molekulák a helyükön rezegnek, és minél melegebb a jég, annál erősebben. Figyeld, ahogy a hőmérő 0 °C felé kúszik.",
  "Melting": "Olvadás",
  "At 0 °C something new happens: the temperature stops rising. The heat now goes into breaking the bonds, and molecules break free from the edges of the ice first.": "0 °C-nál valami új történik: a hőmérséklet nem emelkedik tovább. A hő most a kötések felbontására megy el, és először a jég széleiről szabadulnak ki a molekulák.",
  "Liquid water": "Folyékony víz",
  "In water the molecules still cling to each other, but the bonds keep breaking and forming again. The molecules slide past one another, so water flows and spreads over the bottom of the box. The yellow one shows the path of a single molecule.": "A vízben a molekulák még egymásba kapaszkodnak, de a kötések folyton felbomlanak és újra létrejönnek. A molekulák elcsúsznak egymás mellett, ezért folyik a víz, és szétterül a doboz alján. A sárga egyetlen molekula útját mutatja.",
  "Boiling": "Forrás",
  "At 100 °C the thermometer stops again. Now each molecule needs enough energy to escape from the water completely. Look at the heating curve: boiling needs almost seven times as much heat as melting.": "100 °C-nál a hőmérő újra megáll. Most minden molekulának annyi energia kell, hogy teljesen kiszakadjon a vízből. Nézd meg a melegítési görbét: a forráshoz majdnem hétszer annyi hő kell, mint az olvadáshoz.",
  "In steam the molecules are far apart and fly fast in straight lines until they hit a wall or each other. A gas fills the whole box, whatever its shape.": "A gőzben a molekulák messze vannak egymástól, és gyorsan, egyenes vonalban repülnek, amíg falnak vagy egymásnak nem ütköznek. A gáz kitölti az egész dobozt, bármilyen alakú is.",
  "And back again": "És vissza",
  "Turn the heater into a cooler and everything runs backwards. The steam turns into water at 100 °C and the water freezes at 0 °C. The heat that went in now comes back out.": "Állítsd a főzőlapot hűtésre, és minden visszafelé történik. A gőz 100 °C-on vízzé alakul, a víz 0 °C-on megfagy. A hő, ami bement, most kijön.",
  "Every control still works while you read. Change the heat and see for yourself.": "Olvasás közben is minden vezérlő működik. Változtass a hőn, és nézd meg magad!",
  "Four challenges. You answer by heating or cooling the box, then press Check.": "Négy feladat. Úgy válaszolsz, hogy melegíted vagy hűtöd a dobozt, aztán megnyomod az Ellenőrzés gombot.",
  "Melt about half of the ice.": "Olvaszd meg a jég nagyjából felét!",
  "Ice and water together always sit at 0 °C. Heating only changes how much there is of each.": "A jég és a víz együtt mindig 0 °C-os. A melegítés csak azt változtatja meg, mennyi van mindkettőből.",
  "Not yet. Turn the heater on, then turn it off when about half of the ice is gone. The Ice and Water rows show how much there is of each.": "Még nem. Kapcsold be a főzőlapot, és kapcsold ki, amikor a jég nagyjából fele elfogyott. A Jég és a Víz sor mutatja, mennyi van mindkettőből.",
  "Warm the water to between 45 and 55 °C.": "Melegítsd a vizet 45 és 55 °C közé!",
  "Between melting and boiling, heat raises the temperature of the water again.": "Az olvadás és a forrás között a hő újra a víz hőmérsékletét emeli.",
  "Not yet. Watch the thermometer in the corner of the box and turn the heater off in time.": "Még nem. Figyeld a hőmérőt a doboz sarkában, és időben kapcsold ki a főzőlapot.",
  "Get water and steam into the box at the same time.": "Legyen egyszerre víz és gőz a dobozban!",
  "Water and steam together sit at 100 °C, just like ice and water sit together at 0 °C.": "A víz és a gőz együtt 100 °C-os, ahogy a jég és a víz együtt 0 °C-os.",
  "Not yet. Keep heating until the water starts to boil, then turn the heater off.": "Még nem. Melegíts, amíg a víz forrni nem kezd, aztán kapcsold ki a főzőlapot.",
  "Turn all the steam back into ice.": "Változtasd vissza az összes gőzt jéggé!",
  "Cooling takes heat out of the box. The steam turns to water at 100 °C, and the water freezes at 0 °C.": "A hűtés hőt von el a dobozból. A gőz 100 °C-on vízzé alakul, a víz 0 °C-on megfagy.",
  "Not yet. Move the heat slider to the left to cool the box, and wait until no water is left.": "Még nem. Húzd balra a főzőlap csúszkáját, hogy hűtsd a dobozt, és várj, amíg nem marad víz.",
  "Every one first time. You know how heat changes ice, water and steam.": "Mind elsőre sikerült. Tudod, hogyan változtatja meg a hő a jeget, a vizet és a gőzt.",
  "A good start. Walk through Why? again, then have another go.": "Jó kezdés. Nézd végig újra a Miért? részt, aztán próbáld újra.",
  // ---- seasons game
  "Warmth": "Hőtérkép",
  "Warmth there (model)": "Hőmérséklet ott (modell)",
  "cold": "hideg",
  "hot": "forró",
  "Tilt the Earth": "Dönts a Földön!",
  "The colours on the globe show how warm each part of the Earth is. The year runs by itself. Your only control is the tilt: change it and watch the warmth move around the Earth.": "A földgömb színei megmutatják, mennyire meleg van a Föld egyes részein. Az év magától telik. Csak a dőlést irányítod: változtasd meg, és figyeld, hogyan vándorol a meleg a Földön.",
  "Make the seasons disappear.": "Tüntesd el az évszakokat!",
  "Summer and winter in Budapest should be the same temperature.": "Budapesten a nyár és a tél legyen ugyanolyan meleg.",
  "With no tilt the Sun stands over the equator all year. Neither half of the Earth ever leans toward it, so every day is as warm as any other.": "Dőlés nélkül a Nap egész évben az Egyenlítő fölött áll. A Föld egyik fele sem hajlik felé soha, ezért minden nap ugyanolyan meleg, mint a többi.",
  "Make the North Pole hotter than the equator.": "Legyen az Északi-sark forróbb, mint az Egyenlítő!",
  "Look at the warmest day of the year at each place.": "Mindkét helyen az év legmelegebb napját figyeld.",
  "With a big tilt the pole faces the Sun all day in summer, and the Sun does not set for months. All that sunshine heats it up even more than the equator.": "Nagy dőlésnél nyáron a sark egész nap a Nap felé fordul, és a Nap hónapokig nem nyugszik le. Ez a rengeteg napfény még az Egyenlítőnél is jobban felmelegíti.",
  "Give Budapest a winter without frost.": "Legyen Budapesten fagymentes a tél!",
  "Its coldest day should stay above 0 °C, but it should still have seasons.": "A leghidegebb napon is maradjon 0 °C fölött, de azért legyenek évszakok.",
  "With less tilt the winter half turns away from the Sun less: shorter nights and a higher Sun, so the winter is milder. The summer gets cooler too.": "Kisebb dőlésnél a téli félteke kevésbé fordul el a Naptól: rövidebbek az éjszakák, magasabban jár a Nap, így enyhébb a tél. A nyár viszont hűvösebb lesz.",
  "Make summer in Tromsø hotter than in Budapest.": "Legyen Tromsøban forróbb a nyár, mint Budapesten!",
  "Tromsø is far up in the north, inside the Arctic Circle.": "Tromsø messze északon, a sarkkörön túl van.",
  "The bigger the tilt, the further summer sunshine reaches toward the poles. In the far north the Sun then shines day and night, so it can get warmer than further south.": "Minél nagyobb a dőlés, annál messzebbre ér el a nyári napfény a sarkok felé. A messzi északon ilyenkor éjjel-nappal süt a Nap, ezért melegebb lehet, mint délebbre.",
  "Find the real Earth again.": "Találd meg újra a valódi Földet!",
  "Budapest: about −4 °C on its coldest days and about 20 °C on its warmest.": "Budapest: a leghidegebb napokon kb. −4 °C, a legmelegebbeken kb. 20 °C.",
  "You found the real tilt of the Earth, about 23.4 degrees. That lean gives Budapest its cold winters and warm summers.": "Megtaláltad a Föld valódi dőlését: kb. 23,4 fok. Ettől a dőléstől hideg a tél és meleg a nyár Budapesten.",
  "Next goal": "Következő cél",
  "See the end": "A végére",
  "Move the tilt slider under the Earth. The places are marked on the globe.": "Mozgasd a Föld alatti dőléscsúszkát. A helyek meg vannak jelölve a földgömbön.",
  "coldest": "leghidegebb",
  "warmest": "legmelegebb",
  "now": "most",
  "The tilt decides how strong the seasons are. No tilt, no seasons. A small tilt gives mild winters and cool summers. A big tilt gives hot summers even at the poles and harsh winters everywhere else.": "A dőlés dönti el, mennyire erősek az évszakok. Dőlés nélkül nincsenek évszakok. Kis dőlésnél enyhe a tél és hűvös a nyár. Nagy dőlésnél még a sarkokon is forró a nyár, máshol pedig kemény a tél.",
  "Set the date to Amsterdam's longest day of the year.": "Állítsd a dátumot Amszterdam leghosszabb nappalára!",
  "Around 21 June the north leans furthest toward the Sun, so Amsterdam gets its longest day.": "Június 21. körül dől észak a legjobban a Nap felé, ezért ekkor a leghosszabb a nappal Amszterdamban.",
  "Make it summer in Sydney.": "Legyen nyár Sydney-ben!",
  "From December to February the south leans toward the Sun. Sydney has summer while Amsterdam has winter.": "Decembertől februárig a déli félgömb dől a Nap felé. Sydney-ben nyár van, miközben Amszterdamban tél.",
  "Not yet. It is summer when your half of the Earth leans toward the Sun. Sydney is in the southern half.": "Még nem. Ott van nyár, ahol a félgömb a Nap felé dől. Sydney a déli félgömbön van.",
  "Find a date when day and night are the same length everywhere on Earth.": "Keress olyan dátumot, amikor a nappal és az éjszaka a Földön mindenütt egyforma hosszú!",
  "Clever. With almost no tilt, every day of the year is like that.": "Ügyes! Szinte dőlés nélkül az év minden napja ilyen.",
  "This is an equinox. It happens twice a year, around 20 March and 22 September.": "Ez a napéjegyenlőség. Évente kétszer fordul elő, március 20. és szeptember 22. körül.",
  "Not yet. Look for a date when neither half leans toward the Sun. The daylight curve crosses the 12-hour line there.": "Még nem. Olyan dátumot keress, amikor egyik félgömb sem dől a Nap felé. A nappal hosszának görbéje ott metszi a 12 órás vonalat.",
  "It is 21 June. Move your pin to a place where the Sun does not set today.": "Június 21. van. Tedd a jelölőt olyan helyre, ahol ma nem nyugszik le a Nap!",
  "Inside the Arctic Circle the whole daily circle stays in sunlight in June. People call it the midnight sun.": "Az északi sarkkörön belül júniusban az egész napi kör napfényben marad. Ezt hívják éjféli napnak.",
  "Not yet. Find a place whose whole circle stays on the sunlit side as the Earth spins. Click the globe to move your pin.": "Még nem. Olyan helyet keress, amelynek az egész köre a napos oldalon marad, miközben a Föld forog. Kattints a földgömbre a jelölő áthelyezéséhez.",
  "It is 21 December. Move your pin to a place where it is summer.": "December 21. van. Tedd a jelölőt olyan helyre, ahol most nyár van!",
  "In December the southern half leans toward the Sun, so places south of the equator have summer.": "Decemberben a déli félgömb dől a Nap felé, ezért az Egyenlítőtől délre nyár van.",
  "Not yet. Which half of the Earth leans toward the Sun in December? Click the globe to move your pin there.": "Még nem. Melyik félgömb dől a Nap felé decemberben? Kattints a földgömbre, és tedd oda a jelölőt.",
  "Make the seasons disappear.": "Tüntesd el az évszakokat!",
  "With no tilt, neither half ever leans toward the Sun. Every place would get 12 hours of light every day of the year.": "Dőlés nélkül egyik félgömb sem dől soha a Nap felé. Mindenhol, az év minden napján 12 óra világos lenne.",
  "Not yet. Changing the date will not do it. What is the one thing that causes the seasons?": "Még nem. A dátum átállítása nem segít. Mi az az egyetlen dolog, ami az évszakokat okozza?"
};
// the same English word means two things in two places
const CONTEXT = { tabPlay: { Play: "Játék" } };

const norm = s => s.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
const D = new Map(), DL = new Map();
for (const k in HU) { D.set(norm(k), HU[k]); DL.set(norm(k).toLowerCase(), HU[k]); }
const MONTHS = { January: 'január', February: 'február', March: 'március', April: 'április', May: 'május', June: 'június', July: 'július', August: 'augusztus', September: 'szeptember', October: 'október', November: 'november', December: 'december' };
const MON = Object.keys(MONTHS).join('|');
const PACE = { asleep: 'alvás', resting: 'nyugalom', walking: 'séta', cycling: 'kerékpározás', running: 'futás', sprinting: 'sprint' };
const BODY = { resting: 'pihen', walking: 'sétál', running: 'fut', sprinting: 'sprintel', 'resting again': 'újra pihen' };
const n = s => s.replace('.', ',');                                   // decimal comma
const az = w => (/^[aáeéiíoóöőuúüű]/i.test(w) ? 'az' : 'a');          // Hungarian article before a word
const t = s => { const v = tr(s); return v == null ? s : v; };
const hm = s => (s === 'no daylight' ? 'nulla' : s === '24 hours' ? '24 óra' : s.replace(/^(\d+) h (\d+) min$/, '$1 óra $2 perc'));
const part = s => { const v = DL.get(s.toLowerCase()); return v ? v.toLowerCase() : s; };

const RULES = [
  [/^(asleep|resting|walking|cycling|running|sprinting), about ([\d.]+) litres a minute$/, m => PACE[m[1]] + ', kb. ' + n(m[2]) + ' liter percenként'],
  [/^Stop (\d+) of (\d+)$/, m => 'Állomás: ' + m[1] + ' / ' + m[2]],
  [/^Question (\d+) of (\d+)$/, m => 'Kérdés: ' + m[1] + ' / ' + m[2]],
  [/^Step (\d+) of (\d+)$/, m => 'Lépés: ' + m[1] + ' / ' + m[2]],
  [/^Challenge (\d+) of (\d+)$/, m => 'Feladat: ' + m[1] + ' / ' + m[2]],
  [/^Level (\d+) of (\d+)$/, m => 'Szint: ' + m[1] + ' / ' + m[2]],
  [/^Level (\d+) · playing$/, m => m[1] + '. szint · játék'],
  [/^Level (\d+) · result$/, m => m[1] + '. szint · eredmény'],
  [/^All (\d+) goals done$/, m => 'Mind a ' + m[1] + ' cél kész'],
  [/^(\d+) goals\. Each one can be reached with the tilt slider alone\.$/, m => m[1] + ' cél. Mindegyik elérhető pusztán a dőléscsúszkával.'],
  [/^(\d+) questions\. Answer by clicking the right part on the model\. The names are hidden, but you can still turn the heart and change the view\.$/, m => m[1] + ' kérdés. A modell megfelelő részére kattintva válaszolj. A nevek el vannak rejtve, de a szívet forgathatod, és nézetet is válthatsz.'],
  [/^It is the (.+), now glowing on the model\.$/, m => { const p = part(m[1]); return 'Ez ' + az(p) + ' ' + p + ': most világít a modellen.'; }],
  [/^That is the (.+)\. Try again\.$/, m => { const p = part(m[1]); return 'Ez ' + az(p) + ' ' + p + '. Próbáld újra!'; }],
  [/^Stars so far: (\d+) of (\d+)$/, m => 'Eddigi csillagok: ' + m[1] + ' / ' + m[2]],
  [/^Earn a star in level (\d+) to open this one\.$/, m => 'Szerezz csillagot ' + (m[1] === '1' ? 'az' : 'a') + ' ' + m[1] + '. szinten, hogy ez megnyíljon.'],
  [/^(.+) On a touch screen, use the buttons under the heart\.$/, m => t(m[1]) + ' Érintőképernyőn használd a szív alatti gombokat.'],
  [/^You need oxygen in the green zone\. (\d+) seconds\.$/, m => 'Az oxigénszintet a zöld sávban kell tartanod. ' + m[1] + ' másodperc.'],
  [/^(\d+)% of the time$/, m => 'az idő ' + m[1] + '%-ában'],
  [/^([\d.]+) litres a minute$/, m => n(m[1]) + ' liter percenként'],
  [/^([\d.]+) litres$/, m => n(m[1]) + ' liter'],
  [/^(\d+) of (\d+)$/, m => m[1] + ' / ' + m[2]],
  [/^(\d) of 3 stars$/, m => m[1] + ' csillag a 3-ból'],
  [/^(\d+) mL · full beat$/, m => m[1] + ' ml · teli ütés'],
  [/^(\d+) mL · half empty, let it fill$/, m => m[1] + ' ml · félig üres, hagyd megtelni'],
  [/^(\d+) mL · half empty$/, m => m[1] + ' ml · félig üres'],
  [/^(\d+) mL$/, m => m[1] + ' ml'],
  [/^top-up \+(\d+) mL$/, m => 'rátöltés: +' + m[1] + ' ml'],
  [/^leak: (\d+) mL back through the (inflow|outflow) doors$/, m => 'szivárgás: ' + m[1] + ' ml folyt vissza a ' + (m[2] === 'inflow' ? 'beömlő' : 'kiömlő') + ' billentyűkön'],
  [/^needs ([\d.]+) · gets ([\d.]+) litres a minute$/, m => 'kell: ' + n(m[1]) + ' · kap: ' + n(m[2]) + ' liter/perc'],
  [/^body is (.+)$/, m => 'a test ' + (BODY[m[1]] || m[1])],
  [/^(\d+) full beats in a row$/, m => m[1] + ' teli ütés egymás után'],
  [/^your pace: (\d+) a minute$/, m => 'a tempód: ' + m[1] + '/perc'],
  [new RegExp('^(\\d{1,2}) (' + MON + ')$'), m => MONTHS[m[2]] + ' ' + m[1] + '.'],
  [/^([\d.]+)°$/, m => n(m[1]) + '°'],
  [/^Daylight at (.+)$/, m => 'Nappal hossza: ' + t(m[1])],
  [/^about (\d+) h (\d+) min$/, m => 'kb. ' + m[1] + ' óra ' + m[2] + ' perc'],
  [/^(\d+)° high$/, m => m[1] + '° magasan'],
  [/^([\d.]+) million km$/, m => n(m[1]) + ' millió km'],
  [new RegExp('^(.+?)(?: \\((\\d+)°([NS]), (\\d+)°([EW])\\))? on (\\d{1,2}) (' + MON + '): (about (\\d+) h (\\d+) min of daylight\\.|the Sun does not rise\\.|the Sun does not set\\.)$'), m => {
    const where = m[2] ? ' (' + m[2] + '°' + (m[3] === 'N' ? 'É' : 'D') + ', ' + m[4] + '°' + (m[5] === 'E' ? 'K' : 'Ny') + ')' : '';
    const what = m[9] ? 'kb. ' + m[9] + ' óra ' + m[10] + ' perc a nappal hossza.' : /rise/.test(m[8]) ? 'a Nap nem kel fel.' : 'a Nap nem nyugszik le.';
    return t(m[1]) + where + ', ' + MONTHS[m[7]] + ' ' + m[6] + '.: ' + what;
  }],
  [/^(.+) · (\d\d:\d\d) · (day|night)$/, m => t(m[1]) + ' · ' + m[2] + ' · ' + (m[3] === 'day' ? 'nappal' : 'éjszaka')],
  [/^(\d+) challenges\. You answer by changing the model: move the date, the tilt or your pin, then press Check\.$/, m => m[1] + ' feladat. Úgy válaszolsz, hogy megváltoztatod a modellt: állíts a dátumon, a dőlésen vagy a jelölőn, aztán nyomd meg az Ellenőrzés gombot.'],
  [/^Not yet\. Amsterdam now gets (.+) of daylight\. Move the date and watch the yellow part of its circle grow\.$/, m => 'Még nem. Amszterdamban most ' + hm(m[1]) + ' a nappal hossza. Állíts a dátumon, és figyeld, ahogy a kör sárga része nő.'],
  [/^(.+?): (.+)$/, m => (D.has(m[1]) && D.has(m[2]) ? D.get(m[1]) + ': ' + D.get(m[2]) : null)]
];
function tr(s) {
  const k = norm(s);
  if (!k) return null;
  const v = D.get(k);
  if (v !== undefined) return v;
  for (const [re, fn] of RULES) { const m = k.match(re); if (m) { const r = fn(m); if (r != null) return r; } }
  return null;
}

// ------------------------------------------------------------------ applying it to the page
let lang = 'hu';
try { const s = localStorage.getItem('lab.lang'); if (s === 'en' || s === 'hu') lang = s; } catch (e) {}
const orig = new WeakMap(), origAttr = new WeakMap(), mine = new WeakMap(), missing = new Set();
const skip = el => !el || el.nodeName === 'SCRIPT' || el.nodeName === 'STYLE' || (el.closest && el.closest('[data-noi18n]'));
function show(node) {
  const raw = orig.get(node);
  if (lang !== 'hu') { if (node.nodeValue !== raw) node.nodeValue = raw; return; }
  const ctx = node.parentElement && CONTEXT[node.parentElement.id], key = norm(raw);
  const v = ctx && ctx[key] !== undefined ? ctx[key] : tr(raw);
  if (v == null) { if (/[A-Za-z]{3}/.test(key)) missing.add(key); return; }
  const out = raw.match(/^\s*/)[0] + v + raw.match(/\s*$/)[0];
  if (node.nodeValue !== out) node.nodeValue = out;
  mine.set(node, out);
}
function seeText(node) {                                        // the page just wrote this text
  if (skip(node.parentElement)) return;
  if (orig.has(node) && mine.get(node) === node.nodeValue) return;   // this is our own translation coming round again, not a new text
  orig.set(node, node.nodeValue); show(node);
}
function seeAttr(el) {
  if (!el.hasAttribute || !el.hasAttribute('aria-label') || skip(el)) return;
  if (!origAttr.has(el)) origAttr.set(el, el.getAttribute('aria-label'));
  const raw = origAttr.get(el), v = lang === 'hu' ? tr(raw) : null;
  el.setAttribute('aria-label', v == null ? raw : v);
}
function walk(root, fresh) {
  if (root.nodeType === 3) { if (fresh || !orig.has(root)) seeText(root); else show(root); return; }
  if (root.nodeType !== 1 || skip(root)) return;
  seeAttr(root);
  for (const el of root.querySelectorAll('[aria-label]')) seeAttr(el);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let x = w.nextNode(); x; x = w.nextNode()) { if (fresh || !orig.has(x)) seeText(x); else show(x); }
}
const obs = new MutationObserver(list => {
  for (const m of list) {
    if (m.type === 'characterData') seeText(m.target);
    else for (const nd of m.addedNodes) walk(nd, true);
  }
  obs.takeRecords();                                             // drop the changes this function made itself
});
function setLang(l) {
  lang = l === 'en' ? 'en' : 'hu';
  try { localStorage.setItem('lab.lang', lang); } catch (e) {}
  document.documentElement.lang = lang;
  walk(document.body, false);
  obs.takeRecords();
  for (const b of document.querySelectorAll('#lang button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  // things measured or drawn from text have to catch up
  if (window.heartLab && window.heartLab.relabel) window.heartLab.relabel();
  if (window.earthLab && window.earthLab.redraw) window.earthLab.redraw();
}
window.LANG = { get lang() { return lang; }, t: s => (lang === 'hu' ? t(s) : s), set: setLang, missing };
for (const b of document.querySelectorAll('#lang button')) b.addEventListener('click', () => setLang(b.dataset.lang));
obs.observe(document.body, { childList: true, subtree: true, characterData: true });
setLang(lang);
})();
