# Cine Content Migration Tracker (`cine/[slug]`)

> **Workstream Separation**: This ledger tracks **content migration** for all `cine/[slug]` articles from WordPress (`elian.neftis.tv`) to Strapi v5. It is maintained strictly independently from the engineering [Development Board](./development-board.md).
>
> **Source of Truth**: [`cms/data/cine-inventory.json`](../cms/data/cine-inventory.json) (snapshot generated `2026-12-16T19:20:28.000Z`). Re-render deterministically after updating the inventory with `node cms/scripts/render-cine-tracker.js`.

---

## Overview & Progress Summary

| Metric | Value | Notes |
| :--- | :--- | :--- |
| **Total `cine/[slug]` Articles** | **335** | Out of 564 total published WP posts (0 nested `/cine/*/*` URLs) |
| **Migrated (`DONE`)** | **335** (100.0%) | Batch 0 (Initial), Batch 1, Batch 2, Batch 3, Batch 4, Batch 5, Batch 6, Batch 7, Batch 8, Batch 9, Batch 10, Batch 11, Batch 12, Batch 13, Batch 14, Batch 15, Batch 16, Batch 17, Batch 18, Batch 19, Batch 20, Batch 21, Batch 22, Batch 23, Batch 24, Batch 25, Batch 26, Batch 27, Batch 28, Batch 29, Batch 30, Batch 31, Batch 32, Batch 33 (33 verified, 1 pending build check) |
| **Unmigrated (`TODO`)** | **0** (0.0%) | All batches migrated (0 remaining) |
| **Total Planned Batches** | **33** (0 remaining) | `Batch 1` – `Batch 33` (plus `Batch 0 (Initial)`) |
| **Unique WP Tags** | **0** unmigrated / **2,059** total | Distinct WordPress tags referenced across unmigrated / all `cine/[slug]` articles |
| **Missing Featured Media** | **0** | Every unmigrated `cine/[slug]` article has a WordPress featured image |
| **Out-of-Scope `Cine`-Tagged Posts** | **47** | Posts with WP category `Cine` under non-`/cine/` URLs (e.g. `/cultura-pop/`); excluded from this ledger |

### Year Breakdown

| Year | Total | Migrated (`DONE`) | Unmigrated (`TODO`) | Progress |
| :--- | ---: | ---: | ---: | ---: |
| 2026 | 49 | 49 | 0 | 100.0% |
| 2025 | 58 | 58 | 0 | 100.0% |
| 2024 | 60 | 60 | 0 | 100.0% |
| 2023 | 43 | 43 | 0 | 100.0% |
| 2022 | 18 | 18 | 0 | 100.0% |
| 2021 | 35 | 35 | 0 | 100.0% |
| 2020 | 38 | 38 | 0 | 100.0% |
| 2019 | 31 | 31 | 0 | 100.0% |
| 2018 | 3 | 3 | 0 | 100.0% |
| **Total** | **335** | **335** | **0** | **100.0%** |

### Category Breakdown

> Note: Articles may belong to multiple WordPress categories (every article in this ledger has `Cine`, and most also have `Reseñas`, `Análisis`, `Entrevistas`, or `Animación`).

| WP Category | WP ID | Slug | Total Articles | Migrated (`DONE`) | Unmigrated (`TODO`) |
| :--- | ---: | :--- | ---: | ---: | ---: |
| Cine | 48 | `cine` | 335 | 335 | 0 |
| Reseñas | 50 | `resenas` | 326 | 326 | 0 |
| Análisis | 51 | `analisis` | 39 | 39 | 0 |
| Entrevistas | 325 | `entrevistas` | 9 | 9 | 0 |
| Animación | 52 | `animacion` | 4 | 4 | 0 |

---

## Batch Summary

