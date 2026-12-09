# Kubbabrjótur AR

**Sölvi Hrafn Pétursson · FORR3FV05EU · Tækniskólinn**

Kubbabrjótur er AR-leikur í tveimur borðum sem birtast á veggnum fyrir framan þig. Fyrst brýturðu kubba með bolta. Þegar síðasti kubburinn brotnar koma stallar út úr veggnum og lítil risaeðla þarf að komast upp að gullna egginu.

## Spila leikinn

[Opna Kubbabrjót á GitHub Pages](https://solvihrafn06.github.io/FORR3FV05EU/Verkefni%205/play/). Veldu **Prófa án AR** til að byrja á fyrsta borði. Með **Prófa borð 2** geturðu farið beint í risaeðluborðið í forskoðun. Í AR byrjarðu alltaf á fyrsta borði.

## Svona spilarðu

| Borð | Í síma | Á lyklaborði |
|---|---|---|
| **1. Kubbabrjótur** | Renndu fingrinum til hliðar til að færa spaðann. Bankaðu á skjáinn til að skjóta boltanum. | **← / →** eða **A / D** færa spaðann. **Bilslá** skýtur boltanum af stað. |
| **2. Risaeðlan** | Haltu inni **← / →** til að hreyfa þig og ýttu á **Hoppa** með hinum þumlinum. | Notaðu **← / →** eða **A / D** til að færa þig og **bilslá**, **↑** eða **W** til að hoppa. |

**Borð 1:** Brjóttu 20 kubba hvorum megin við vegginn. Boltinn hittir bara upplýstu kubbana. Á meðan boltinn er á ferð skiptir hann sjálfkrafa um hlið með 4,5–8 sekúndna millibili. Rétt áður birtist **Skiptir bráðum…**. Þegar önnur hliðin er tóm heldurðu áfram á þeirri sem á kubba eftir. Kubbarnir í efstu röðinni þola tvö högg og þú átt þrjú líf.

**Borð 2:** Þegar síðasti kubburinn brotnar byrjar næsta borð án þess að þú þurfir að skanna vegginn aftur. Þú getur stokkið upp í gegnum stallana og lent ofan á þeim. Ef þú dettur eftir að þú hefur náð fánanum byrjarðu aftur hjá honum. Náðu gullna egginu til að klára leikinn.

## Útlit og hreyfingar

Kubbarnir eru glansandi með ávölum brúnum og kasta mjúkum skuggum á vegginn. Boltinn skilur eftir sig ljósrák, kubbarnir splundrast þegar þeir brotna og spaðinn fjaðrar við högg. Í seinna borðinu skjótast mosavaxnir klettar út úr veggnum. Risaeðlan snýr sér, hreyfir skottið á hlaupum og fjaðrar við lendingu. Gullna eggið svífur yfir hreiðrinu efst og fáninn skiptir um lit þegar þú nærð honum. Þrívíddarmódelin eru búin til í kóðanum.

Leikurinn notar Three.js og WebXR (`hit-test` og `dom-overlay`). Á iPhone er hann opnaður í **Variant Launch**, sem er App Clip. Á Android má opna leikinn beint í Chrome ef síminn styður WebXR.

## Skrár

| Skrá | Hvað er í henni? |
|---|---|
| `index.html` | Viðmótið og hleðsla á Launch SDK. |
| `src/main.js` | Birting leiksins, AR, staðsetning á vegg, leikjalykkja og það sem birtist á skjánum. |
| `src/wall-placement.js` | Athugar hvort flöturinn sé lóðréttur, í 2–5 m fjarlægð og nægilega stöðugur. |
| `src/launch-ui.js` | Býr til QR-kóða fyrir Variant Launch. |
| `src/breakout.js` | Leikreglur og hreyfing boltans, án Three.js svo hægt sé að prófa þetta sér. |
| `src/scene.js` | Þrívíddargrafík, hreyfingar og agnir í fyrra borðinu. |
| `src/layer-timer.js` | Slembivalinn tími á milli skiptinga og viðvörun áður en boltinn skiptir um hlið. |
| `src/controls.js` | Stýringar fyrir spaðann og boltann, bæði með snertingu og lyklaborði. |
| `src/platformer.js` | Staðsetning stalla, stökk, fáninn og markmiðið. |
| `src/platform-scene.js` | Hreyfing stallanna, risaeðlan og eggið. |
| `src/platform-controls.js` | Stýringar fyrir risaeðluna með lyklaborði eða tveimur þumlum. |
| `test/` | Prófanir fyrir bæði borðin, veggskönnun og Launch-slóðir (`npm test`). |

## Prófa í tölvu án AR

Keyrðu þetta í möppunni **Verkefni 5**:

```sh
npm ci
npm run dev
```

Opnaðu [localhost:5173](http://localhost:5173) og ýttu á **Prófa án AR**. Þú getur spilað bæði borðin án myndavélar eða veggskönnunar.

## Prófa á iPhone með VS Code

1. Geymdu `VITE_LAUNCH_KEY` í `.env`. Leyfðu nákvæmlega það lén sem birtist í HTTPS-slóðinni frá VS Code á stjórnborði Variant Launch.
2. Keyrðu `npm run build` í möppunni **Verkefni 5**. Hafðu Live Server í gangi og port 5500 framsent í VS Code. Ef Live Server var ræstur úr rót geymslunnar er leikurinn á `/Verkefni%205/dist/` undir HTTPS-slóðinni. Ef hann var ræstur úr **Verkefni 5** er slóðin `/dist/`.
3. Opnaðu byggðu útgáfuna í tölvunni og skannaðu **Launch AR**-kóðann með myndavélinni á iPhone. Opnaðu Launch-kortið og ýttu á **Byrja AR**. Skanninn tekur við Variant Launch-kóða, ekki venjulegri vefslóð leiksins.
4. Ef Microsoft sýnir viðvörun fyrir Dev Tunnel skaltu ýta á **Continue**. Launch þarf líka að ná í leikinn. Ef viðvörunin eða innskráningin kemur í veg fyrir það þarftu að nota aðgengilega HTTPS-slóð sem er leyfð í Variant Launch.

Ef þú opnar leikinn á `localhost` í tölvunni segir `VITE_AR_TEST_URL` símanum hvaða HTTPS-slóð hann á að nota. Ef þú býrð til Launch-kóða á stjórnborðinu geturðu sett slóð hans í `VITE_LAUNCH_CODE_URL` í `.env` og keyrt `npm run build` aftur. Leikurinn breytir ekki aðgangsstillingum á framsenda portinu.

## Svona finnur leikurinn vegginn

Beindu myndavélinni að flötum, vel lýstum vegg í 2–5 metra fjarlægð. Þegar leikurinn finnur vegg birtist græn framvindustika. Haltu símanum kyrrum þar til stikan fyllist og borðið birtist. Ef síminn sér bæði gólf og nothæfan vegg í sömu mælingu velur leikurinn vegginn. Gólf, borðplötur, hallandi fletir og fletir utan réttrar fjarlægðar eru ekki teknir gild. Ýttu á **Færa** til að velja annan vegg án þess að byrja borðið upp á nýtt.

Leikurinn greinir ekki hvað er á myndinni. Hann athugar með WebXR hvort síminn sjái lóðréttan flöt og hvort mælingin haldist stöðug. Lokuð hurð getur því virkað eins og veggur. Ef síminn finnur ekki flötinn skaltu prófa vel lýstan vegg með einhverjum smáatriðum og hreyfa símann rólega áður en þú heldur honum kyrrum.

## Söfn og prófanir

- [Three.js](https://threejs.org/) teiknar þrívíddarumhverfið, [WebXR](https://www.w3.org/TR/webxr/) finnur flötinn og [Variant Launch](https://launch.variant3d.com/) opnar leikinn á iPhone.
- [node-qrcode](https://github.com/soldair/node-qrcode) teiknar QR-kóðann og [Vite](https://vite.dev/) sér um að keyra og byggja vefinn.
- Keyrðu `npm test` til að prófa leikreglurnar. Prófið fyrir seinna borðið fer í gegnum öll sjö stökkin og athugar að fáninn virki. Hægt er að prófa bæði borðin í tölvu, en prófa þarf veggskönnunina sérstaklega í síma.


## Myndir og myndband

![Fyrsta borð: Kubbabrjótur](media/kubbabrot.jpg)

![Annað borð: risaeðlan, klettastallarnir og gullna eggið](media/risaedla.jpg)

[Sjá stutt myndband af báðum borðum (MP4)](media/syning.mp4). Myndirnar og myndbandið eru úr vafraforskoðun án AR.

## Útkoma

Frumgerðin er orðin að stuttum leik með tveimur ólíkum borðum. Veggurinn er hluti af leiknum: boltinn fer á milli hliðanna í fyrra borðinu og stallarnir spretta út úr sama vegg í því seinna. Hægt er að spila bæði borðin í vafra án AR. Sjálfvirku prófin ná yfir boltann, skiptinguna, stökkin, fánann og reglurnar um staðsetningu á vegg. Forskoðunin var prófuð í Edge í tölvu- og símastærð; það kemur ekki í stað prófunar á iPhone.

Næst myndi ég prófa Variant Launch á iPhone frá GitHub Pages og prófa staðsetninguna á nokkrum veggjum í mismunandi birtu. Ég myndi líka fylgjast með því hvort nýir spilarar átta sig strax á hliðaskiptingunni í fyrra borðinu.

## Endurbyggja GitHub Pages útgáfuna

Keyrðu `npm run build -- --outDir play` í **Verkefni 5**. Fyrir þessa útgáfu á `VITE_AR_TEST_URL` að benda á GitHub Pages slóðina hér fyrir ofan, ekki tímabundið portforward. Ef þú notar fyrirfram búinn `VITE_LAUNCH_CODE_URL` þarf hann að opna sömu Pages slóð. Settu nýja `play/index.html` og nýju skrárnar í `play/assets/` á GitHub saman. Ekki setja `.env` eða `node_modules` í skilamöppuna.
