# Verkefni 4

Einföld síða með Kyogre TCG spili, Three.js, WebXR og MediaPipe Hand Landmarker.

## Keyra

Keyrðu `python -m http.server 8000` í möppunni og opnaðu http://localhost:8000.
Í síma þarf HTTPS (t.d. GitHub Pages). Nettenging þarf fyrir söfnin.

## Nota

- **START AR**: beindu símanum að borði/gólfi og bankaðu á hringinn. Notar AR takka og hit-test, leyfðar varaleiðir verkefnisins. Líkanið fylgir ekki spilinu.
- **Byrja / Stöðva**: stýra AnimationClip líkansins.
- **Kveikja á myndavél**: hönd vinstra megin í myndinni byrjar hreyfingu; hægra megin stöðvar hana. Miðjan gerir ekkert.
- Notar meðaltal x-hnita úlnliðs (0) og rótar löngutangar (9). Grænir punktar og lína sýna mælinguna. Mynd og punktar eru spegluð saman.
- **Slökkva á myndavél** lokar myndavélarstraumnum. Myndin er unnin í vafranum.

## Skrár

- `index.html`: síða og TCG spil, með ljósmynd úr 3D líkaninu.
- `style.css`: einfalt útlit fyrir síma.
- `main.js`: 3D líkan, hreyfing, AR, hit-test og skuggar.
- `hands.js`: myndavél og mælipunktar.

AR og raunbirtumat þurfa samhæfan síma og vafra. XREstimatedLight stýrir skuggaljósinu þegar tækið styður light-estimation; annars er lýsing föst. Handapat virkar sjálfstætt án AR. Raunverulegar handabendingar og AR þarf að prófa á tæki.

Líkön og myndir í `Models/` og `kort/` eru úr fyrri verkefnismöppunni. Réttindaupplýsingar þeirra eru varðveittar. Kyogre/Pokémon tilheyra sínum rétthöfum. Þetta er aðdáendaspil fyrir skólaverkefni.
