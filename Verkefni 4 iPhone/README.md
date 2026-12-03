# Verkefni 4 — iPhone afrit

Sjálfstætt afrit af `Verkefni 4`, með QR valkosti og Variant Launch AR tengingu. Upprunalega mappan er óbreytt.

## Núverandi tenging — 30. nóvember 2026

Tengt við `Solvi's Project` á Developer-leiðinni. Staðfest voru engin virk greidd áskrift og enginn greiðslumáti. Síðasta athugun eftir vafrapróf sýndi 5 af 3.000 mánaðarlegum flettingum.
Lénið `jnkv2md3-5500.eun1.devtunnels.ms` er heimilað og SDK lykill verkefnisins er vistaður í `launch-config.js`; lykillinn er ekki endurtekinn hér.
SDK frumstilltist á opinberu síðunni og hún bjó til raunverulegan Launch-tengil. Tengill frá SDK v1 var færður úr HTTP í HTTPS fyrir sama `launchar.app` hýsil og slóð.
Á gjaldgengum iPhone birtist **Opna með Launch AR** beint við spilið. Ekki þarf að búa til QR á símanum til að nota þann takka. Raunverulegt ARKit og myndavélarleyfi á iPhone eru enn óprófuð.

## Keyra á tölvu

Keyrðu `python -m http.server 8000` í þessari möppu og opnaðu http://localhost:8000.
Opnaðu **QR fyrir iPhone**, settu inn HTTPS slóð afritsins og veldu **Búa til QR**.
QR er búið til í vafranum með staðbundnu safni; slóðin er ekki send í QR þjónustu.

## Til að Launch AR virki á iPhone

1. Hýstu þessa möppu á HTTPS slóð með gildu, traustu vottorði. Slóðin þarf að ná í afritið og allar skrár þess; ekki upprunalegu möppuna. `localhost` á símanum vísar á símann sjálfan.
2. Í Variant Launch þarftu staðfestan **$0 Developer-aðgang**, SDK lykil og heimilað lén. Skráðu nákvæma hýsingarlénið þar. Ekki virkja greiðslur, greidda áskrift eða viðbótarnotkun. Stöðvaðu ef frítt aðgengi eða kvóti er óstaðfestur eða uppurinn.
3. SDK lykill núverandi ókeypis verkefnis er þegar stilltur í `launch-config.js`. Ef þú skiptir um verkefni skaltu fyrst staðfesta ókeypis leið og kvóta. Engin greiðsla var virkjuð.
4. Settu inn opinberu HTTPS slóðina í QR reitinn. Þú getur einnig vistað hana í `publicUrl` í sömu stillingaskrá. Endurhladdu síðunni eftir stillingarbreytingu.
5. Þegar SDK er tilbúið býr QR valkosturinn til Launch tengil með `VLaunch.getLaunchUrl`. Skannaðu með venjulegri iPhone myndavél og fylgdu Launch/Safari leiðbeiningunum. Á iPhone getur **Opna með Launch AR** líka ræst afhendinguna í appið.
6. Leyfðu myndavélaraðgang. Veldu **Opna í AR**, beindu að borði eða gólfi og bankaðu á hringinn.

**Án SDK lykils er QR aðeins síðutengill.** Hann bætir ekki WebXR við Safari og staðfestir ekki að AR virki. Að hafa App Store appið uppsett kemur ekki í stað stillinga á verkefninu.

SDK er hlaðið áður en Three.js senan er ræst og WebXR er athugað. Ef SDK hleðst ekki halda venjuleg 3D sýn og QR síðutengill áfram að vera tiltæk.
Launch skjölin telja upp `local`, hit-test, anchors og DOM overlay. Raunbirtumat er ekki staðfest fyrir Launch; þar getur lýsing verið föst. Handastjórnun helst aðskilin frá AR og slekkur á myndavélinni þegar AR byrjar.

## Skrár

- `launch-config.js`: SDK lykill og valfrjáls föst slóð.
- `launch.js`: bið eftir SDK, með hleðsluvillu og tímamörkum.
- `qr.js`: slóðareitur, staðbundinn QR kóði og Launch tengill.
- `vendor/qrcode.js`: qrcode-generator 1.4.4 eftir Kazuhiko Arase, MIT leyfi varðveitt í skránni.
- Aðrar skrár eru úr afritaða verkefninu: Three.js líkan, spil og vinstri/hægri handastjórnun.

## Heimildir og mörk prófana

- [App Store: Variant Launch AR](https://apps.apple.com/app/id6444377064)
- [SDK leiðbeiningar](https://launch.variant3d.com/docs/using-the-sdk)
- [Heimila lén](https://launch.variant3d.com/docs/authorising-domains)
- [HTTPS í þróun](https://launch.variant3d.com/docs/testing-on-launch-viewer)
- [Verð og Developer leið](https://launch.variant3d.com/)

Vafrapróf geta sannreynt QR, villur og tengingu við hermt SDK. Raunverulega afhendingu í Launch appið, ARKit, staðsetningu og myndavélarleyfi þarf að prófa á iPhone með rétt stilltu verkefni. Afritið er ekki sjálfkrafa birt á netinu.

Kyogre/Pokémon tilheyra sínum rétthöfum. Réttindaupplýsingar líkans og myndar eru varðveittar.