| Batch | Articles | Date Range (Oldest → Newest) | Status | Review / Build Verification |
| :--- | ---: | :--- | :--- | :--- |
| [Batch 0 (Initial)](#batch-0-initial) | 10 | 2026-08-14 → 2026-10-07 | `DONE` | `VERIFIED` |
| [Batch 1](#batch-1) | 10 | 2026-05-30 → 2026-08-08 | `DONE` | `VERIFIED` |
| [Batch 2](#batch-2) | 10 | 2026-04-16 → 2026-05-29 | `DONE` | `VERIFIED` |
| [Batch 3](#batch-3) | 10 | 2026-02-05 → 2026-04-10 | `DONE` | `VERIFIED` |
| [Batch 4](#batch-4) | 10 | 2025-10-13 → 2026-01-23 | `DONE` | `VERIFIED` |
| [Batch 5](#batch-5) | 10 | 2025-09-12 → 2025-10-09 | `DONE` | `VERIFIED` |
| [Batch 6](#batch-6) | 10 | 2025-07-04 → 2025-09-05 | `DONE` | `VERIFIED` |
| [Batch 7](#batch-7) | 10 | 2025-05-02 → 2025-06-20 | `DONE` | `VERIFIED` |
| [Batch 8](#batch-8) | 10 | 2025-02-27 → 2025-04-28 | `DONE` | `VERIFIED` |
| [Batch 9](#batch-9) | 10 | 2025-01-10 → 2025-02-13 | `DONE` | `VERIFIED` |
| [Batch 10](#batch-10) | 10 | 2024-11-01 → 2025-01-09 | `DONE` | `VERIFIED` |
| [Batch 11](#batch-11) | 10 | 2024-08-23 → 2024-10-31 | `DONE` | `VERIFIED` |
| [Batch 12](#batch-12) | 10 | 2024-06-14 → 2024-08-17 | `DONE` | `VERIFIED` |
| [Batch 13](#batch-13) | 10 | 2024-04-06 → 2024-06-06 | `DONE` | `VERIFIED` |
| [Batch 14](#batch-14) | 10 | 2024-02-01 → 2024-03-29 | `DONE` | `VERIFIED` |
| [Batch 15](#batch-15) | 10 | 2024-01-05 → 2024-01-27 | `DONE` | `VERIFIED` |
| [Batch 16](#batch-16) | 10 | 2023-12-07 → 2024-01-04 | `DONE` | `VERIFIED` |
| [Batch 17](#batch-17) | 10 | 2023-11-02 → 2023-12-07 | `DONE` | `VERIFIED` |
| [Batch 18](#batch-18) | 10 | 2023-09-07 → 2023-10-26 | `DONE` | `VERIFIED` |
| [Batch 19](#batch-19) | 10 | 2023-03-23 → 2023-08-31 | `DONE` | `VERIFIED` |
| [Batch 20](#batch-20) | 10 | 2022-07-28 → 2023-03-23 | `DONE` | `VERIFIED` |
| [Batch 21](#batch-21) | 10 | 2022-02-10 → 2022-07-07 | `DONE` | `VERIFIED` |
| [Batch 22](#batch-22) | 10 | 2021-10-28 → 2022-02-03 | `DONE` | `VERIFIED` |
| [Batch 23](#batch-23) | 10 | 2021-08-05 → 2021-10-21 | `DONE` | `VERIFIED` |
| [Batch 24](#batch-24) | 10 | 2021-03-25 → 2021-08-05 | `DONE` | `VERIFIED` |
| [Batch 25](#batch-25) | 10 | 2020-11-27 → 2021-03-18 | `DONE` | `VERIFIED` |
| [Batch 26](#batch-26) | 10 | 2020-06-28 → 2020-11-26 | `DONE` | `VERIFIED` |
| [Batch 27](#batch-27) | 10 | 2020-03-07 → 2020-05-06 | `DONE` | `VERIFIED` |
| [Batch 28](#batch-28) | 10 | 2020-01-24 → 2020-03-04 | `DONE` | `VERIFIED` |
| [Batch 29](#batch-29) | 10 | 2019-11-07 → 2020-01-20 | `DONE` | `VERIFIED` |
| [Batch 30](#batch-30) | 10 | 2019-08-23 → 2019-11-07 | `DONE` | `VERIFIED` |
| [Batch 31](#batch-31) | 10 | 2019-03-04 → 2019-08-01 | `DONE` | `VERIFIED` |
| [Batch 32](#batch-32) | 9 | 2018-03-01 → 2019-02-21 | `DONE` | `VERIFIED` |
| [Batch 33](#batch-33) | 6 | 2026-10-16 → 2026-11-23 | `DONE` | `PENDING_BUILD_CHECK` |

---

## Complete Article Ledger (Grouped by Batch)

All **335** `cine/[slug]` articles ordered chronologically from newest to oldest within each batch.

### Batch 0 (Initial)

- **Articles**: 10 | **Date Range**: 2026-08-14 → 2026-10-07 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | 15465 | 2026-10-07 | Verity: la sombra de un engaño – Mentira la verdad | `verity-la-sombra-de-un-engano-hathaway` | Cine, Reseñas | Anne Hathaway, Dakota Johnson, Josh Hartnett, Michael Showalter, Verity, Verity: la sombra de un engaño | `DONE` |
| 2 | 15463 | 2026-10-05 | Vértigo 2: Punto Muerto – Shots de adrenalina | `vertigo-2-punto-muerto-fall-2-spierig-bros` | Cine, Reseñas | Arsema Thomas, Fall 2, Harriet Slater, Michael Spierig, Peter Spierig, Spierig brothers, Tom Brittney, Vértigo 2, Vértigo 2: Punto Muerto | `DONE` |
| 3 | 15461 | 2026-10-02 | Relajadas y muy peligrosas: día de Spa | `relajadas-y-muy-peligrosas-fisher-faris-mann` | Cine, Reseñas | Anna Faris, Isla Fisher, Leslie Mann, Michelle Buteau, Relajadas y muy peligrosas, Spa Weekend | `DONE` |
| 4 | 15458 | 2026-09-25 | El Corazón de la Bestia: un perro para vivir | `el-corazon-de-la-bestia-brad-pitt-david-ayer` | Cine, Reseñas | brad pitt, David Ayer, El Corazón de la Bestia, Heart of the beast, Perros | `DONE` |
| 5 | 15456 | 2026-09-18 | Resident Evil: Noche Cero – Aire fresco zombie | `resident-evil-noche-cero-cregger-zombies` | Cine, Reseñas | cine de terror, Resident Evil, Resident Evil: Noche Cero, videojuegos, Zach Cregger, zombies | `DONE` |
| 6 | 15452 | 2026-09-11 | Código: Venganza – Statham, ahora en un barco | `codigo-venganza-statham-ahora-en-un-barco` | Cine, Reseñas | cine de acción, Código: Venganza, Jason Statham, Jean-François Richet, Mutiny | `DONE` |
| 7 | 15427 | 2026-09-05 | Zona Cero: un desgaste natural | `zona-cero-yeon-sang-ho-gunche-zombies-corea` | Cine, Reseñas | cine coreano, cine de terror, cine de terror coreano, Colony, Gunche, Yeon Sang-ho, zombies, Zona Cero | `DONE` |
| 8 | 15409 | 2026-09-04 | La guerra de los últimos: El fin está cerca | `la-guerra-de-los-ultimos-the-dog-stars-elordi` | Cine, Reseñas | ciencia ficción, Guy Pearce, Jacob Elordi, Josh Brolin, La guerra de los últimos, Margaret Qualley, Ridley Scott, sci fi, sci-fi, The Dog Stars | `DONE` |
| 9 | 15366 | 2026-08-28 | Coyote vs. Acme: correr por tus sueños | `coyote-vs-acme-animacion-dave-green` | Cine, Reseñas | animación, Coyote, Coyote vs. Acme, Dave Green, james gunn, john cena, Lana Condor, looney tunes, Will Forte | `DONE` |
| 10 | 15352 | 2026-08-14 | El final de la calle Oak: lo primero es la familia | `el-final-de-la-calle-oak-hathaway-mcgregor` | Cine, Reseñas | Anne Hathaway, David Robert Mitchell, dinosaurios, El final de la calle Oak, Ewan McGregor, J.J. Abrams, The End of Oak Street | `DONE` |

### Batch 1

- **Articles**: 10 | **Date Range**: 2026-05-30 → 2026-08-08 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 11 | 15343 | 2026-08-08 | Engendro: el oficio de ser mamá | `engendro-nightborn-terror-sobrenatural-grint` | Cine, Reseñas | Engendro, Hanna Bergholm, Nightborn, Rupert Grint, Seidi Haarla, terror, terror sobrenatural, Yon Lapsi | `DONE` |
| 12 | 15340 | 2026-08-07 | La Invitación: amor en tiempos de desconexión | `la-invitacion-invite-wilde-cruz-rogen-norton` | Cine, Reseñas | Edward Norton, Invite, La invitación, Olivia Wilde, Penélope Cruz, Seth Rogen, The Invite | `DONE` |
| 13 | 15327 | 2026-07-31 | Spider-Man: Un nuevo día – Urbanidad superheroíca | `spider-man-un-nuevo-dia-holland-punisher` | Cine, Reseñas | marvel, Marvel Cinematic Universe, MCU, spider-man, spider-man brand new day, Spider-Man: Un nuevo día, spiderman, spiderman no way home, Tom Holland, Zendaya | `DONE` |
| 14 | 15309 | 2026-07-17 | La Odisea: viejos / nuevos mitos | `la-odisea-christopher-nolan-imax-mitologia` | Cine, Reseñas | Anne Hathaway, Christopher Nolan, La Odisea, Matt Damon, robert pattinson, The Odyssey, Tom Holland | `DONE` |
| 15 | 15307 | 2026-07-03 | Minions & Monstruos: amor al cine total | `minions-monstruos-amor-al-cine-pierre-coffin` | Cine, Reseñas | animación, Mi Villano Favorito, Minions, Minions & Monsters, Minions & Monstruos, Pierre Coffin | `DONE` |
| 16 | 15286 | 2026-06-26 | Supergirl: la prima punk | `supergirl-milly-alcock-dc-comics` | Cine, Reseñas | dc comics, jason momoa, Milly Alcock, supergirl, superheroes | `DONE` |
| 17 | 15275 | 2026-06-19 | Toy Story 5: sigo siendo tu amigo fiel | `toy-story-5-disney-pixar-animacion` | Cine, Reseñas | disney, pixar, toy story, Toy Story 5 | `DONE` |
| 18 | 15267 | 2026-06-12 | El día de la revelación: Elvis está vivo | `el-dia-de-la-revelacion-aliens-spielberg` | Cine, Reseñas | aliens, Colin Firth, Colman Domingo, David Koepp, Disclosure Day, El día de la revelación, Emily Blunt, Josh O'Connor, sci-fi, steven spielberg | `DONE` |
| 19 | 15257 | 2026-06-05 | Scary Movie 6: un viaje al pasado | `scary-movie-6-faris-wayans-parodia-comedia` | Cine, Reseñas | Anna Faris, comedia, Marlon Wayans, Parodia, Regina Hall, Scary Movie, Scary Movie 6, Shawn Wayans, terror | `DONE` |
| 20 | 15249 | 2026-05-30 | Dolly – Juega contigo: viaje en el tiempo | `dolly-juega-contigo-pelicula-terror-slasher` | Cine, Reseñas | Dolly, Dolly - Juega Conmigo, Seann William Scott, terror | `DONE` |

### Batch 2

- **Articles**: 10 | **Date Range**: 2026-04-16 → 2026-05-29 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 21 | 15238 | 2026-05-29 | Backrooms – Sin Salida: Espacios liminales | `backrooms-sin-salida-espacios-liminales-cine` | Cine, Reseñas | Backrooms, Backrooms - Sin Salida, Chiwetel Ejiofor, Kane Parsons, Renate Reinsve | `DONE` |
| 22 | 15235 | 2026-05-28 | Amarga Navidad: volviendo como parodia | `amarga-navidad-almodovar-sbaraglia-pelicula` | Cine, Reseñas | Almodóvar, Amarga Navidad, Leonardo Sbaraglia, Pedro Almodóvar | `DONE` |
| 23 | 15214 | 2026-05-23 | El Pasajero del Diablo: demonios del camino | `el-pasajero-del-diablo-demonios-del-camino` | Cine, Reseñas | André Øvredal, El Pasajero del Diablo, Passenger, terror, terror religioso | `DONE` |
| 24 | 15208 | 2026-05-22 | The Mandalorian & Grogu: abstinencia de Star Wars | `the-mandalorian-grogu-pelicula-star-wars` | Cine, Reseñas | Dave Filoni, Grogu, Jon Favreau, pedro pascal, star wars, The Mandalorian, The mandalorian & Grogu | `DONE` |
| 25 | 15200 | 2026-05-21 | El Partido: el arte como vehículo histórico | `el-partido-pelicula-mundial-maradona-malvinas` | Cine, Reseñas | argentina, documental, El partido, futbol, maradona | `DONE` |
| 26 | 15180 | 2026-05-15 | Estelares, nuestros días en mi memoria: la música como salvación | `estelares-nuestros-dias-en-mi-memoria-musica` | Cine, Reseñas | documental, estelares, Estelares nuestros días en mi memoria, Música, Nuestros días en mi memoria | `DONE` |
| 27 | 15160 | 2026-05-08 | Mortal Kombat 2: Regreso a la fuente | `mortal-kombat-2-pelicula-karl-urban-gaming` | Cine, Reseñas | Karl Urban, Mortal Kombat, Mortal Kombat 2, Simon McQuoid | `DONE` |
| 28 | 15149 | 2026-05-01 | La Frecuencia Kirlian: el poder de las historias | `la-frecuencia-kirlian-pelicula-cristian-ponce` | Cine, Reseñas | cristian jesus ponce, cristian ponce, kirlian, kirlian frequence, la frecuencia kirlian | `DONE` |
| 29 | 15141 | 2026-05-01 | El diablo viste a la moda 2: Evolución | `el-diablo-viste-a-la-moda-2-pelicula-cine` | Cine, Reseñas | Anne Hathaway, Devil wears Prada 2, el diablo viste a la moda, El diablo viste a la moda 2, Emily Blunt, meryl streep, Stanley Tucci | `DONE` |
| 30 | 15127 | 2026-04-16 | La Posesión De La Momia: terror cómo antes | `la-posesion-de-la-momia-terror-blum-wan` | Cine, Reseñas | james wan, Jason Blum, La momia, La posesión de la Momia, Lee Cronin, terror, The Mummy | `DONE` |

### Batch 3

- **Articles**: 10 | **Date Range**: 2026-02-05 → 2026-04-10 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 31 | 15119 | 2026-04-10 | Torrente Presidente: El documental | `torrente-presidente-santiago-segura-espana` | Cine, Reseñas | comedia, Santiago Segura, Torrente, Torrente Presidente | `DONE` |
| 32 | 15114 | 2026-04-09 | Beezel: La devoradora de almas – Nadie se salva | `beezel-la-devoradora-de-almas-terror-brujas` | Cine, Reseñas | Beezel, Beezel: La devoradora de almas, terror | `DONE` |
| 33 | 15109 | 2026-04-03 | Jugada Maestra: asesinar parece fácil | `jugada-maestra-glen-powell-margaret-qualley` | Cine, Reseñas | Glen Powell, How to make a killing, Jugada Maestra, Margaret Qualley | `DONE` |
| 34 | 15082 | 2026-03-26 | Te van a matar: los Salieris de Quentin | `te-van-a-matar-cine-accion-andy-muschietti` | Cine, Reseñas | Andy Muschietti, Barbara Muschietti, Heather Graham, Kirill Sokolov, Myha’La, Paterson Joseph, Patricia Arquette, Te van a matar, Tom Felton, Zazie Beetz | `DONE` |
| 35 | 15072 | 2026-03-21 | Boda Sangrienta 2: Adorando a Belcebú | `boda-sangrienta-2-cine-sangre-demonios` | Cine, Reseñas | Boda Sangrienta 2, comedia, Elijah Wood, gore, Kathryn Newton, Matt Bettinelli-Olpin, Ready or not, Ready or not here I come, Samara Weaving, terror, Tyler Gillett | `DONE` |
| 36 | 15069 | 2026-03-20 | Proyecto Fin del Mundo: Buscando un símbolo de paz | `proyecto-fin-del-mundo-cine-ryan-gosgling` | Cine, Reseñas | Andy Weir, Christopher Miller, ciencia ficción, Drew Goddard, Phil Lord, Project Hail Mary, Proyecto Fin del Mundo, Ryan Gosling | `DONE` |
| 37 | 15062 | 2026-03-13 | El testimonio de Ann Lee: bailar, siempre bailar | `el-testimonio-de-ann-lee-amanda-seyfried` | Cine, Reseñas | Amanda Seyfried, El testimonio de Ann Lee, Mona Fastvold, The Testament of Ann Lee | `DONE` |
| 38 | 15058 | 2026-03-09 | Operación Sombra: espionaje made in Oriente | `operacion-sombra-espionaje-made-in-china` | Cine, Reseñas | Jackie Chan, operación sombra, The Shadow’s Edge | `DONE` |
| 39 | 15036 | 2026-03-06 | Hoppers: Operación Castor – El fin de la inocencia | `hoppers-operacion-castor-pixar-animacion` | Cine, Reseñas | animación, Hoppers, Hoppers: Operación Castor, pixar | `DONE` |
| 40 | 15008 | 2026-02-05 | El día del fin del mundo: Migración – Rito de pasaje | `el-dia-del-fin-del-mundo-migracion-pelicula` | Cine, Reseñas | El día del fin del mundo, El día del fin del mundo: Migración, Gerard Butler, Morena Baccarin, Ric Roman Waugh | `DONE` |

### Batch 4

- **Articles**: 10 | **Date Range**: 2025-10-13 → 2026-01-23 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 41 | 14992 | 2026-01-23 | Sin Piedad: Justicia digital en formato beta | `sin-piedad-mercy-ia-chris-pratt-ferguson` | Cine, Reseñas | Chris Pratt, Mercy, Rebecca Ferguson, Sin piedad, Timur Bekmambetov | `DONE` |
| 42 | 14983 | 2026-01-15 | Exterminio: El templo de huesos – El diablo está en los detalles | `exterminio-el-templo-de-huesos-cine-zombies` | Cine, Reseñas | 28 years later, Alex Garland, Alfie Williams, danny boyle, Exterminio, Exterminio: El templo de huesos, Jack O’Connell, Nia DaCosta, Ralph Fiennes, zombies | `DONE` |
| 43 | 14976 | 2026-01-15 | Marty Supremo: el sufrimiento de los malos | `marty-supremo-sufrimiento-de-los-malos-cine` | Cine, Reseñas | Fran Drescher, Gwyneth Paltrow, Josh Safdie, Marty Supreme, Marty Supremo, Odessa A’zion, Timothée Chalamet | `DONE` |
| 44 | 14963 | 2025-12-18 | Avatar: Fuego y Cenizas – Montaña Rusa 3D | `avatar-fuego-y-cenizas-james-cameron-cine` | Cine, Reseñas | Avatar, Avatar 3, Avatar Fuego y Cenizas, James Cameron | `DONE` |
| 45 | 14924 | 2025-11-15 | Dos Monjas: Exorcismos Prohibidos – It´s a Man´s World | `dos-monjas-exorcismos-prohibidos-dark-nuns` | Cine, Reseñas | corea, Dark Nuns, Dos Monjas, Exorcismos Prohibidos, horror, Jeon Yeo-been, Kwon Hyeok-jae, reseña, Song Hye-kyo, terror, terror religioso | `DONE` |
| 46 | 14920 | 2025-11-13 | Nada es lo que parece 3: es exactamente lo que parece | `nada-es-lo-que-parece-3-resena-pelicula` | Cine, Reseñas | Ariana Greenblatt, Dave Franco, Dominic Sessa, Isla Fisher, Jesse Eisenberg, Justice Smith, Lizzy Caplan, Mark Ruffalo, Morgan Freeman, Nada es lo que parece 3, Now you see me, Now you see me now you dont, reseña, Rosamund Pike, woody harrelson | `DONE` |
| 47 | 14905 | 2025-11-07 | Depredador: Tierras Salvajes – Plegaria para un niño dormido | `depredador-tierras-salvajes-ciencia-ficcion` | Cine, Reseñas | Dan Trachtenberg, Depredador, Depredador: Tierras Salvajes, Dimitrius Schuster-Koloamatangi, Elle Fanning, Predator, Predator: Badlands, reseña | `DONE` |
| 48 | 14897 | 2025-10-23 | Good Boy: Yo soy tu amigo fiel | `good-boy-yo-soy-tu-amigo-fiel-sobrenatural` | Cine, Reseñas | Ben Leonberg, Good Boy, Indy, Perros, reseña, terror, terror sobrenatural | `DONE` |
| 49 | 14886 | 2025-10-16 | Masacre en el delta: machete en las islas | `masacre-en-el-delta-machete-en-islas-terror` | Cine, Reseñas | Ariel Gangemi, cine de terror argentino, Facundo Nuble, Jimena Grandinetti, Juan Ignacio Pagliere, Lara Crespo, Masacre en el delta, reseña, terror, terror argentino, Walas Cidade | `DONE` |
| 50 | 14877 | 2025-10-13 | La hermanastra fea: fábula sobre la hegemonía | `la-hermanastra-fea-fabula-sobre-la-hegemonia` | Cine, Reseñas | Ane Dahl Torp, Body Horror, Emilie Blichfeldt, Flo Fagerli, horror, La hermanastra fea, Lea Myren, terror, The ugly stepsister, Thea Sofie Loch Naess | `DONE` |

### Batch 5

- **Articles**: 10 | **Date Range**: 2025-09-12 → 2025-10-09 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 51 | 14866 | 2025-10-09 | Tron: Ares – La virtualidad ya no es lo que era | `tron-ares-la-virtualidad-ciencia-ficcion` | Cine, Reseñas | ciencia ficcion, Evan Peters, Gillian Anderson, Greta Lee, jared leto, Jeff Bridges, Nine Inch Nails, reseña, Tron, Tron: Ares | `DONE` |
| 52 | 14858 | 2025-10-06 | Animales peligrosos: el peor, es bípedo | `animales-peligrosos-tiburones-asesinos` | Cine, Reseñas | Animales peligrosos, Hassie Harrison, Jai Courtney, Josh Heuston, reseña, Sean Byrne​ | `DONE` |
| 53 | 14855 | 2025-10-04 | Dibujos imaginarios: el arte como sanación | `dibujos-imaginarios-el-arte-sanacion-sketch` | Cine, Reseñas | Bianca Belle, Dibujos imaginarios, D’Arcy Carden, monstruos, reseña, Seth Worley, Sketch, Tony Hale | `DONE` |
| 54 | 14849 | 2025-10-03 | Los Extraños: Capítulo 2 – El sufrimiento eterno | `los-extranos-capitulo-2-renny-harlin-terror` | Cine, Reseñas | horror, Los Extraños, Los Extraños: Capítulo 2, Madelaine Petsch, Renny Harlin, reseña, terror, The Strangers | `DONE` |
| 55 | 14844 | 2025-10-02 | Ne Zha 2: El renacer del alma – Elegía a un mundo perdido | `ne-zha-2-el-renacer-del-alma-animacion-china` | Cine, Reseñas | animación, Jiaozi, Ne Zha, Ne Zha 2, Ne Zha 2: El renacer del alma, Nezha: Mo tong nao hai, reseña, Yu Yang | `DONE` |
| 56 | 14840 | 2025-10-02 | Nadie va a escuchar tu grito: Slasher Argento | `nadie-va-a-escuchar-tu-grito-slasher-argento` | Cine, Reseñas | Byron Barbieri, Germán Baudino, Mariano Cattaneo, Nadie va a escuchar tu grito, reseña, slasher, Sol Wainer, terror, terror argentino, terror nacional | `DONE` |
| 57 | 14835 | 2025-09-27 | Una batalla tras otra: Breve repaso por la historia actual | `una-batalla-tras-otra-paul-thomas-anderson` | Cine, Reseñas | Benicio Del Toro, Chase Infiniti, leonardo dicaprio, One Battle After Another, Paul Thomas Anderson, Regina Hall, reseña, Sean Penn, Teyana Taylor, Una batalla tras otra | `DONE` |
| 58 | 14801 | 2025-09-25 | Camina o Muere: El largo recorrido a la nada | `camina-o-muere-stephen-king` | Cine, Reseñas | Ben Wang, Camina o Muere, Charlie Plummer, Cooper Hoffman, Francis Lawrence, Judy Greer, La larga marcha, Mark Hamill, Roman Griffin Davis, Stephen King, The Long Walk | `DONE` |
| 59 | 14787 | 2025-09-18 | Noise: Sonidos del más allá – el terror vecinal | `noise-sonidos-del-mas-alla-el-terror-vecinal` | Cine, Reseñas | corea, Jeon Ik-ryeong, Kim Soo-jin, Lee Sun-bin, noise, noise - sonidos del más allá, Ryu Kyung-Soo, terror | `DONE` |
| 60 | 14776 | 2025-09-12 | Together: Juntos hasta la muerte – Al principio, fueron dos | `together-juntos-hasta-la-muerte-alison-brie` | Cine, Reseñas | Alison Brie, Body Horror, Dave Franco, Michael Shanks, Together, Together: Juntos hasta la muerte | `DONE` |

### Batch 6

- **Articles**: 10 | **Date Range**: 2025-07-04 → 2025-09-05 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 61 | 14765 | 2025-09-05 | El Conjuro 4: Últimos Ritos – El triángulo de fé | `el-conjuro-4-ultimos-ritos-el-triangulo-de-fe` | Cine, Reseñas | El Conjuro, El Conjuro 4, El Conjuro 4: Últimos Ritos, james wan, Michael Chaves, Patrick Wilson, Peter Safran, The Conjuring, Vera Farmiga | `DONE` |
| 62 | 14757 | 2025-08-29 | Atrapado Robando: el pasado que regresa | `atrapado-robando-darren-aronofsky` | Cine, Reseñas | Atrapado Robando, Austin Butler, Benito A Martínez Ocasio, Carol Kane, Caught Stealing, Darren Aronofsky, Griffin Dunne, Liev Schreiber, Matt Smith, Regina King, Vincent D'Onofrio, Zoë Kravitz | `DONE` |
| 63 | 14746 | 2025-08-24 | Haz que regrese: Horror ancestral | `haz-que-regrese-horror-ancestral-philippou` | Cine, Reseñas | Billy Barratt, bring her back, Danny Philippou, Haz que regrese, Jonah Wren Phillips, Michael Philippou, Mischa Heywood, Sally Hawkins, Sally-Anne Upton, Sora Wong, Stephen Phillips, terror | `DONE` |
| 64 | 14740 | 2025-08-22 | La vida de Chuck: Sólo se trata de vivir | `la-vida-de-chuck-stephen-king-mike-flanagan` | Cine, Reseñas | Chiwetel Ejiofor, Karen Gillan, La vida de Chuck, Life of Chuck, Mark Hamill, mike flanagan, Stephen King, Tom Hiddleston | `DONE` |
| 65 | 14712 | 2025-08-14 | Drácula: una historia de amor | `dracula-una-historia-de-amor-luc-besson` | Cine, Reseñas | Caleb Landry Jones, Christoph Waltz, Drácula, dracula, Luc Besson, Zoë Bleu | `DONE` |
| 66 | 14724 | 2025-08-08 | La hora de la desaparición: solo los chicos, solo los chicos | `la-hora-de-la-desaparicion-zach-cregger` | Cine, Reseñas | Alden Ehrenreich, Amy Madigan, Austin Abrams, Benedict Wong, Cary Christopher, Josh Brolin, Julia Garner, La hora de la desaparición, Weapons, Zach Cregger | `DONE` |
| 67 | 14716 | 2025-08-07 | Otro Viernes de Locos: nuevas lecciones | `otro-viernes-de-locos-nuevas-lecciones` | Cine, Reseñas | Freakier Friday, Freaky Friday, Jamie Lee Curtis, Lindsay Lohan, Otro viernes de locos, Viernes de locos | `DONE` |
| 68 | 14671 | 2025-07-24 | Los 4 Fantásticos: Primeros Pasos – Tabula Rasa | `los-4-fantasticos-primeros-pasos-kirby-pascal` | Cine, Reseñas | comics, Ebon Moss-Bachrach, Joseph Quinn, Julia Garner, Los 4 Fantásticos, Los 4 Fantásticos: Primeros Pasos, marvel, Matt Shakman, pedro pascal, Ralph Ineson, Vanessa Kirby | `DONE` |
| 69 | 14624 | 2025-07-11 | Superman: Krypto, la película | `superman-krypto-la-pelicula-james-gunn` | Cine, Reseñas | David Corenswet, dc comics, james gunn, Krypto, Nicholas Hoult, Rachel Brosnahan, superheroes, superman | `DONE` |
| 70 | 14616 | 2025-07-04 | Jurassic World: Renace – Los dinosaurios van a desaparecer | `jurassic-world-renace-dinosaurios-regresan` | Cine, Reseñas | Audrina Miranda, Bechir Sylvain, David Iacono, David Koepp, Ed Skrein, Gareth Edwards, Jonathan Bailey, jurassic park, Jurassic World, Jurassic World: Renace, Luna Blaise, Mahershala Ali, Manuel García-Rulfo, Philippine Velge, Rupert Friend, Scarlett Johansson | `DONE` |

### Batch 7

- **Articles**: 10 | **Date Range**: 2025-05-02 → 2025-06-20 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 71 | 14604 | 2025-06-20 | Exterminio: La evolución – Podridos e inmortales | `exterminio-la-evolucion-podridos-e-inmortales` | Cine, Reseñas | 28 days later, 28 weeks later, 28 years later, Aaron Taylor-Johnson, Alex Garland, Alfie Williams, Cillian Murphy, danny boyle, Exterminio, Exterminio: La evolución, Jack O’Connell, Jodie Comer, Ralph Fiennes | `DONE` |
| 72 | 14593 | 2025-06-13 | Cómo entrenar a tu dragón: el regreso alado | `como-entrenar-a-tu-dragon-el-regreso-alado` | Cine, Reseñas | Chimuelo, Cómo entrenar a tu dragón, Cressida Cowell, Dean Deblois, Estoico, Gerard Butler, Hiccup, Hipo, live action, Marc Platt, Mason Thames, Nick Frost, Nico Parker, Toothless | `DONE` |
| 73 | 14547 | 2025-06-05 | Bailarina: Ella (no) baila sola | `bailarina-ella-no-baila-sola-ana-de-armas` | Cine, Reseñas | Ana de Armas, Anjelica Huston, Bailarina, cine de acción, gabriel byrne, Ian McShane, John Wick, Keanu Reeves, Lance Reddick, Len Wiseman, Norman Reedus | `DONE` |
| 74 | 14536 | 2025-05-30 | Cuando el demonio llama: ni Lali atendió | `cuando-el-demonio-llama-ni-lali-atendio` | Cine, Reseñas | Carmelo Chimera, Cuando el demonio llama, exorcismo, found footage, Name the Demon, Nicholas Chimera, terror, terror sobrenatural | `DONE` |
| 75 | 14524 | 2025-05-23 | Lilo y Stitch: Lo viejo funciona | `lilo-y-stitch-lo-viejo-funciona` | Cine, Reseñas | disney, Lilo & Stich, Lilo y Stich | `DONE` |
| 76 | 14519 | 2025-05-22 | Misión Imposible: La sentencia final – El héroe definitivo, el colectivo | `mision-imposible-la-sentencia-final-el-heroe` | Cine, Reseñas | Angela Bassett, Charles Parnell, Christopher McQuarrie, cine de accion, cine de acción, Esai Morales, Ethan Hunt, Greg Tarzan Davis, Hannah Waddingham, Hayley Atwell, Henry Czerny, Holt McCallany, Janet McTeer, Lucy Tulugarjuk, Mariela Garriga, Mark Gatiss, Misión Imposible: La sentencia final, Nick Offerman, Pom Klementieff, Rolf Saxon, Shea Whigham, Simon Pegg, Tom Cruise, Tramell Tillman, Ving Rhames | `DONE` |
| 77 | 14500 | 2025-05-16 | Destino Final: Lazos de Sangre – El final es en donde partí | `destino-final-lazos-de-sangre-el-final` | Cine, Reseñas | Adam Stein, Anna Lore, Brec Bassinger, cine de terror, Destino Final, Destino Final Lazos de Sangre, Final Destination, Final Destination Bloodlines, Kaitlyn Santa Juana, Owen Patrick Joyner, Richard Harmon, Teo Briones, terror, Tony Todd, Zach Lipovsky | `DONE` |
| 78 | 14488 | 2025-05-09 | Encerrado: hay que salir del agujero interior | `encerrado-hay-que-salir-del-agujer-interior` | Cine, Reseñas | 4x4, Anthony Hopkins, Bill Skarsgård, David Yarovesky, Encerrado, Locked | `DONE` |
| 79 | 14484 | 2025-05-05 | Infierno en el pantano: Pánico y locura selvática | `infierno-en-el-pantano-panico-y-locura-selva` | Cine, Reseñas | Cocodrilos, Cocodrilos asesinos, Infierno en el pantano, The Bayou | `DONE` |
| 80 | 14470 | 2025-05-02 | Thunderbolts*: …y el viento los amontona. | `thunderbolts-y-el-viento-los-amontona` | Cine, Reseñas | avengers, Chris Bauer, David Harbour, Florence Pugh, Geraldine Viswanathan, Hannah John-Kamen, Julia Louis-Dreyfus, Lewis Pullman, marvel, MCU, Olga Kurylenko, Sebastian Stan, Thunderbolts, Wendell Pierce, Wyatt Russell | `DONE` |

### Batch 8

- **Articles**: 10 | **Date Range**: 2025-02-27 → 2025-04-28 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 81 | 14462 | 2025-04-28 | El Contador 2: lo primero es la familia | `el-contador-2-lo-primero-es-la-familia` | Cine, Reseñas | accion, ben affleck, cine de accion, Cynthia Addai-Robinson, El Contador 2, Gavin O´Connor, Jon Bernthal, The accountant, The accountant 2 | `DONE` |
| 82 | 14446 | 2025-04-25 | Until Dawn – Noche de terror: el morbo del espectáculo de la muerte | `until-dawn-noche-de-terror-el-morbo-muerte` | Cine, Reseñas | Belmont Cameli, David F. Sandberg, Ella Rubin, Ji-young Yoo, Maia Mitchell, Michael Cimino, Odessa A’zion, Peter Stormare, playstation, terror, Until Dawn, Until Dawn - Noche de terror, videojuegos | `DONE` |
| 83 | 14437 | 2025-04-22 | Pecadores: canción para mi muerte | `pecadores-cancion-para-mi-muerte` | Cine, Reseñas | Delroy Lindo, Hailee Steinfeld, Jack O’Connell, Jayme Lawson, Michael B Jordan, Miles Caton, Omar Miller, Pecadores, Ryan Coogler, Sinners, Wunmi Mosaku | `DONE` |
| 84 | 14430 | 2025-04-18 | El día que la tierra explotó. Una película de Looney Tunes: Neo-clásicos | `el-dia-que-la-tierra-exploto-una-pelicula` | Cine, Reseñas | animacion, ciencia ficción, El día que la tierra explotó, looney tunes, Lucas, Porky, Una película de Looney Tunes | `DONE` |
| 85 | 14414 | 2025-03-28 | Las vidas de Sing Sing: segundo aire | `las-vidas-de-sing-sing-segundo-aire` | Cine, Reseñas | Colman Domingo, Divine G, Greg Kwedar, John Divine G Whitfield, Las vidas de Sing Sing, Sing Sing | `DONE` |
| 86 | 14406 | 2025-03-14 | Presencia: todas las hojas son del viento | `presencia-todas-las-hojas-son-del-viento` | Cine, Reseñas | David Koepp, Lucy Liu, Presencia, Steven Soderbergh | `DONE` |
| 87 | 14388 | 2025-03-07 | Mickey 17: el futuro es el otro | `mickey-17-el-futuro-es-el-otro` | Cine, Reseñas | bong joon ho, Mark Ruffalo, Mickey 17, Naomi Ackie, robert pattinson, Steven Yeun, Toni Collette | `DONE` |
| 88 | 14381 | 2025-03-03 | Better Man: No quiero rock, DJ | `better-man-no-quiero-rock-dj` | Cine, Reseñas | Better Man, Michael Gracey, musical, musicales, Robbie Williams, the greatest showman | `DONE` |
| 89 | 14373 | 2025-03-01 | Septiembre 5: la urgencia de la necesidad | `septiembre-5-la-urgencia-de-la-necesidad` | Cine, Reseñas | Ben Chaplin, Benjamin Walker, Corey Johnson, Daniel Adeosun, Ferdinand Dörfler, Georgina Rich, John Magaro, Leonie Benesch, Marcus Rutherford, Peter Sarsgaard, Sean Penn, September 5, Septiembre 5, Tim Fehlbaum, Zinedine Soualem | `DONE` |
| 90 | 14354 | 2025-02-27 | Flow: la unión de las (nuevas) especies | `flow-la-union-de-las-nuevas-especies` | Cine, Reseñas | animacion, Flow, Gints Zilbalodis | `DONE` |

### Batch 9

- **Articles**: 10 | **Date Range**: 2025-01-10 → 2025-02-13 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 91 | 14346 | 2025-02-13 | Capitán América: Un nuevo mundo – ¿Llega tarde? | `capitan-america-un-nuevo-mundo-llega-tarde` | Cine, Reseñas | Anthony Mackie, Danny Ramirez, Giancarlo Esposito, harrison ford, Liv Tyler, marvel, MCU, Tim Blake Nelson | `DONE` |
| 92 | 14339 | 2025-02-03 | Un completo desconocido: el acorde eterno | `un-completo-desconocido-el-acorde-eterno` | Cine, Reseñas | Bob Dylan, Edward Norton, Elle Fanning, James Mangold, Monica Barbaro, Timothée Chalamet, Un completo desconocido | `DONE` |
| 93 | 14331 | 2025-02-01 | Catástrofe Inminente: el final de todo | `catastrofe-inminente-el-final-de-todo` | Cine, Reseñas | Andreas Pietschmann, Catástrofe Inminente, Émilie Dequenne, Frédéric Jardin, Lisa Delamar, Lucas Ebel | `DONE` |
| 94 | 14329 | 2025-01-31 | Cónclave: Juego de tronos papal | `conclave-juego-de-tronos-papal` | Cine, Reseñas | Conclave, Cónclave, Edward Berger, Isabella Rossellini, John Lithgow, Ralph Fiennes, Stanley Tucci | `DONE` |
| 95 | 14316 | 2025-01-24 | Un dolor real: las penas son de nosotros, las vaquitas son ajenas | `un-dolor-real-las-penas-son-de-nosotros-las-vaquitas-son-ajenas` | Cine, Reseñas | Jesse Eisenberg, Kieran Culkin, Un dolor real | `DONE` |
| 96 | 14314 | 2025-01-24 | Emilia Pérez: la falta de cortesía en la tolerancia | `emilia-perez-la-falta-de-cortesia-en-la-tolerancia` | Cine, Reseñas | Emilia Pérez, Jacques Audiard, Karla Sofía Gascón, Selena Gomez, Zoe Saldaña | `DONE` |
| 97 | 14289 | 2025-01-24 | Seven: Los Siete Pecados Capitales – Retrato de un asesino | `seven-los-siete-pecados-capitales-retrato-de-un-asesino` | Cine, Reseñas | brad pitt, David Fincher, Gwyneth Paltrow, Kevin Spacey, Los Siete Pecados Capitales, Morgan Freeman, Seven, Seven: Los Siete Pecados Capitales | `DONE` |
| 98 | 14281 | 2025-01-17 | Médium: el material de las pesadillas | `medium-el-material-de-las-pesadillas` | Cine, Reseñas | Carolyn Bracken, Damian Mc Carthy, Médium, Oddity | `DONE` |
| 99 | 14264 | 2025-01-16 | Anora: cuento de hadas postmoderno | `anora-cuento-de-hadas-postmoderno` | Cine, Reseñas | Anora, Mark Eidelstein, Mikey Madison, Sean Baker | `DONE` |
| 100 | 14256 | 2025-01-10 | Crucifijo, la sangre del exorcista – Raíces en el pasado | `crucifijo-la-sangre-del-exorcista-raices-en-el-pasado` | Cine, Reseñas | Alex Walton, Crucifijo, Crucifijo la sangre del exorcista, Hannaj Bang Bendz, la sangre del exorcista, posesión, Stephen Roach | `DONE` |

### Batch 10

- **Articles**: 10 | **Date Range**: 2024-11-01 → 2025-01-09 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 101 | 14248 | 2025-01-09 | El Conde de Montecristo – Un plato helado | `el-conde-de-montecristo-un-plato-helado` | Cine, Reseñas | Alejandro Dumas, Alexandre de La Patellière, El Conde de Montecristo, Matthieu Delaporte, Pierre Niney | `DONE` |
| 102 | 14209 | 2024-12-19 | Mufasa: El rey león | `mufasa-el-rey-leon` | Cine, Reseñas | Barry Jenkins, disney, el rey leon, kiara, Lin-Manuel Miranda, mufasa, mufasa el rey leon, simba | `DONE` |
| 103 | 14193 | 2024-11-27 | Moana 2: El encanto de conocer el mundo | `moana-2-el-encanto-de-conocer-el-mundo` | Cine, Reseñas | Auli'i Cravalho, Dwayne Johnson, Moana, Moana 2 | `DONE` |
| 104 | 14191 | 2024-11-27 | Criaturas: Línea de extinción – Este es el fin, mis amigos | `criaturas-linea-de-extincion-este-es-el-fin-mis-amigos` | Cine, Reseñas | Anthony Mackie, Criaturas: Línea de extinción, Elevation, George Nolfi, Maddie Hasson, Morena Baccarin | `DONE` |
| 105 | 14175 | 2024-11-22 | Wicked – Parte Uno: el eterno retorno de los musicales | `wicked-parte-uno-el-eterno-retorno-de-los-musicales` | Cine, Reseñas | Ariana Grande, Cynthia Erivo, El mago de Oz, Gregory Maguire, Jon M. Chu, musical, musicales, Wicked | `DONE` |
| 106 | 14155 | 2024-11-15 | Gladiador II: Aquellos que vamos a morir, te saludamos | `gladiador-ii-aquellos-que-vamos-a-morir-te-saludamos` | Cine, Reseñas | Denzel Washington, Gladiador, Gladiador 2, Gladiador II, Paul Mescal, pedro pascal, Peplum, Ridley Scott, Russell Crowe | `DONE` |
| 107 | 14137 | 2024-11-09 | No te sueltes: Creer para sobrevivir | `no-te-sueltes-creer-para-sobrevivir` | Cine, Reseñas | Alexandre Aja, cine de terror, Halle Berry, No te sueltes, terror | `DONE` |
| 108 | 14133 | 2024-11-08 | El tiempo que tenemos: Todas las hojas son del viento | `el-tiempo-que-tenemos-todas-las-hojas-son-del-viento` | Cine, Reseñas | Andrew Garfield, El tiempo que tenemos, Florence Pugh, John Crowley | `DONE` |
| 109 | 14121 | 2024-11-07 | Código: Traje Rojo – La Navidad militarizada | `codigo-traje-rojo-la-navidad-militarizada` | Cine, Reseñas | Chris Evans, Código: Traje Rojo, Dwayne Johnson, J.K. Simmons, Jake Kasdan, Kiernan Shipka, Krampus, Lucy Liu | `DONE` |
| 110 | 14089 | 2024-11-01 | Cielo Rojo (Gigantes de metal): es mentira la verdad | `cielo-rojo-gigantes-de-metal-es-mentira-la-verdad` | Cine, Reseñas | Cielo Rojo, Cielo Rojo (Gigantes de metal), Marcelo Leguiza | `DONE` |

### Batch 11

- **Articles**: 10 | **Date Range**: 2024-08-23 → 2024-10-31 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 111 | 14057 | 2024-10-31 | La habitación de al lado: saber decir adiós es crecer | `la-habitacion-de-al-lado-saber-decir-adios-es-crecer` | Cine, Reseñas | John Turturro, Julianne Moore, La habitación de al lado, Pedro Almodóvar, Tilda Swinton | `DONE` |
| 112 | 14053 | 2024-10-31 | Terrifier 3: Payaso Siniestro – Ya ves, es solo hemoglobina… y me gusta | `terrifier-3-payaso-siniestro-ya-ves-es-solo-hemoglobina-y-me-gusta` | Cine, Reseñas | Art the Clown, cine de terror, Damien Leone, gore, slasher, Terrifier, Terrifier 3, Terrifier 3: Payaso Siniestro, terror | `DONE` |
| 113 | 14032 | 2024-10-24 | Venom: El último baile – Disfrutando en un pelotero | `venom-el-ultimo-baile-disfrutando-en-un-pelotero` | Cine, Reseñas | eddie brock, Knull, spiderman, tom hardy, venom, venom el ultimo baile, Venom: El último baile | `DONE` |
| 114 | 14014 | 2024-10-11 | My Hero Academia: Ahora Es Tu Turno – El peso de la herencia | `my-hero-academia-ahora-es-tu-turno-el-peso-de-la-herencia` | Cine, Reseñas | All Might, Bakugo, Boku No Hero Academia, Deku, My Hero Academia, My Hero Academia: Ahora Es Tu Turno, Todoroki | `DONE` |
| 115 | 14006 | 2024-10-04 | Guasón 2: Folie à Deux – La anti secuela | `guason-2-folie-a-deux-la-anti-secuela` | Cine, Reseñas | Arthur Fleck, batman, Guasón 2: Folie à Deux, Harley Quinzel, Joaquin Phoenix, joker, Lady Gaga, Todd Phillips | `DONE` |
| 116 | 13993 | 2024-09-08 | Beetlejuice, Beetlejuice: el retorno lúdico | `beetlejuice-beetlejuice-el-retorno-ludico` | Cine, Reseñas | Beetlejuice, Beetlejuice Beetlejuice, Catherine O'Hara, Jenna Ortega, Justin Theroux, michael keaton, Monica Bellucci, terror, tim burton, Willem Dafoe, Winona Ryder | `DONE` |
| 117 | 13989 | 2024-09-06 | Kill:  Bienvenidos al tren | `kill-bienvenidos-al-tren` | Cine, Reseñas | Kill, Lakshya, Nikhi Bhat, Raghav Juyal, Tanya Maniktala | `DONE` |
| 118 | 13969 | 2024-08-29 | Longlegs: Coleccionista De Almas – El diablo juega a las muñecas | `longlegs-coleccionista-de-almas-el-diablo-juega-a-las-munecas` | Cine, Reseñas | Longlegs, Longlegs: Coleccionista De Almas, Maika Monroe, Nicolas Cage, Osgood Perkins, Oz Perkins | `DONE` |
| 119 | 13964 | 2024-08-27 | Parpadea dos veces: todo está guardado en la memoria | `parpadea-dos-veces-todo-esta-guardado-en-la-memoria` | Cine, Reseñas | Adria Arjona, Channing Tatum, Christian Slater, Geena Davis, Naomi Ackie, Parpadea dos veces, suspenso, thriller, Zoë Kravitz | `DONE` |
| 120 | 13951 | 2024-08-23 | La maldición de Cenicienta: Carrie con zapatitos de cristal | `la-maldicion-de-cenicienta-carrie-con-zapatitos-de-cristal` | Cine, Reseñas | Cenicienta, Cinderella, Cinderella´s curse, Kelly Rian Sanson, La maldición de Cenicienta, Louisa Warren, terror | `DONE` |

### Batch 12

- **Articles**: 10 | **Date Range**: 2024-06-14 → 2024-08-17 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 121 | 13936 | 2024-08-17 | Alien: Romulus – Nostalgia al terror | `alien-romulus-nostalgia-al-terror` | Cine, Reseñas | Alien, Alien: Romulus, Cailee Spaeny, David Jonsson, Fede Alvarez, Xenomorfos | `DONE` |
| 122 | 13920 | 2024-08-10 | La Trampa: el pop salvará a la humanidad | `la-trampa-el-pop-salvara-a-la-humanidad` | Cine, Reseñas | Ariel Donoghue, Hayley Mills, Josh Harnett, La Trampa, M. Night Shyamalan, Saleka Night Shyamalan | `DONE` |
| 123 | 13891 | 2024-08-02 | Maxxxine: asesinatos kitsch en tiempos de neón | `maxxxine-asesinatos-kitsch-en-tiempos-de-neon` | Cine, Reseñas | Maxxxine, Mia Goth, Pearl, Ti West, vhs, X | `DONE` |
| 124 | 13872 | 2024-07-26 | Deadpool & Wolverine: (no es) el último baile | `deadpool-wolverine-no-es-el-ultimo-baile` | Cine, Reseñas | Cassandra Nova, Deadpool, Deadpool & Wolverine, disney, Emma Corrin, Fox, Hugh Jackman, James Howlett, Logan, Loki, Ryan Reynolds, Wade Wilson, Wolverine | `DONE` |
| 125 | 13864 | 2024-07-20 | De noche con el diablo: el horror del filtro de tik tok | `de-noche-con-el-diablo-el-horror-del-filtro-de-tik-tok` | Cine, Reseñas | Cameron Cairnes, Colin Cairnes, David Dastmalchian, De noche con el diablo, Late Night With The Devil | `DONE` |
| 126 | 13833 | 2024-07-12 | Tornados: el regreso del cine catástrofe | `tornados-el-regreso-del-cine-catastrofe` | Cine, Reseñas | catástrofe, cine catástrofe, Daisy Edgar-Jones, Glen Powell, steven spielberg, Tornado, Tornados, Twister, Twisters | `DONE` |
| 127 | 13805 | 2024-06-28 | Exorcismo: demonios rompiendo la cuarta pared | `exorcismo-demonios-rompiendo-la-cuarta-pared` | Cine, Reseñas | demonios, exorcismo, Joshua John Miller, Kevin Williamson, Russell Crowe, Ryan Simpkins, terror, terror religioso | `DONE` |
| 128 | 13791 | 2024-06-27 | Cómplices del engaño: el amor en tiempos de posturas | `complices-del-engano-el-amor-en-tiempos-de-posturas` | Cine, Reseñas | Adria Arjona, Cómplices del engaño, Glen Powell, Hit-Man, Richard Linklater | `DONE` |
| 129 | 13785 | 2024-06-14 | Winnie  Pooh: Miel y Sangre 2 – regreso a las (buenas) fuentes | `winnie-pooh-miel-y-sangre-2-regreso-a-las-buenas-fuentes` | Cine, Reseñas | Bosque de los Cien Acres, Búho, Christopher Robin, Piglet, sangre, slasher, terror, Tigger, Winnie Pooh, Winnie Pooh: Miel y Sangre, Winnie Pooh: Miel y Sangre 2 | `DONE` |
| 130 | 13782 | 2024-06-14 | Intensa-Mente 2: el difícil camino de la pre-adolescencia | `intensa-mente-2-el-dificil-camino-de-la-pre-adolescencia` | Cine, Reseñas | inside out, intensa-mente, intensa-mente 2, intensamente, pixar | `DONE` |

### Batch 13

- **Articles**: 10 | **Date Range**: 2024-04-06 → 2024-06-06 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 131 | 13742 | 2024-06-06 | Bad Boys – Hasta la muerte : ¿El último baile? | `bad-boys-hasta-la-muerte-el-ultimo-baile` | Cine, Reseñas | accion, Bad Boys, Bad Boys: Hasta la muerte, Martin Lawrence, Will Smith | `DONE` |
| 132 | 13728 | 2024-05-30 | Inmaculada: Bendita tu eres | `inmaculada-bendita-tu-eres` | Cine, Reseñas | Álvaro Morte, immaculate, inmaculada, religion, Sydney Sweeney, terror, terror religioso | `DONE` |
| 133 | 13678 | 2024-05-23 | Furiosa: De la saga Mad Max – Más historias en el páramo final | `furiosa-de-la-saga-mad-max-mas-historias-en-el-paramo-final` | Cine, Reseñas | Anya Taylor-Joy, Charlize Theron, Chris Hemsworth, Furiosa, Furiosa: De la saga Mad Max, George Miller, Immortan Joe, Mad Max, Mad Max: Fury Road, Mel Gibson, Tom Burke, tom hardy | `DONE` |
| 134 | 13647 | 2024-05-16 | Monkey Man: El despertar de la bestia – De ambos mundos | `monkey-man-el-despertar-de-la-bestia-de-ambos-mundos` | Cine, Reseñas | Dev Patel, Jordan Peele, Monkey Man, Monkey Man: El despertar de la bestia | `DONE` |
| 135 | 13630 | 2024-05-09 | El Planeta de los Simios: Nuevo Reino – El nuevo testamento | `el-planeta-de-los-simios-nuevo-reino-el-nuevo-testamento` | Cine, Reseñas | Charles Heston, El Planeta de los Simios, El Planeta de los Simios: Nuevo Reino, Freya Allan, Kevin Durand, Matt Reeves, Owen Teague, Rupert Wyatt, tim burton, Wes Ball | `DONE` |
| 136 | 13599 | 2024-05-02 | Profesión Peligro (The Fall Guy) : Una carta de amor al cine de acción | `profesion-peligro-the-fall-guy-una-carta-de-amor-al-cine-de-accion` | Cine, Reseñas | Aaron Taylor-Johnson, David Leitch, Emily Blunt, Profesión Peligro, Profesión Peligro (The Fall Guy), Ryan Gosling, The Fall Guy | `DONE` |
| 137 | 13620 | 2024-04-27 | Desafiantes: el hilo rojo y la competencia eterna | `desafiantes-el-hilo-rojo-y-la-competencia-eterna` | Cine, Reseñas | Challengers, Desafiantes, Josh O'Connor, Luca Guadagnino, Mike Faist, Zendaya | `DONE` |
| 138 | 13575 | 2024-04-26 | Vermin – La Plaga: no apta para aracnofóbicos | `vermin-la-plaga-no-apta-para-aracnofobicos` | Cine, Reseñas | cine de terror, infected, Sébastien Vaniček, terror, vermin, vermin: la plaga | `DONE` |
| 139 | 13583 | 2024-04-19 | Guerra Civil: este es el fin, amigos, es el final | `guerra-civil-este-es-el-fin-amigos-es-el-final` | Cine, Reseñas | Alex Garland, Cailee Spaeny, civil war, Guerra Civil, Kirsten Dunst, Stephen McKinley Henderson, Wagner Moura | `DONE` |
| 140 | 13541 | 2024-04-06 | La primera profecía: precuela en clave pesadillesca | `la-primera-profecia-precuela-en-clave-pesadillesca` | Cine, Reseñas | Arkasha Stevenson, Bill Nighy, Charles Dance, cine de terror, El Exorcista, la primera profecia, la profecia, Nell Tiger Free, richard donner, Sonia Braga, terror, the first omen, the omen | `DONE` |

### Batch 14

- **Articles**: 10 | **Date Range**: 2024-02-01 → 2024-03-29 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 141 | 13503 | 2024-03-29 | Godzilla y Kong: El nuevo imperio – Monstruos al poder | `godzilla-y-kong-el-nuevo-imperio-monstruos-al-poder` | Cine, Reseñas | Adam Wingard, Brian Tyree Henry, Dan Stevens, godzilla, godzilla vs kong, Godzilla y Kong: El nuevo imperio, Kaylee Hottle, kong, Legendary Pictures, Monarch: Legacy of Monsters, monsterverse, Rebecca Hall, Tierra Hueca | `DONE` |
| 142 | 13497 | 2024-03-22 | Ghostbusters: Apocalipsis Fantasma – Nostalgia Espectral Recargada | `ghostbusters-apocalipsis-fantasma-nostalgia-espectral-recargada` | Cine, Reseñas | Annie Potts, Bill Murray, Cazafantasmas, Dan Aykroyd, Egon Spengler, Ernie Hudson, Finn Wolfhard, Ghostbusters, Ghostbusters: Apocalipsis Fantasma, Gil Kenan, Jason Reitman, Kumail Nanjiani, Mckenna Grace, Paul Rudd | `DONE` |
| 143 | 13444 | 2024-03-15 | Atrapados en lo profundo: los tiburones atacan un avión | `atrapados-en-lo-profundo-los-tiburones-atacan-un-avion` | Cine, Reseñas | Atrapados en lo profundo, Aviones, Claudio Fäh, Desastres, Jeremias Amoore, No Way Up, Phyllis Logan, Sophie McIntosh, Tiburones | `DONE` |
| 144 | 13447 | 2024-03-08 | Imaginario – Juguete diabólico: los niños y los borrachos nunca mienten | `imaginario-juguete-diabolico-los-ninos-y-los-borrachos-nunca-mienten` | Cine, Reseñas | Chauncey, DeWanda Wise, Imaginario, Imaginario: Juguete diabólico, Jeff Wadlow, Pyper Braun | `DONE` |
| 145 | 13452 | 2024-03-07 | Kung Fu Panda 4: todavía funciona | `kung-fu-panda-4-todavia-funciona` | Cine, Reseñas | Awkwafina, Bryan Cranston, Jack Black, James Hong, Kung Fu Panda, Kung Fu Panda 4, Po | `DONE` |
| 146 | 13441 | 2024-02-29 | Duna – Parte 2: Guerra de guerrillas en modo espacial | `duna-parte-2-guerra-de-guerrillas-en-modo-espacial` | Cine, Reseñas | Austin Butler, Bene Gesserit, Christopher Walken, dave bautista, Denis Villeneuve, Duna, Duna: Parte 2, Dune, Florence Pugh, Hans Zimmer, Josh Brolin, Léa Seydoux, Óscar Javier Bardem, Rebecca Ferguson, Stellan Skarsgård, Timothée Chalamet, Zendaya | `DONE` |
| 147 | 13438 | 2024-02-09 | Ferrari: la ordinaria vida de alguien extraordinario | `ferrari-la-ordinaria-vida-de-alguien-extraordinario` | Cine, Reseñas | Adam Driver, Ferrari, Michael Mann, Penélope Cruz, Shailene Woodley | `DONE` |
| 148 | 13369 | 2024-02-01 | Jack en la Caja Maldita: El Ascenso – La necesidad de nuevos monstruos | `jack-en-la-caja-maldita-el-ascenso-la-necesidad-de-nuevos-monstruos` | Cine, Reseñas | Isabella Colby Browne, Jack en la Caja Maldita: El Ascenso, Lawrence Fowler, The Jack in the Box | `DONE` |
| 149 | 13367 | 2024-02-01 | Argylle, Agente Secreto: cuanto más grande es el espía, mayor es la mentira | `argylle-agente-secreto-cuanto-mas-grande-es-el-espia-mayor-es-la-mentira` | Cine, Reseñas | Agente Secreto, Argylle, Bryce Dallas Howard, henry cavill, Jason Fuchs, john cena, Matthew Vaughn, Sam Rockwell | `DONE` |
| 150 | 13365 | 2024-02-01 | El hombre de los sueños: Nicolas Cage y el surrealismo en tiempos de cancelación | `el-hombre-de-los-suenos-nicolas-cage-y-el-surrealismo-en-tiempos-de-cancelacion` | Cine, Reseñas | a24, Ari Aster, El hombre de los sueños, Kristoffer Borgli, Nicolas Cage, Paul Matthews | `DONE` |

### Batch 15

- **Articles**: 10 | **Date Range**: 2024-01-05 → 2024-01-27 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 151 | 13362 | 2024-01-27 | Cazadores en tierra inhóspita: Don Lee, un futuro distópico y la evolución humana | `cazadores-en-tierra-inhospita-don-lee-un-futuro-distopico-y-la-evolucion-humana` | Cine, Reseñas | An Ji-hye, Badland Hunters, Cazadores en tierra inhóspita, Don Lee, Heo Myeong-haeng, Kim Soong-nyung, Lee Byung-hun, Lee Hee-jun, Lee Jun-young, netflix, Roh Jeong-eui | `DONE` |
| 152 | 13357 | 2024-01-25 | Anatomía de una caída: la única verdad es la realidad | `anatomia-de-una-caida-la-unica-verdad-es-la-realidad` | Cine, Reseñas | Anatomía de una caída, Anatomie d'une chute, Justine Triet, Milo Machado Graner, Samuel Theis, Sandra Hüller | `DONE` |
| 153 | 13360 | 2024-01-18 | Aguas Siniestras: Cuando los lugares comunes no asustan | `aguas-siniestras-cuando-los-lugares-comunes-no-asustan` | Cine, Reseñas | Aguas Siniestras, Blumhouse, Bryce McGuire, james wan, Jason Blum, Kerry Condon, Ray Waller, Swim Night, Wyatt Russell | `DONE` |
| 154 | 13324 | 2024-01-18 | Sobrevivientes: Después del terremoto – Vivir intentando, a cualquier costo | `sobrevivientes-despues-del-terremoto-vivir-intentando-a-cualquier-costo` | Cine, Reseñas | Concrete Utopia, Hwang Gung Apartments, Kim Do-young, Lee Byung-hun, Park Ji-hu, Park Seo-joon, Sobrevivientes: Después del terremoto | `DONE` |
| 155 | 13322 | 2024-01-12 | El niño y la garza: el regreso de Hayao Miyazaki en una obra muy personal | `el-nino-y-la-garza-el-regreso-de-hayao-miyazaki-en-una-obra-muy-personal` | Cine, Reseñas | El niño y la garza, Estudio Ghibli, Hayao Miyazaki, Isao Takahata, Mahito, Toshio Suzuki | `DONE` |
| 156 | 13318 | 2024-01-11 | Beekeeper: Sentencia de muerte – Jason Statham solo contra todos | `beekeeper-sentencia-de-muerte-jason-statham-solo-contra-todos` | Cine, Reseñas | Adam Clay, Beekeeper, Beekeeper: Sentencia de muerte, David Ayer, Emmy Raver-Lampman, Jason Statham, Verona Parker | `DONE` |
| 157 | 13316 | 2024-01-11 | Alicia en el País de las Pesadillas: la difícil tarea de hacer a Lewis Carroll aún más oscuro | `alicia-en-el-pais-de-las-pesadillas-la-dificil-tarea-de-hacer-a-lewis-carroll-aun-mas-oscuro` | Cine, Reseñas | Alice in Terrorland, Alicia Achiman, Alicia en el País de las Pesadillas, Beth Crimisy, Lewis Carroll, Lizzy Willis, Richard John Taylor, Rula Lenska | `DONE` |
| 158 | 13288 | 2024-01-05 | ¡Patos!: una bonita fábula animada sobre el amor familiar | `patos-una-bonita-fabula-animada-sobre-el-amor-familiar` | Cine, Reseñas | Awkwafina, Benjamin Renner, Danny DeVito, Elizabeth Banks, Illumination, Keegan-Michael Key, Kumail Nanjiani, Migration, Mike White, Patos, ¡Patos! | `DONE` |
| 159 | 13285 | 2024-01-05 | Wish: El Poder de los Deseos – una celebración descolorida | `wish-el-poder-de-los-deseos-una-celebracion-descolorida` | Cine, Reseñas | Ariana DeBose, Asha, Chris Buck, Chris Pine, disney, Jennifer Lee, Magnífico, Rosas, Wish: El Poder de los Deseos | `DONE` |
| 160 | 13283 | 2024-01-05 | Dogman:  Joker alternativo, amante del mundo cánido | `dogman-joker-alternativo-amante-del-mundo-canido` | Cine, Reseñas | Caleb Landry Jones, Dogman, Luc Besson | `DONE` |

### Batch 16

- **Articles**: 10 | **Date Range**: 2023-12-07 → 2024-01-04 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 161 | 13222 | 2024-01-04 | El juego de la muerte: el horror de los retos virales en redes sociales | `el-juego-de-la-muerte-el-horror-de-los-retos-virales-en-redes-sociales` | Cine, Reseñas | Anna Potebnya, Anna Zaytseva, Ballena Azul, Dana, El juego de la muerte, Philipp Budeikin, Polina Vataga, Timur Bekmambetov, Yulya | `DONE` |
| 162 | 13209 | 2023-12-28 | Priscilla: la historia de la princesa en la torre | `priscilla-la-historia-de-la-princesa-en-la-torre` | Cine, Reseñas | Cailee Spaeny, Elvis and Me, Elvis Presley, Elvis y yo, Jacob Elordi, Priscilla, Priscilla Presley, Sofia Coppola | `DONE` |
| 163 | 13201 | 2023-12-21 | Un siniestro cuento de navidad: un Grinch asesino para asustarlos a todos | `un-siniestro-cuento-de-navidad-un-grinch-asesino-para-asustarlos-a-todos` | Cine, Reseñas | Cindy, David Howard Thornton, Dr. Seuss, Grinch, Krampus, Krystle Martin, Navidad, Papá Noel, San Nicolás, Santa Claus, Steven LaMorte, The Mean One, Un siniestro cuento de navidad | `DONE` |
| 164 | 13193 | 2023-12-21 | No lo abras: demonios de la India en suburbios de Estados Unidos | `no-lo-abras-demonios-de-la-india-en-suburbios-de-estados-unidos` | Cine, Reseñas | Bishal Dutta, It Lives Inside, Megan Suri, Mohana Krishnan, No lo abras, Samidha, Tamira | `DONE` |
| 165 | 13185 | 2023-12-21 | Aquaman y el reino perdido: Jason Momoa y Patrick Wilson buscan salvar Atlantis | `aquaman-y-el-reino-perdido-jason-momoa-y-patrick-wilson-buscan-salvar-atlantis` | Cine, Reseñas | aquaman, Aquaman y el reino perdido, Arthur Curry, james gunn, james wan, jason momoa, Ocean Master, Orm | `DONE` |
| 166 | 13178 | 2023-12-21 | Los Tres Mosqueteros: Milady – Todos contra Eva Green | `los-tres-mosqueteros-milady-todos-contra-eva-green` | Cine, Reseñas | Alexandre Dumas, Aramis, Athos, aventuras, D'Artagnan, eva green, François Civil, Los Tres Mosqueteros, Los Tres Mosqueteros: D'Artagnan, Los Tres Mosqueteros: Milady, Martin Bourboulon, Milady, Pio Marmaï, Porthos, Romain Duris, Vincent Cassel | `DONE` |
| 167 | 13175 | 2023-12-14 | Venganza Silenciosa: John Woo regresa con el productor de John Wick 4 para un shock de acción | `venganza-silenciosa-john-woo-regresa-con-el-productor-de-john-wick-4-para-un-shock-de-accion` | Cine, Reseñas | Brian Godlock, Catalina Sandino Moreno, Joel Kinnaman, John Woo, Venganza Silenciosa | `DONE` |
| 168 | 13167 | 2023-12-14 | La maldición del Queen Mary: poco terror para épocas de Tik Tok | `la-maldicion-del-queen-mary-poco-terror-para-epocas-de-tik-tok` | Cine, Reseñas | Alice Eve, Fred Astaire, Gary Shore, Joel Fry, La maldición del Queen Mary, Queen Mary, Wesley Alfvin, Wil Coban | `DONE` |
| 169 | 13158 | 2023-12-14 | Gol Gana: el fútbol y la pasión nunca van por separado | `gol-gana-el-futbol-y-la-pasion-nunca-van-por-separado` | Cine, Reseñas | Elisabeth Moss, Gol Gana, Kaimana, Michael Fassbender, Next Goal Wins, Oscar Kightley, Taika Waititi, Thomas Rongen | `DONE` |
| 170 | 13150 | 2023-12-07 | Wonka: el espíritu de Roald Dahl intacto | `wonka-el-espiritu-de-roald-dahl-intacto` | Cine, Reseñas | Gene Wilder, Hugh Grant, Johnny Depp, Keegan-Michael Key, Olivia Colman, Oompa Loompas, Paul King, Roald Dahl, Rowan Atkinson, tim burton, Timothée Chalamet, Willy Wonka, Wonka | `DONE` |

### Batch 17

- **Articles**: 10 | **Date Range**: 2023-11-02 → 2023-12-07 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 171 | 13140 | 2023-12-07 | Viernes Negro: el regreso con gloria de Eli Roth al terror, luego de 10 años | `viernes-negro-el-regreso-con-gloria-de-eli-roth-al-terror-luego-de-10-anos` | Cine, Reseñas | Black Friday, Eli Roth, John Carver, Thanksgiving, Viernes Negro | `DONE` |
| 172 | 13133 | 2023-11-30 | Juega o muere: terror con dos caras conocidas de Netflix y muy poco conocimiento del género | `juega-o-muere-terror-con-dos-caras-conocidas-de-netflix-y-muy-poco-conocimiento-del-genero` | Cine, Reseñas | All Fun and Games, Annabeth Gish, Ari Costa, Asa Butterfield, Benjamin Evan Ainsworth, Billie Fletcher, Eren Celeboglu, Jonah Fletcher, Juega o muere, Kathy Fletcher, Marcus Fletcher, Natalia Dyer | `DONE` |
| 173 | 13125 | 2023-11-30 | Nefarious: Conversatorio con el diablo | `nefarious-conversatorio-con-el-diablo` | Cine, Reseñas | A Nefarious Plot, Cary Solomon, Chuck Konzelman, Jordan Belfi, Nefariamous, Nefarious, Sean Patrick Flanery, Steve Deace | `DONE` |
| 174 | 13120 | 2023-11-23 | Napoleón: el emperador del mundo libre bajo la lupa de Ridley Scott | `napoleon-el-emperador-del-mundo-libre-bajo-la-lupa-de-ridley-scott` | Cine, Reseñas | Joaquin Phoenix, Napoleón, Ridley Scott, Vanessa Kirby | `DONE` |
| 175 | 13123 | 2023-11-21 | Jules: extraterrestres amistosos y tercera edad en la nueva comedia de Netflix | `jules-extraterrestres-amistosos-y-tercera-edad-en-la-nueva-comedia-de-netflix` | Cine, Reseñas | Ben Kingsley, Cocoon, Harriet Sansom, Jade Quo, Jane Curtin, Jules, Marc Turtletaub, netflix | `DONE` |
| 176 | 13094 | 2023-11-16 | El Demonio entre Nosotros: un investigación y un viaje de autodescubrimiento en una casa embrujada | `el-demonio-entre-nosotros-un-investigacion-y-un-viaje-de-autodescubrimiento-en-una-casa-embrujada` | Cine, Reseñas | Barton Bailey, Charlie Bailey, El Demonio entre Nosotros, Evie Knightly, Jack en la caja siniestra, Lawrence Fowler, Margot Richardson, Max Easton, Michaela Longden, Rebecca Phillipson, Simon Davies, The Ghost Within | `DONE` |
| 177 | 13086 | 2023-11-14 | El asesino: la obsesión como medida de autopreservación en tiempos de venganza | `el-asesino-la-obsesion-como-medida-de-autopreservacion-en-tiempos-de-venganza` | Cine, Reseñas | David Fincher, El asesino, Luc Jacamon, Matz, Michael Fassbender, netflix, The killer, Tilda Swinton | `DONE` |
| 178 | 13065 | 2023-11-09 | Cuando acecha la maldad: Terror rural de exportación | `cuando-acecha-la-maldad-terror-rural-de-exportacion` | Cine, Reseñas | Aterrados, Cuando acecha la maldad, daniel de la vega, Demian Rugna, Demián Salomón, Ezequiel Rodríguez, Fabián Forte, Gabriel Grieco, gonzalo calzada, Hernán Findling, Pablo Parés, Paula Rubinsztein, pelicula de terror argentina, Silvina Sabater, terror, terror argentino | `DONE` |
| 179 | 13062 | 2023-11-02 | Hipnosis: Arma Invisible – Nada es verdad, solo la realidad | `hipnosis-arma-invisible-nada-es-verdad-solo-la-realidad` | Cine, Reseñas | Alice Braga, ben affleck, Hipnosis: Arma Invisible, quentin tarantino, robert rodriguez | `DONE` |
| 180 | 13055 | 2023-11-02 | El sacramento del diablo: la verdad escondida en el dogma | `el-sacramento-del-diablo-la-verdad-escondida-en-el-dogma` | Cine, Reseñas | Christopher Smith, Consecration, El sacramento del diablo, Jena Malone, pelicula de terror, terror | `DONE` |

### Batch 18

- **Articles**: 10 | **Date Range**: 2023-09-07 → 2023-10-26 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 181 | 13040 | 2023-10-26 | Trolls 3: Se armó la banda – Música, familia y verdad | `trolls-3-se-armo-la-banda-musica-familia-y-verdad` | Cine, Reseñas | Amy Schumer, Andrew Rannells, Anna Kendrick, Christopher Mintz-Plasse, Justin Timberlake, NSYNC, Trolls, Trolls 3, Trolls 3: Se armó la banda, Troye Sivan, Zooey Deschanel | `DONE` |
| 182 | 13048 | 2023-10-26 | Five Nights at Freddy’s: terror soft animatrónico y ánimas vengadoras | `five-nights-at-freddys-terror-soft-animatronico-y-animas-vengadoras` | Cine, Reseñas | Blumhouse, Bonnie, Chica, Emma Tammi, Five Nights at Freddy's, Foxy, Freddy, Golden Freddy, Jason Blum, Josh Hutcherson, Nicolas Cage, Piper Rubio, Steve Raglan, Willy's Wonderland | `DONE` |
| 183 | 13033 | 2023-10-19 | Los asesinos de la luna: poder blanco, petróleo y tez carmesí | `los-asesinos-de-la-luna-poder-blanco-petroleo-y-tez-carmesi` | Cine, Reseñas | Killers of the Flower Moon, leonardo dicaprio, Lily Gladstone, Los asesinos de la luna, Martin Scorsese vuelve, Robert De Niro | `DONE` |
| 184 | 13023 | 2023-10-12 | Kandisha: Mujer Demonio – Una leyenda urbana con sed de venganza | `kandisha-mujer-demonio-una-leyenda-urbana-con-sed-de-venganza` | Cine, Reseñas | Alexandre Bustillo, Julien Maury, Kandisha, Kandisha: Mujer Demonio, Mathilde Lamusse, Samarcande Saadi, Suzy Bemba | `DONE` |
| 185 | 13011 | 2023-10-12 | El justiciero: Capítulo final – El retiro del campeón | `el-justiciero-capitulo-final-el-retiro-del-campeon` | Cine, Reseñas | Antoine Fuqua, Dakota Fanning, Denzel Washington, El justiciero, El justiciero: Capítulo final, Robert McCall, The equalizer | `DONE` |
| 186 | 13009 | 2023-10-05 | As Bestas: El odio es limítrofe | `as-bestas-el-odio-es-limitrofe` | Cine, Reseñas | As bestas, Denis Ménochet, Diego Anido, Luis Zahera, Margo Pool, Marina Foïs, Martin Verfondern, Rodrigo Sorogoyen | `DONE` |
| 187 | 13001 | 2023-10-05 | El Exorcista: Creyentes – El mal encarnado en todos nosotros | `el-exorcista-creyentes-el-mal-encarnado-en-todos-nosotros` | Cine, Reseñas | Danny McCarthy, David Gordon Green, El Exorcista, El Exorcista: Creyentes, Ellen Burstyn, Jennifer Nettles, Lankester Merrin, Leslie Odom Jr., Lidya Jewett, Linda Blair, Max Von Sydow, Olivia O'Neill, Pazuzu, Regan, William Friedkin, William Peter Blatty | `DONE` |
| 188 | 12988 | 2023-09-28 | Saw X: El juego del miedo – Aquí vamos de nuevo con sangre y tripas | `saw-x-el-juego-del-miedo-aqui-vamos-de-nuevo-con-sangre-y-tripas` | Cine, Reseñas | El juego del miedo, james wan, Jigsaw, John Kramer, Leigh Whannell, saw, Saw X, Saw X: El juego del miedo, Tobin Bell | `DONE` |
| 189 | 12983 | 2023-09-28 | Resistencia: guerra de guerrillas en clave ciencia ficción contra la I.A. | `resistencia-guerra-de-guerrillas-en-clave-ciencia-ficcion-contra-la-i-a` | Cine, Reseñas | Gareth Edwards, Gemma Chan, John David Washington, Resistencia | `DONE` |
| 190 | 12975 | 2023-09-07 | La Monja 2: Terror en Universos compartidos | `la-monja-2-terror-en-universos-compartidos` | Cine, Reseñas | Ed y Lorraine Warren, El Conjuro, james wan, Jonas Bloquet, La Monja, La Monja 2, Michael Chaves, Storm Reid, Taissa Farmiga, The Conjuring, The Nun, Valak, Warren | `DONE` |

### Batch 19

- **Articles**: 10 | **Date Range**: 2023-03-23 → 2023-08-31 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 191 | 12967 | 2023-08-31 | Poderes Ocultos: X-Men en situación de Kindergarten | `poderes-ocultos-x-men-en-situacion-de-kindergarten` | Cine, Reseñas | Alva Brynsmo Ramstad, Eskil Vogt, Mina Yasmin Bremseth Asheim, Poderes Ocultos, Rakel Lenora Flottum, Sam Ashraf, The innocents | `DONE` |
| 192 | 12959 | 2023-08-24 | Drácula: Mar de Sangre – Temporada de caza sobre el mar | `dracula-mar-de-sangre-temporada-de-caza-sobre-el-mar` | Cine, Reseñas | André Øvredal, Bram Stoker, Corey Hawkins, Drácula, Drácula: Mar de Sangre, Javier Botet, Liam Cunningham, Nosferatu, The Last Voyage of the Demeter | `DONE` |
| 193 | 12946 | 2023-08-17 | Tortugas Ninja: Caos Mutante – Revitalizando la franquicia a puro despliegue visual | `tortugas-ninja-caos-mutante-revitalizando-la-franquicia-a-puro-despliegue-visual` | Cine, Reseñas | Abril O´Neil, Caos Mutante, Donatello, El ascenso de las tortugas ninja, Kevin Eastman, Leonardo, Miguel Angel, nickelodeon, Peter Laird, Rafael, Seth Rogen, Splinter, Teenage Mutant Ninja Turtles, Tortugas Ninja, Tortugas Ninja Adolescentes Mutantes, Tortugas Ninja: Caos Mutante | `DONE` |
| 194 | 12879 | 2023-08-03 | Megalodon 2: El gran abismo – Escualos Gigantes vs Monstruos Marinos vs Jason Statham | `megalodon-2-el-gran-abismo-escualos-gigantes-vs-monstruos-marinos-vs-jason-statham` | Cine, Reseñas | Alerta en lo Profundo, Deep Blue Sea, godzilla vs kong, guillermo del toro, Jason Statham, Jaws, Jurassic World, Megalodón, Megalodón 2: El gran abismo, Pacific Rim, Samuel Jackson, Sharknado, steven spielberg, The Asylum, Tiburón, Titanes del Pacífico | `DONE` |
| 195 | 12906 | 2023-07-20 | Barbie: el mundo en rosa | `barbie-el-mundo-en-rosa` | Cine, Reseñas | Barbie, Christopher Nolan, Dua Lipa, Greta Gerwig, Ken, Ladybird, Little Women, margot robbie, Mattel, Ryan Gosling, Stacy Malibu, The Wolf of Wall Street, warner, west side story | `DONE` |
| 196 | 12869 | 2023-07-06 | La Noche del Demonio: La puerta roja – El final es en donde partí | `la-noche-del-demonio-la-puerta-roja-el-final-es-en-donde-parti` | Cine, Reseñas | insidious, james wan, la noche del demonio, La Noche del Demonio: La puerta roja, La puerta roja, Patrick Wilson | `DONE` |
| 197 | 12802 | 2023-05-19 | Rápidos y Furiosos X: cerquita de la meta | `rapidos-y-furiosos-x-cerquita-de-la-meta` | Cine, Reseñas | brie larson, Charlize Theron, Dominic Toretto, Helen Mirren, jason momoa, Jason Statham, john cena, Justin Lin, Louis Leterrier, María Becerra, Michelle Rodriguez, Rapidos y furiosos, Rápidos y Furiosos X, vin diesel | `DONE` |
| 198 | 12794 | 2023-05-05 | Guardianes de la Galaxia Vol. 3: Lo primero es la familia | `guardianes-de-la-galaxia-vol-3-lo-primero-es-la-familia` | Cine, Reseñas | Bradley Cooper, Chris Pratt, Chukwudi Iwuji, dave bautista, guardianes de la galaxia, Guardianes de la Galaxia Vol. 3, james gunn, Karen Gillan, Maria Bakalova, peter quill, Pom Klementieff, rocket raccoon, Sean Gunn, vin diesel, Will Poulter, Zoe Saldana | `DONE` |
| 199 | 12771 | 2023-03-23 | Winnie Pooh: Miel y Sangre – Historias de hemoglobina | `winnie-pooh-miel-y-sangre-historias-de-hemoglobina` | Cine, Reseñas | Alan Alexander Milne, Christopher Robin, cine de terror, copyright, Miel y Sangre, Rhys Frake-Waterfield, terror, Winnie Pooh | `DONE` |
| 200 | 12758 | 2023-03-23 | Asfixiados: ahogarse en un vaso de agua (importada) | `asfixiados-ahogarse-en-un-vaso-de-agua-importada` | Cine, Reseñas | Asfixiados, cine argentino, Julieta Díaz, Leonardo Sbaraglia, Marco Antonio Caponi, Natalia Oreiro, Zoe Hochbaum | `DONE` |

### Batch 20

- **Articles**: 10 | **Date Range**: 2022-07-28 → 2023-03-23 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 201 | 12762 | 2023-03-23 | John Wick 4: como los vinos, se pone mejor | `john-wick-4-como-los-vinos-se-pone-mejor` | Cine, Reseñas | accion, baba yaga, Bill Skarsgård, Chad Stahelski, Donnie Yen, High Table, John Wick, John Wick 4, Keanu Reeves, Lance Reddick, Natalia Tena | `DONE` |
| 202 | 12738 | 2023-03-17 | ¡Shazam! La furia de los dioses: lo primero es la familia | `shazam-la-furia-de-los-dioses-lo-primero-es-la-familia` | Cine, Reseñas | Billy Batson, David F. Sandberg, dc comics, dc universe, james gunn, La furia de los dioses, Mark Strong, Ray Harryhausen, Shazam, Zachary Levi, zack snyder, ¡Shazam! | `DONE` |
| 203 | 12722 | 2023-03-16 | 65: Al Borde de La Extinción – Aliens vs Dinos | `65-al-borde-de-la-extincion-aliens-vs-dinos` | Cine, Reseñas | 65: Al Borde de La Extinción, Adam Driver, aliens, Ariana Greenblatt, Bryan Woods, ciencia ficción, dinosaurios, jurassic park, Scott Beck | `DONE` |
| 204 | 12719 | 2023-03-02 | Creed III: largando las rueditas de la bicicleta | `creed-iii-largando-las-rueditas-de-la-bicicleta` | Cine, Reseñas | Adonis Creed, Creed III, Damian Anderson, Jonathan Majors, Michael B. Jordan, Rocky Balboa, Sly Stallone | `DONE` |
| 205 | 12688 | 2022-12-15 | Avatar – El camino del agua: Pitufos con snorkel | `avatar-el-camino-del-agua-pitufos-con-snorkel` | Cine, Reseñas | Avatar, Avatar - El Camino del Agua, Avatar 2, Avatar: El Camino del Agua, El Camino del Agua, James Cameron | `DONE` |
| 206 | 12611 | 2022-11-14 | 37º Festival de cine de Mar del Plata – Crónica | `37-festival-de-cine-de-mar-del-plata-cronica` | Cine, Análisis, Reseñas | 37º festival de cine de mar del plata, Algo que pasó en Año Nuevo, As bestas, cine, El último hereje, festival, festival de cine, Festival de cine de Mar del Plata, guillermo del toro, Häxan, Huesera, La hora de los brujos, Legiones, Mar del Plata, Me encontrarás en lo profundo del abismo, Pinocho, Pinocho de Guillermo del Toro, Plaga zombie, Project Wolf Hunting, The five devils, Un millón de zombies | `DONE` |
| 207 | 12591 | 2022-09-22 | No te preocupes cariño: Living la vida loca | `no-te-preocupes-carino-living-la-vida-loca` | Cine, Reseñas | Aldous Huxley, Brave New World, Chris Pine, ciencia ficcion, ciencia ficción, distopía, Dont worry darling, Florence Pugh, Harry Styles, No te preocupes cariño, Olivia Wilde | `DONE` |
| 208 | 12581 | 2022-09-15 | Bárbaro: el terror a lo desconocido | `barbaro-el-terror-a-lo-desconocido` | Cine, Reseñas | Barbarian, Bárbaro, Bill Skarsgård, cine de terror, Detroit, Georgina Campbell, Justin Long, terror, Zach Cregger | `DONE` |
| 209 | 12569 | 2022-08-19 | Dragon Ball Super: Super Hero – Un clásico que siempre vuelve | `dragon-ball-super-super-hero-un-clasico-que-siempre-vuelve` | Cine, Reseñas | akira toriyama, dragon ball, dragon ball super, Dragon Ball Super: Super Hero, gohan, goku, piccolo, piccoro, son gohan, son goku, super hero | `DONE` |
| 210 | 12557 | 2022-07-28 | DC Liga de Supermascotas: el mundo superheroíco para los y las más peques | `dc-liga-de-supermascotas-el-mundo-superheroico-para-los-y-las-mas-peques` | Cine, Reseñas | Ace, batman, DC League of Super-Pets, DC Liga de Supermascotas, Dwayne Johnson, flash, John Krasinski, Kate McKinnon, Kevin Hart, Krypto, Lois Lane, Lulu, Mascotas, superman, Supermascotas | `DONE` |

### Batch 21

- **Articles**: 10 | **Date Range**: 2022-02-10 → 2022-07-07 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 211 | 12541 | 2022-07-07 | Thor – Amor y Trueno: el cine de autor en tiempos de franquicias | `thor-amor-y-trueno-el-cine-de-autor-en-tiempos-de-franquicias` | Cine, Reseñas | Chris Hemsworth, Christian Bale, Gorr, Gorr el Carnicero de Dioses, guardianes de la galaxia, Jane Foster, Jason Aaron, Korg, Mighty Thor, Natalie Portman, Poderosa Thor, Taika Waititi, Tessa Thompson, thor, thor amor y trueno, thor love and thunder, thor ragnarok, Valquiria | `DONE` |
| 212 | 12530 | 2022-06-09 | Todo en todas partes al mismo tiempo: bancando al Multiverso desde Cemento | `todo-en-todas-partes-al-mismo-tiempo-bancando-al-multiverso-desde-cemento` | Cine, Reseñas | Dan Kwan, Daniel Scheinert, Daniels, flash, Jamie Lee Curtis, Ke Huy Quan, Michelle Yeoh, multiverso, multiversos, the flash, Todo en todas partes al mismo tiempo | `DONE` |
| 213 | 12478 | 2022-05-12 | La Medium: The Blair Witch Asian Project | `la-medium-the-blair-witch-asian-project` | Cine, Reseñas | — | `DONE` |
| 214 | 12472 | 2022-05-05 | Doctor Strange en el Multiverso de la Locura: magia y locura multiversal | `doctor-strange-en-el-multiverso-de-la-locura-magia-y-locura-multiversal` | Cine, Reseñas | Darkman, Doctor Strange, Doctor Strange en el Multiverso de la Locura, Dr. Stephen Strange, Evil Dead, Kevin Feige, marvel, marvel comics, MCU, Sam Raimi, spider-man, Tobey Maguire, Wanda Maximoff, wandavision, What if... | `DONE` |
| 215 | 12458 | 2022-04-21 | Virus:32: Una de zombies, en serio | `virus32-una-de-zombies-en-serio` | Cine, Reseñas | argentina, cine argentino, Daniel Hendler, george romero, gustavo hernandez, la casa muda, Paula Silva, Pilar García, terror, terror argentino, uruguay, virus, virus:32, zombies, zombis | `DONE` |
| 216 | 12443 | 2022-04-14 | Animales Fantásticos – Los secretos de Dumbledore: El final de un nuevo comienzo | `animales-fantasticos-los-secretos-de-dumbledore-el-final-de-un-nuevo-comienzo` | Cine, Reseñas | Albus Dumbledore, Animales Fantásticos, Credence Barebone, Eddie Redmayne, Ezra Miller, Gellert Grindelwald, Harry Potter, J. K. Rowling, Jude Law, Katherine Waterston, Los secretos de Dumbledore, Mads Mikkelsen, Newt Scamander, Tina Goldstein, Wizarding World | `DONE` |
| 217 | 12437 | 2022-03-31 | Morbius: hincarle los dientes al cringe | `morbius-hincarle-los-dientes-al-cringe` | Cine, Reseñas | blade, daniel espinosa, dracula, jared leto, marvel, marvel comics, MCU, morbius, sony, spider-man, spiderman, Tom Holland, venom | `DONE` |
| 218 | 12426 | 2022-02-23 | La llamada final: como las pesadillas, por lo soporífera | `la-llamada-final-como-las-pesadillas-por-lo-soporifera` | Cine, Reseñas | La llamada final, Lin Shaye, The Call, Tobin Bell | `DONE` |
| 219 | 12418 | 2022-02-17 | Uncharted – Fuera del mapa: Indy Jones versión PS | `uncharted-fuera-del-mapa-indy-jones-version-ps` | Cine, Reseñas | Mark Wahlberg, Nathan Drake, Ruben Fleischer, Sullivan, Sully, Tom Holland, Uncharted, Uncharted: Fuera del mapa, Victor "Sully" Sullivan | `DONE` |
| 220 | 12404 | 2022-02-10 | Muerte en el Nilo: Star System en Croma | `muerte-en-el-nilo-star-system-en-croma` | Cine, Reseñas | Agatha Christie, Hercule Poirot, Hércules Poirot, Jennifer Saunders, Kenneth Branagh, Letitia Wright, muerte en el nilo | `DONE` |

### Batch 22

- **Articles**: 10 | **Date Range**: 2021-10-28 → 2022-02-03 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 221 | 12401 | 2022-02-03 | Moonfall: la hipérbole lunar | `moonfall-la-hiperbole-lunar` | Cine, Reseñas | 2012, Halle Berry, Independence Day, John Bradley, Moonfall, Patrick Wilson, Roland Emmerich, The Day After Tomorrow | `DONE` |
| 222 | 12391 | 2022-01-20 | Boda Negra: Agua de tanga rusa | `boda-negra-agua-de-tanga-rusa` | Cine, Reseñas | baba yaga, Boda Negra, cine, cine ruso, la novia, la sirena, rusia, Svyatoslav Podgaevskiy | `DONE` |
| 223 | 12376 | 2021-12-23 | Matrix Resurrecciones: Deja Vú eterno | `matrix-resurrecciones-deja-vu-eterno` | Cine, Reseñas | Carrie-Anne Moss, John Wick, Jonathan Groff, Keanu Reeves, Lana Wachowski, Matrix Resurrecciones, Morpheus, Neal Patrick Harris, Neo, Thomas Anderson, Trinity, Yahya Abdul-Mateen II | `DONE` |
| 224 | 12367 | 2021-12-16 | Spider-Man: Sin Camino a Casa – Algo nuevo, algo azul y algo usado | `spider-man-sin-camino-a-casa-algo-nuevo-algo-azul-y-algo-usado` | Cine, Reseñas | Alfred Molina, Andrew Garfield, Benedict Cumberbatch, Dock Ock, Doctor Connors, Doctor Strange, Electro, Jamie Foxx, John Watts, Marc Webb, marvel, marvel comics, MCU, Norman Osborn, peter parker, Rhys Ifans, Sam Raimi, Sandman, Sin Camino a Casa, spider-man, Spider-Man: Sin Camino a Casa, Thomas Haden Church, Tobey Maguire, Tom Holland, William Dafoe | `DONE` |
| 225 | 12335 | 2021-12-09 | Amor sin barreras: el sentimiento nostálgico del cine | `amor-sin-barreras-el-sentimiento-nostalgico-del-cine` | Cine, Reseñas | amor sin barreras, cine, musical, musicales, steven spielberg, west side story | `DONE` |
| 226 | 12347 | 2021-11-29 | 36º Festival de cine de Mar del Plata – Recomendaciones | `36-festival-de-cine-de-mar-del-plata-recomendaciones` | Cine, Reseñas | 36º Festival de cine de Mar del Plata, Agustina San Martín, Álex de la Iglesia, Ana Katz, Bad luck banging or loony porn, Camila saldrá esta noche, Chema García Ibarra, El perro que no calla, Espíritu Sagrado, Festival de cine de Mar del Plata, Inés Barrionuevo, Las noches son de los monstruos, Matar a la Bestia, Nic Loreti, Punto Rojo, Radu Jude, recomendaciones, Sebastian Perillo, Veneciafrenia | `DONE` |
| 227 | 12323 | 2021-11-11 | La Forma del Bosque: Una fábula rural oscura | `la-forma-del-bosque-una-fabula-rural-oscura` | Cine, Reseñas | Chucho Fernandez, cine, cine argentino, Gonzalo Mellid, La Forma del Bosque, Magui Bravi, terror | `DONE` |
| 228 | 12313 | 2021-11-03 | Eternals: más grande que la vida misma | `eternals-mas-grande-que-la-vida-misma` | Cine, Reseñas | Angelina Jolie, Barry Keoghan, Brian Tyree Henry, Celestiales, Celestials, Chloé Zhao, Desviantes, Eternals, Eternos, Gemma Chan, Jack Kirby, Kit Harington, Kumail Nanjiani, Lauren Ridloff, Lia McHugh, Ma Dong-Seok, marvel, MCU, Richard Madden, Salma Hayek | `DONE` |
| 229 | 12303 | 2021-10-28 | Rock Dog – Una estrella renace: For Those About To Rock (We Salute You) | `rock-dog-una-estrella-renace-for-those-about-to-rock-we-salute-you` | Cine, Reseñas | animacion, bodi, dibujos animados, musica, rock, rock dog, rock dog una estrella renace, true blue, una estrella renace | `DONE` |
| 230 | 12290 | 2021-10-28 | Espíritus Oscuros: No quiero asustarte, pero el Coco está en la casa | `espiritus-oscuros-no-quiero-asustarte-pero-el-coco-esta-en-la-casa` | Cine, Reseñas | Espíritus Oscuros, guillermo del toro, Jeremy T. Thomas, Jesse Plemons, Keri Russell, Scott Cooper, Wendigo | `DONE` |

### Batch 23

- **Articles**: 10 | **Date Range**: 2021-08-05 → 2021-10-21 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 231 | 12280 | 2021-10-21 | Duna: Ciencia Ficción en modo especulativo | `duna-ciencia-ficcion-en-modo-especulativo` | Cine, Reseñas | Arrakis, Atreides, Bene Gesserit, Christopher Nolan, ciencia ficcion, ciencia ficción, David Lynch, Denis Villeneuve, Duna, Dune, Especia, Frank Herbert, Hans Zimmer, jason momoa, Javier Bardem, Lady Jessica Atreides, Oscar Isaac, Paul Atreides, Rebecca Ferguson, Spice, Timothée Chalamet, Zendaya | `DONE` |
| 232 | 12277 | 2021-10-16 | HISTORIA DE LO OCULTO \| Charlamos con Cristian Ponce, director de la nueva película de Netflix | `historia-de-lo-oculto-charlamos-con-cristian-ponce-director-de-la-nueva-pelicula-de-netflix` | Cine, Análisis, Entrevistas | argentina, che netflix, cine, cine argentino, cine de género, cristian jesus ponce, cristian ponce, entrevista, fantástico, h p lovecraft, hdlo, Historia de lo Oculto, kirlian, kirlian frequence, la frecuencia kirlian, lovecraft, mariana enriquez, mariana enríquez, netflix, netflix argentina, netflix latinoamerica, pelicula, pelicula argentina, pelicula completa, pelicula de terror argentina, peliculas, tangram cine, terror | `DONE` |
| 233 | 12271 | 2021-10-07 | AMOR BANDIDO \| Entrevistas a Daniel Werner, Rafael Ferro, Romina Richi y Renato Quattordio | `amor-bandido-entrevistas-a-daniel-werner-rafael-ferro-romina-richi-y-renato-quattordio` | Cine, Análisis, Entrevistas | Amor bandido, cine, cine argentino, Daniel Werner, entrevista, ferro, pelicula, pelicula completa, quattordio, rafa ferro, Rafael Ferro, Renato Quattordio, ricci, richi, romina ricci, Romina Richi, werner, werner cine, yo adolescente | `DONE` |
| 234 | 12263 | 2021-10-07 | Venom – Carnage Liberado: la diversión del todo vale | `venom-carnage-liberado-la-diversion-del-todo-vale` | Cine, Reseñas | andy serkis, carnage, carnage liberado, cletus kasady, eddie brock, marvel, MCU, sony, tom hardy, venom, venom carnage liberado, woody harrelson | `DONE` |
| 235 | 12253 | 2021-10-07 | Amor Bandido: Enamorarse de la persona equivocada puede ser doloroso | `amor-bandido-enamorarse-de-la-persona-equivocada-puede-ser-doloroso` | Cine, Reseñas | Amor bandido, Daniel Werner, erotico, Rafael Ferro, Renato Quattordio, Romina Richi, thriller | `DONE` |
| 236 | 12237 | 2021-09-30 | Nocturna: El terror a perder la identidad | `nocturna-el-terror-a-perder-la-identidad` | Cine, Análisis, Reseñas | Desirée Salgueiro, entrevista, gonzalo calzada, la plegaria del vidente, luciferina, Marilú Marini, nocturna, pelicula, pelicula de terror argentina, pepe soriano, resurrección, terror, terror argentino | `DONE` |
| 237 | 12234 | 2021-09-30 | NOCTURNA \| Entrevista a su director Gonzalo Calzada: Masterclass de cine | `nocturna-entrevista-a-su-director-gonzalo-calzada-masterclass-de-cine` | Cine, Análisis, Entrevistas | Desirée Salgueiro, entrevista, gonzalo calzada, la plegaria del vidente, luciferina, Marilú Marini, nocturna, pelicula, pelicula de terror argentina, pepe soriano, resurrección, terror, terror argentino | `DONE` |
| 238 | 12224 | 2021-09-01 | Shang-Chi y la leyenda de los diez anillos: la orientalidad al poder | `shang-chi-y-la-leyenda-de-los-diez-anillos-la-orientalidad-al-poder` | Cine, Reseñas | Awkwafina, Ben Kingsley, Benedict Wong, Diez Anillos, Iron Fist, iron man, Mandarín, Meng’er Zhang, Michelle Yeoh, Shang-Chi, Shang-Chi y la leyenda de los diez anillos, The Abomination, Tony Leung | `DONE` |
| 239 | 12195 | 2021-08-19 | Reminiscencia: la secuela profana de The Greatest Showman | `reminiscencia-la-secuela-profana-de-the-greatest-showman` | Cine, Reseñas | Hugh Jackman, Jonathan Nolan, Lisa Joy, Rebecca Ferguson, Reminiscencia, Thandiwe Newton | `DONE` |
| 240 | 12180 | 2021-08-05 | El Escuadrón Suicida: El reino de los cielos será para los descarriados | `el-escuadron-suicida-el-reino-de-los-cielos-sera-para-los-descarriados` | Cine, Reseñas | Blackguard, Bloodsport, Capitán Bumerang, Cazador de Ratas 2, Daniel Melchior, David Dastmalchian, escuadron suicida, Guardians of the Galaxy, harley quinn, Idris Elba, Jabalina, james gunn, Joel Kinnaman, john cena, margot robbie, Pacificador, Peter Capaldi, Rey Tiburón, Savant, suicide squad, Sylvester Stallone, Viola Davis | `DONE` |

### Batch 24

- **Articles**: 10 | **Date Range**: 2021-03-25 → 2021-08-05 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 241 | 12136 | 2021-08-05 | La Funeraria: los fantasmas están de fiesta | `la-funeraria-los-fantasmas-estan-de-fiesta` | Cine, Reseñas | cine argentino, la funeraria, Mauro Iván Ojeda, terror | `DONE` |
| 242 | 12160 | 2021-07-15 | Space Jam – Una Nueva Era: Midiendo quien la tiene más larga (la lista de propiedades) | `space-jam-una-nueva-era-midiendo-quien-la-tiene-mas-larga-la-lista-de-propiedades` | Cine, Reseñas | bugs bunny, habo max, lebron james, looney tunes, michael jordan, space jam, space jam 2, space jam una nueva era, una nueva era, warner, warner bros | `DONE` |
| 243 | 12147 | 2021-07-07 | Black Widow: El MCU se encuentra con M:I | `black-widow-el-mcu-se-encuentra-con-mi` | Cine, Reseñas | black widow, Cate Shortland, David Harbour, Florence Pugh, marvel, marvel comics, MCU, Natasha Romanoff, Rachel Weisz, Red Guardian, Scarlett Johansson, Taskmaster, Yelena Belova | `DONE` |
| 244 | 12127 | 2021-06-24 | Rápidos y furiosos 9: Lo primero es la familia | `rapidos-y-furiosos-9-lo-primero-es-la-familia` | Cine, Reseñas | Charlize Theron, Dwayne Johnson, f9, Helen Mirren, john cena, Michelle Rodriguez, Rápidos y furiosos, rapidos y furiosos 9, the fast saga, Tyrese Gibson, vin diesel | `DONE` |
| 245 | 12106 | 2021-06-10 | El Protector – The Marksman: la deuda saldada | `el-protector-the-marksman-la-deuda-saldada` | Cine, Reseñas | el protector, liam neeson, Robert Lorenz, the marksman | `DONE` |
| 246 | 11714 | 2021-04-14 | Mortal Kombat: una Fatality para las nuevas generaciones | `mortal-kombat-una-fatality-para-las-nuevas-generaciones` | Cine, Reseñas | Cole Young, Jax, kano, Lord Raiden, Mortal Kombat, Mundo Exterior, Scorpion, Shang Tsung, Simon McQuoid, Sonya Blade, Sub-Zero | `DONE` |
| 247 | 11665 | 2021-04-14 | Nomadland: la vida en los márgenes | `nomadland-la-vida-en-los-margenes` | Cine, Reseñas | Chloé Zhao, Frances McDormand, Nomadland | `DONE` |
| 248 | 2578 | 2021-03-31 | Caos: El inicio – El ruido del patriarcado | `caos-el-inicio-el-ruido-del-patriarcado` | Cine, Reseñas | Caos: El inicio, Charlie Kaufman, Daisy Ridley, Doug Liman, Mads Mikkelsen, Patrick Ness, Robert Zemeckis, Tom Holland, Young Adult | `DONE` |
| 249 | 2561 | 2021-03-25 | Godzilla vs Kong: trae Caladryl, porque se recontra picó… | `godzilla-vs-kong-trae-caladryl-porque-se-recontra-pico` | Cine, Reseñas | Adam Wingard, godzilla, godzilla vs kong, kong, Millie Bobby Brown, monsterverse | `DONE` |
| 250 | 2552 | 2021-03-25 | Los intrusos: lo primero es la familia | `los-intrusos-lo-primero-es-la-familia` | Cine, Reseñas | doctor who, game of thrones, Julius Berg, los intrusos, Maisie Williams, Radagast, Sylvester McCoy, The Hobbit, the owners | `DONE` |

### Batch 25

- **Articles**: 10 | **Date Range**: 2020-11-27 → 2021-03-18 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 251 | 2543 | 2021-03-18 | Zack Snyder´s Justice League: SnyderVision | `zack-snyders-justice-league-snydervision` | Cine, Análisis, Reseñas | aquaman, batman, ben affleck, Cyborg, darkseid, desaad, flash, gal gadot, henry cavill, jason momoa, justice league, liga de la justicia, steppenwolf, superman, wonder woman, zack snyder | `DONE` |
| 252 | 2534 | 2021-03-18 | Mujer Maravilla 1984: Wonder XXL | `mujer-maravilla-1984-wonder-xxl` | Cine, Reseñas | barbara minerva, cheetah, comic, comics, gal gadot, max lord, mujer maravilla, mujer maravilla 194, patty jenkins, superheroes, wonder woman, wonder woman 84 | `DONE` |
| 253 | 2525 | 2021-03-12 | Tom y Jerry: nostalgia en tiempos de COVID-19 | `tom-y-jerry-nostalgia-en-tiempos-de-covid-19` | Cine, Reseñas | animacion, dibujos animados, nostalgia, tim story, tom y jerry | `DONE` |
| 254 | 2506 | 2021-03-12 | La Noche Mágica: risa, sangre, asesinatos, baile y Papá Noel | `la-noche-magica-risa-sangre-asesinatos-baile-y-papa-noel` | Cine, Reseñas | cine argentino, gaston portal, la noche magica | `DONE` |
| 255 | 2515 | 2021-03-11 | Akelarre: toda bruja es política | `akelarre-toda-bruja-es-politica` | Cine, Reseñas | akelarre, Daniel Fanego, españa, Pablo Agüero | `DONE` |
| 256 | 2497 | 2021-03-11 | La Leyenda de La Viuda: El Proyecto de la Bruja Blair rusa | `la-leyenda-de-la-viuda-el-proyecto-de-la-bruja-blair-rusa` | Cine, Reseñas | Ivan Minin, la leyenda de la viuda, la viuda, rusia, terror, The Blair Witch Project | `DONE` |
| 257 | 2488 | 2021-01-21 | Invasión: el fin de los tiempos, sci-fi del otro lado del mundo occidental | `invasion-el-fin-de-los-tiempos-sci-fi-del-otro-lado-del-mundo-occidental` | Cine, Análisis, Reseñas | Fedor Bondarchuk, Invasión: el fin de los tiempos, Vtorzhenie | `DONE` |
| 258 | 2482 | 2020-11-29 | 35º Festival de cine de Mar del Plata – Shiva Baby | `35o-festival-de-cine-de-mar-del-plata-shiva-baby` | Cine, Análisis, Reseñas | Emma Seligman, festival, festival de cine, Festival de cine de Mar del Plata, Mar del Plata, Shiva Baby | `DONE` |
| 259 | 2474 | 2020-11-28 | 35º Festival de cine de Mar del Plata – Meander | `35o-festival-de-cine-de-mar-del-plata-meander` | Cine, Análisis, Reseñas | festival, festival de cine, Festival de cine de Mar del Plata, Mar del Plata, Mathieu Turi, Meander | `DONE` |
| 260 | 2467 | 2020-11-27 | 35º Festival de cine de Mar del Plata – Inmortal | `35o-festival-de-cine-de-mar-del-plata-inmortal` | Cine, Análisis, Reseñas | Fernando Spiner, festival, festival de cine, Festival de cine de Mar del Plata, Immortal, Inmortal, Mar del Plata | `DONE` |

### Batch 26

- **Articles**: 10 | **Date Range**: 2020-06-28 → 2020-11-26 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 261 | 2459 | 2020-11-26 | 35º Festival de cine de Mar del Plata – Lúa Vermella (Red Moon Tide) | `35o-festival-de-cine-de-mar-del-plata-lua-vermella-red-moon-tide` | Cine, Análisis, Reseñas | festival, festival de cine, Festival de cine de Mar del Plata, Lois Patiño, Lúa Vermella, Mar del Plata, Red Moon Tide | `DONE` |
| 262 | 2449 | 2020-11-25 | 35º Festival de cine de Mar del Plata – Come True | `35o-festival-de-cine-de-mar-del-plata-come-true` | Cine, Análisis, Reseñas | Anthony Scott Burns, Come True, festival de cine, Festival de cine de Mar del Plata, Mar del Plata | `DONE` |
| 263 | 2438 | 2020-11-23 | 35º Festival de cine de Mar del Plata – Historia de lo Oculto | `35o-festival-de-cine-de-mar-del-plata-historia-de-lo-oculto` | Cine, Análisis, Reseñas | cristian ponce, festival de cine, Festival de cine de Mar del Plata, Historia de lo Oculto, Mar del Plata | `DONE` |
| 264 | 2429 | 2020-11-22 | 35º Festival de cine de Mar del Plata – Teddy | `35o-festival-de-cine-de-mar-del-plata-teddy` | Cine, Análisis, Reseñas | festival de cine, Festival de cine de Mar del Plata, Ludovic Boukherma, Mar del Plata, Teddy | `DONE` |
| 265 | 2419 | 2020-11-22 | 35º Festival de cine de Mar del Plata – Al morir la matineé (Red Screening) | `35o-festival-de-cine-de-mar-del-plata-al-morir-la-matinee-red-screening` | Cine, Análisis, Reseñas | Al morir la matineé, Festival de cine de Mar del Plata, Mar del Plata, Maximiliano Contenti, Red Screening | `DONE` |
| 266 | 2407 | 2020-10-02 | Los que vuelven: Todo cine es político | `los-que-vuelven-todo-cine-es-politico` | Cine, Análisis, Reseñas | cine, cine argentino, cine argentino independiente, la vuelta del malon, laura casabe, los que vuelven, Tamae Garateguy, zombies | `DONE` |
| 267 | 2342 | 2020-08-12 | Una chica invisible: un mundo mágico para gente regular | `una-chica-invisible-un-mundo-magico-para-gente-regular` | Cine, Análisis, Reseñas | Andrea Carballo, Francisco Bendomir, Javier de Pietro, Lola Ahumada, Pablo Greco, Una Chica Invisible | `DONE` |
| 268 | 2375 | 2020-07-25 | The Prophecy Saga: Christopher Walken contra los ángeles | `the-prophecy-saga-christopher-walken-contra-los-angeles` | Cine, Análisis, Reseñas | — | `DONE` |
| 269 | 2363 | 2020-07-12 | STARSHIP TROOPERS: aliens, fascismo, 1 LIBRO, 6 PELÍCULAS y 1 SERIE ANIMADA | `starship-troopers-aliens-fascismo-1-libro-6-peliculas-y-1-serie-animada` | Cine, Análisis, Reseñas | — | `DONE` |
| 270 | 2355 | 2020-06-28 | La Saga de RIDDICK: ciencia ficción, aventura, religión y un gran proyecto TRANSMEDIA | `la-saga-de-riddick-ciencia-ficcion-aventura-religion-y-un-gran-proyecto-transmedia` | Cine, Análisis, Reseñas | — | `DONE` |

### Batch 27

- **Articles**: 10 | **Date Range**: 2020-03-07 → 2020-05-06 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 271 | 2258 | 2020-05-06 | Devoto – La invasión silenciosa: lo ridículo de lo foráneo | `devoto-la-invasion-silenciosa-lo-ridiculo-de-lo-foraneo` | Cine, Análisis, Reseñas | devoto, diego cremonesi, la invasion silenciosa, Martín Basterretche | `DONE` |
| 272 | 2248 | 2020-05-05 | Las Furias: Romeo, Julieta y una bruja, bailan con la muerte | `las-furias-romeo-julieta-y-una-bruja-bailan-con-la-muerte` | Cine, Análisis, Reseñas | Daniel Araóz, Guadalupe Docampo, Las Furias, Nicolás Goldschmidt, Tamae Garateguy | `DONE` |
| 273 | 2173 | 2020-04-21 | Tóxico: el oráculo audiovisual | `toxico-el-oraculo-audiovisual` | Cine, Análisis, Reseñas | — | `DONE` |
| 274 | 2244 | 2020-04-18 | Perdida, Pecados Capitales y Zodíaco: Tres grandes opciones para ver en Netflix | `perdida-pecados-capitales-y-zodiaco-tres-grandes-opciones-para-ver-en-netflix` | Cine, Análisis, Reseñas | — | `DONE` |
| 275 | 2236 | 2020-04-08 | Tres reseñas de Mundos Extraños: Mars Attacks!, Vivarium y Westworld | `tres-resenas-de-mundos-extranos-mars-attacks-vivarium-y-westworld` | Cine, Análisis, Reseñas | — | `DONE` |
| 276 | 2228 | 2020-03-29 | ¿Es Daniel Radcliffe mejor actor que Rupert Grint y Emma Watson? | `es-daniel-radcliffe-mejor-actor-que-rupert-grint-y-emma-watson` | Cine, Análisis, Reseñas | — | `DONE` |
| 277 | 2220 | 2020-03-22 | Video Reseña Clásicos: Galaxy Quest / Mystery Men | `video-resena-clasicos-galaxy-quest-mystery-men` | Cine, Análisis, Reseñas | — | `DONE` |
| 278 | 2212 | 2020-03-14 | Video Reseña: 3 propuestas de Netflix para ver en cuarentena | `video-resena-3-propuestas-de-netflix-para-ver-en-cuarentena` | Cine, Análisis, Reseñas | — | `DONE` |
| 279 | 2167 | 2020-03-11 | Grandes Espías: mil intentos y un mal invento | `grandes-espias-mil-intentos-y-un-mal-invento` | Cine, Reseñas | cine, dave bautista, grandes espias, guardianes de la galaxia, james gunn | `DONE` |
| 280 | 2204 | 2020-03-07 | Video Reseña: Unidos | `video-resena-unidos` | Cine, Análisis, Animación, Reseñas | — | `DONE` |

### Batch 28

- **Articles**: 10 | **Date Range**: 2020-01-24 → 2020-03-04 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 281 | 2158 | 2020-03-04 | Unidos: lo primero es la familia, ensamblada | `unidos-lo-primero-es-la-familia` | Cine, Reseñas | animacion, pixar, unidos | `DONE` |
| 282 | 2192 | 2020-02-29 | Video Reseña: El hombre invisible | `video-resena-el-hombre-invisible` | Cine, Análisis, Reseñas | — | `DONE` |
| 283 | 2138 | 2020-02-27 | El llamado salvaje: cine shampoo de alto presupuesto | `el-llamado-salvaje-cine-shampoo-de-alto-presupuesto` | Cine, Reseñas | chris sanders, el llamado salvaje, harrison ford, the call of the wild | `DONE` |
| 284 | 2184 | 2020-02-22 | Video Reseña: Sonic – La película | `video-resena-sonic-la-pelicula` | Cine, Análisis, Animación, Reseñas | — | `DONE` |
| 285 | 2088 | 2020-02-19 | Amenaza en lo profundo: Alien meets AVP2 | `amenaza-en-lo-profundo-alien-meets-avp2` | Cine, Reseñas | amenaza en lo profundo, Jessica Henwick, kirsten stewart, T.J. Miller, the meg, underwater, Vincent Cassel, William Eubank | `DONE` |
| 286 | 2080 | 2020-02-19 | Gretel & Hansel: un cuento de hadas en Dagobah | `gretel-hansel-un-cuento-de-hadas-en-dagobah` | Cine, Reseñas | — | `DONE` |
| 287 | 2120 | 2020-02-15 | Video Reseña: Aves de Presa y la fantabulosa emancipación de una Harley Quinn | `video-resena-aves-de-presa-y-la-fantabulosa-emancipacion-de-una-harley-quinn` | Cine, Reseñas | aves de presa, cine, dc, dc comics, harley quinn, video reseña | `DONE` |
| 288 | 2113 | 2020-02-01 | Video Reseña: 1917 | `video-resena-1917` | Cine, Reseñas | 1917, belico, cine, guerra, sam mendes, video reseña | `DONE` |
| 289 | 2072 | 2020-01-29 | Espías a escondidas: soy Bond, Creativo Bond | `espias-a-escondidas-soy-bond-creativo-bond` | Cine, Reseñas | — | `DONE` |
| 290 | 2107 | 2020-01-24 | Video Reseña: Parasite | `video-resena-parasite` | Cine, Reseñas | cine, corea, corea del sur, parasite, video reseña | `DONE` |

### Batch 29

- **Articles**: 10 | **Date Range**: 2019-11-07 → 2020-01-20 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 291 | 2064 | 2020-01-20 | La posesión de Mary: cuando lo efectista no es efectivo | `la-posesion-de-mary-cuando-lo-efectista-no-es-efectivo` | Cine, Análisis, Reseñas | cine, gary oldman, la posesion de mary, mary | `DONE` |
| 292 | 2052 | 2020-01-20 | Parasite: el cine como entretenimiento y denuncia | `parasite-el-cine-como-entretenimiento-y-denuncia` | Cine, Análisis, Reseñas | bong joon ho, cine, movies, oscars, parasite | `DONE` |
| 293 | 2103 | 2020-01-18 | Video Reseña: La hora de tu muerte (Countdown) | `video-resena-la-hora-de-tu-muerte-countdown` | Cine, Reseñas | countdown, horror, la hor de tu muerte, terror, video reseña | `DONE` |
| 294 | 2099 | 2020-01-10 | Video Reseña: El aro – Capítulo final | `video-resena-el-aro-capitulo-final` | Cine, Reseñas | capitulo final, el aro, horror, terror, video reseña | `DONE` |
| 295 | 1918 | 2020-01-02 | Frozen 2: la búsqueda del pasado | `frozen-2-la-busqueda-del-pasado` | Cine, Animación, Reseñas | anna, elsa, frozen, frozen 2, into the unknow, kristoff, olaf | `DONE` |
| 296 | 1819 | 2019-12-19 | Star Wars: El Ascenso de Skywalker – El fin de una era | `star-wars-el-ascenso-de-skywalker-el-fin-de-una-era` | Cine, Análisis, Reseñas | — | `DONE` |
| 297 | 1809 | 2019-12-12 | Entre Navajas y Secretos: Todo queda en familia | `entre-navajas-y-secretos-todo-queda-en-familia` | Cine, Análisis, Reseñas | — | `DONE` |
| 298 | 1934 | 2019-11-15 | Video-Reseña: Contra lo imposible | `video-resena-contra-lo-imposible` | Cine, Reseñas | contra lo imposible, ford vs ferrari | `DONE` |
| 299 | 1780 | 2019-11-07 | Midsommar: la grieta del terror | `midsommar-la-grieta-del-terror` | Cine, Reseñas | — | `DONE` |
| 300 | 1800 | 2019-11-07 | Piedra papel y tijera: entrevistas exclusivas | `piedra-papel-y-tijera-entrevistas-exclusivas` | Entrevistas, Cine | — | `DONE` |

### Batch 30

- **Articles**: 10 | **Date Range**: 2019-08-23 → 2019-11-07 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 301 | 1772 | 2019-11-07 | Piedra, papel y tijera: lo primero es la familia | `piedra-papel-y-tijera-lo-primero-es-la-familia` | Cine, Reseñas | — | `DONE` |
| 302 | 1761 | 2019-10-31 | Crímenes Imposibles: el difícil arte de atraer público argentino al género | `crimenes-imposibles-el-dificil-arte-de-atraer-publico-argentino-al-genero` | Cine, Reseñas | — | `DONE` |
| 303 | 1796 | 2019-10-31 | Crimenes Imposibles: Entrevistas exclusivas | `crimenes-imposibles-entrevistas-exclusivas` | Entrevistas, Cine | — | `DONE` |
| 304 | 1747 | 2019-10-11 | Video-Reseña: Midsommar | `video-resena-midsommar` | Cine, Análisis, Reseñas | — | `DONE` |
| 305 | 1740 | 2019-10-03 | Punto Muerto: Entrevisto a Osmar Nuñez, su protagonista | `punto-muerto-entrevisto-a-osmar-nunez-su-protagonista` | Cine, Entrevistas | — | `DONE` |
| 306 | 1679 | 2019-10-02 | Guasón: yo siempre amé tu locura… | `guason-yo-siempre-ame-tu-locura` | Cine, Análisis, Reseñas | — | `DONE` |
| 307 | 1625 | 2019-09-12 | Yesterday: abran paso que llegan los reyes | `yesterday-abran-paso-que-llegan-los-reyes` | Cine, Reseñas | danny boyle, richard curtis, the beatles, yesterday | `DONE` |
| 308 | 1611 | 2019-09-10 | Presidente Bajo Fuego: oldie but goldie, o cuando los viejitos toman el poder | `presidente-bajo-fuego-oldie-but-goldie-o-cuando-los-viejitos-toman-el-poder` | Cine, Reseñas | presidente bajo fuego | `DONE` |
| 309 | 1593 | 2019-08-27 | Bruja: el gran problema de hacer verosímil la fantasía en Argentina | `bruja-el-gran-problema-de-hacer-verosimil-la-fantasia-en-argentina` | Cine, Reseñas | — | `DONE` |
| 310 | 1567 | 2019-08-23 | Había una vez en Hollywood: amor por la edad dorada del cine | `habia-una-vez-en-hollywood-amor-por-la-edad-dorada-del-cine` | Cine, Reseñas | brad pitt, habia una vez en hollywood, leonardo dicaprio, margot robbie, once upon a time in hollywood, quentin tarantino, tarantino | `DONE` |

### Batch 31

- **Articles**: 10 | **Date Range**: 2019-03-04 → 2019-08-01 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 311 | 1518 | 2019-08-01 | Rápidos y furiosos – Hobbs & Shaw: La (nueva) familia está primero | `rapidos-y-furiosos-hobbs-shaw-la-nueva-familia-esta-primero` | Cine, Reseñas | Dwayne Johnson, Hobbs & Shaw, Jason Statham, Rapidos y furiosos | `DONE` |
| 312 | 1511 | 2019-07-17 | El Rey León: el rugir de un clásico | `el-rey-leon-el-rugir-de-un-clasico` | Cine, Reseñas | cine, disney, mufasa, nala, pumba, pumbaa, rey leon, scar, simba, timon, zazu | `DONE` |
| 313 | 1487 | 2019-06-19 | Toy Story 4: El epílogo bellamente inesperado (SIN SPOILERS) | `toy-story-4-el-epilogo-bellamente-inesperado-sin-spoilers` | Cine, Reseñas | buzz lightyear, pixar, toy story, toy story 4, Woody | `DONE` |
| 314 | 1457 | 2019-05-30 | Ma, «hola amigos del feis, vengan que la pile está buenísima» | `ma-hola-amigos-del-feis-vengan-que-la-pile-esta-buenisima` | Cine, Reseñas | ma, octavia spencer | `DONE` |
| 315 | 1450 | 2019-05-30 | Godzilla 2: El Rey de los Monstruos, es un monstruo grande y spinoffea fuerte | `godzilla-2-el-rey-de-los-monstruos-es-un-monstruo-grande-y-spinoffea-fuerte` | Cine, Reseñas | ghidorah, godzilla, kaiju, kaijus, kong, mothra, rodan | `DONE` |
| 316 | 1376 | 2019-05-22 | John Wick 3: Parabellum, te mata cinco veces antes que toques el suelo | `john-wick-3-parabellum-te-mata-cinco-veces-antes-que-toques-el-suelo` | Cine, Reseñas | Cecep Arif Rahman, Chad Stahelski, Halle Berry, Ian MacShane, John Wick 3: Parabellum, John Wick. Parabellum, Keanu Reeves, Lance Reddick, Laurence Fishburne, Mark Dacascos, Yayan Ruhian | `DONE` |
| 317 | 1358 | 2019-05-09 | Muere, Monstruo, Muere: terror mendocino de exportación | `muere-monstruo-muere-terror-mendocino-de-exportacion` | Cine, Reseñas | alejandro fadel, el estudiante, julian apezteguia, la cordillera, la union de los rios, los salvajes, muere monstruo muere, santiago mitre | `DONE` |
| 318 | 1353 | 2019-05-08 | Entrevista a Alejandro Fadel – Muere Monstruo Muere | `entrevista-a-alejandro-fadel-muere-monstruo-muere` | Cine, Entrevistas | alejandro fadel, cine, cine argentino, horror, mendoza, muere monstruo muere, terror | `DONE` |
| 319 | 1307 | 2019-03-17 | Entrevista a Javier Diment, director del documental «La Feliz: Continuidades de la violencia» | `entrevista-a-javier-diment-director-del-documental-la-feliz-continuidades-de-la-violencia` | Análisis, Cine, Entrevistas | argentina, cine, cine argentino, cine independiente, cines, diment, entrevista, entrevistas, independiente, javier diment, película, peliculas, valentin javier diment | `DONE` |
| 320 | 1278 | 2019-03-04 | Entrevista a Matías Rispau y Penny Lane – Director y Productora de «Blanco o Negro» | `entrevista-a-matias-rispau-y-penny-lane-director-y-productora-de-blanco-o-negro` | Cine, Entrevistas | accion, bama, blanco o negro, cine, cine argentino, cine argentino independiente, entrevista, entrevistas, independiente, matias rispau, movie, movies, película, peliculas, penny lane, policial, thriller | `DONE` |

### Batch 32

- **Articles**: 9 | **Date Range**: 2018-03-01 → 2019-02-21 | **Status**: `DONE` | **Review / Build Verification**: `VERIFIED`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 321 | 1223 | 2019-02-21 | Obsesión: mirá como nos shipearon a McConaughey y Hathaway | `obsesion-mira-como-nos-shipearon-a-mcconaughey-y-hathaway` | Cine, Reseñas | Anne Hathaway, Diane Lane, Jason Clarke, Matthew McConaughey, movie, movies, obsesion, película, peliculas, reseña, reseñas, review, reviews, serenity, Steven Knight | `DONE` |
| 322 | 1199 | 2019-02-19 | Venganza: queremos tanto a Liam Neeson… | `venganza-queremos-tanto-a-liam-neeson` | Cine, Reseñas | cine, cold pursuit, Hans Petter Moland, liam neeson, movie, movies, película, peliculas, reseña, reseñas. review, reviews, venganza | `DONE` |
| 323 | 1191 | 2019-02-14 | Green Book: otro de los grandes personajes de Viggo | `green-book-otro-de-los-grandes-personajes-de-viggo` | Cine, Reseñas | cine, green book, Mahershala Ali, peter farrelly, reseña, viggo mortensen | `DONE` |
| 324 | 1147 | 2019-02-13 | Anna and the Apocalypse: Zombies, sangre, navidad… en clave musical | `anna-and-the-apocalypse-zombies-sangre-navidad-en-clave-musical` | Cine, Reseñas | Alan McDonald, anna and the apocalypse, Ben Wiggins, Christopher Leveaux, ella hunt, gore, horror, John McPhail, Malcolm Cumming, Marli, movie, movies, music, musical, Paul Kaye, Ryan McHenry, Sarah Swire, Siu, songs, zombies | `DONE` |
| 325 | 1120 | 2019-02-05 | How to Train your Dragon: The Hidden World (2019) – Fin de viaje | `how-to-train-your-dragon-the-hidden-world-2019-fin-de-viaje` | Animación, Cine, Reseñas | Berk, Cate Blanchett, Chimuelo, Cressida Cowell, Dreamworks, Gerard Butler, Grimmel, Hiccup, Hipo, How to Train your Dragon, How to Train your Dragon: The Hidden World, Jay Baruchel, Rudyard Kipling, Stoick, Toothless, Valka | `DONE` |
| 326 | 1116 | 2019-01-31 | El peso del legado: Suspiria (2018), de Luca Guadagnino | `el-peso-del-legado-suspiria-2018-de-luca-guadagnino` | Cine, Reseñas | cine, Dakota Johnson, Dario Argento, Luca Guadgnino, movies, reseña, review, Suspiria, Tilda Swinton | `DONE` |
| 327 | 815 | 2018-07-30 | «El Ángel», el morbo como forma de consumir el mundo | `el-angel-el-morbo-como-forma-de-consumir-el-mundo` | Cine, Reseñas | análisis, Carlos Robledo Puch, Cecilia Roth, Chino Darín, cine, Daniel Fanego, el angel, Lorenzo Ferro, Luis Ortega, Mercedes Morán, Peter Lanzani, reseña | `DONE` |
| 328 | 791 | 2018-06-05 | «El legado del diablo»: el terror y los problemas de la post-modernidad | `el-legado-del-diablo-el-terror-y-los-problemas-de-la-post-modernidad` | Análisis, Cine, Reseñas | a24, alex wolff, análisis, ann dowd, bloomhouse, El legado del diablo, gabriel byrne, hereditary, milly shapiro, película, reseña, terror, toni collete | `DONE` |
| 329 | 385 | 2018-03-01 | «The Man from Earth», el contenido por sobre la forma | `the-man-from-earth-el-contenido-por-sobre-la-forma` | Cine, Reseñas | Body of Evidence, Candyman, Casino, ciencia ficcion, cine, Darío Sztajnszrajber, David Lee Smith, filosofía, Final Destination, Jerome Bixby, John Billingsley, John Oldman, Night of the Living Dead, Office Space, reseña, Richard Riehle, Richard Schenkman, Star Trek: Enterprise, The Man from Earth, Tony Todd | `DONE` |

### Batch 33

- **Articles**: 6 | **Date Range**: 2026-10-16 → 2026-11-23 | **Status**: `DONE` | **Review / Build Verification**: `PENDING_BUILD_CHECK`

| # | WP ID | Date | Title | Slug | WP Categories | WP Tags | Status |
| ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 330 | 15517 | 2026-11-23 | Los juegos del hambre: Amanecer en la cosecha – Pasado que duele | `los-juegos-del-hambre-amanecer-en-la-cosecha` | Cine, Reseñas | Ben Wang, Elle Fanning, Francis Lawrence, glenn close, Jennifer Lawrence, Jesse Plemons, Joseph Zada, Josh Hutcherson, Kelvin Harrison Jr., Kieran Culkin, Los juegos del hambre, Los juegos del hambre: Amanecer en la cosecha, Maya Hawke, Mckenna Grace, Ralph Fiennes, The Hunger Games, The Hunger Games: Sunrise on the Reaping, Whitney Peak, woody harrelson | `DONE` |
| 331 | 15512 | 2026-11-17 | Yo soy Rocky: el peso de seguir los sueños | `yo-soy-rocky-stallone-farelly-ippolito` | Cine, Reseñas | AnnaSophia Robb, Anthony Ippolito, Erik Palladino, I play Rocky, Jay Duplass, Kiki Seto, Matt Dillon, peter farrelly, PJ Byrne, Robert Morgan, Rocky, Rocky Balboa, Stephan James, Sylvester Stallone, Toby Kebbell, Tracy Letts, Yo soy Rocky | `DONE` |
| 332 | 15499 | 2026-11-06 | Godzilla Minus Zero: lucha de gigantes | `godzilla-minus-zero-kaijus-takashi-yamazaki` | Cine, Reseñas | godzilla, Godzilla Minus Zero, kaijus, Takashi Yamazaki | `DONE` |
| 333 | 15495 | 2026-10-28 | Clayface: terror superheroíco | `clayface-terror-dc-comics-batman-rhys-harries` | Cine, Reseñas | Clayface, David Dencik, dc, dc comic, dc comics, Eddie Marsan, james gunn, James Watkins, Joshua James, Max Minghella, mike flanagan, Nancy Carroll, Naomi Ackie, superheroes, terror, Tom Rhys Harries | `DONE` |
| 334 | 15492 | 2026-10-21 | Quiero tu sexo: juego de roles | `quiero-tu-sexo-wilde-hoffman-araki` | Cine, Reseñas | Cooper Hoffman, Gregg Araki, I want your sex, Olivia Wilde, Quiero tu sexo | `DONE` |
| 335 | 15489 | 2026-10-16 | Street Fighter: Sin miedo al ridículo | `street-fighter-noah-centineo-capcom` | Cine, Reseñas | Alexander Volkanovski, Andrew Koji, Andrew Schulz, Callina Liang, capcom, Cody Rhodes, Curtis “50 Cent” Jackson, David Dastmalchian, Eric André, Hirooki Goto, jason momoa, Joe "Roman Reigns" Anoai, Kitao Sakurai, Noah Centineo, Olivier Richters, Orville Peck, Rayna Vallandingham, street fighter, videojuegos, Vidyut Jammwal | `DONE` |
