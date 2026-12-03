// Eitt atriði fyrir hvert spil. Röðin hér = röð markanna (targets) í targets.mind.
//   nafn:   nafnið sem birtist yfir Pokémoninum
//   mynd:   flöt, skorin mynd af spilinu (bara spilið, ekkert borð í kring)
//   likan:  .glb líkan. Ef það vantar birtist einföld staðgengilsvera í litnum `litur`
//   hp:     líf í upphafi
//   skali:  stækkun líkansins (1 = mest 0,75 spilabreiddir á hæð og 1 spilabreidd á breidd)
//   litur:  litur staðgengilsverunnar
//   klippur (valfrjálst): nöfn hreyfiklippa í .glb skránni:
//           idle, attack (✊ Árás), ofur (✌️ Ofurárás), hit, faint.
//           Ef sleppt er leitað eftir lykilorðum (idle, physical, ranged, attack, hit, faint).
//   leikmadur: true á spilinu sem þú stýrir með höndunum. Hin spilin eru
//           andstæðingar sem tölvan stýrir; skiptu um andstæðing með því að skipta um spil.
// Ef þú breytir myndunum eða röðinni: eyddu kort/targets.mind (ef hún er til) svo mörkin verði búin til aftur.
export const KORT = [
  {
    nafn: 'Mewtwo',
    leikmadur: true,
    mynd: 'kort/mewtwo.jpg',
    likan: 'Models/mewtwo/mewtwo.glb',
    hp: 100,
    skali: 1,
    litur: 0xb48ad8,
  },
  {
    nafn: 'Lugia',
    mynd: 'kort/lugia.jpg',
    likan: 'Models/lugia-game/lugia.glb',
    hp: 100,
    skali: 1,
    litur: 0xdfe7f2,
  },
  {
    nafn: 'Primal Kyogre',
    mynd: 'kort/kyogre.jpg',
    likan: 'Models/kyogre/kyogre.glb',
    hp: 100,
    skali: 1,
    litur: 0x2f6fd6,
  },
];
