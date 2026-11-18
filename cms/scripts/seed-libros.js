'use strict';

const { createStrapi, compileStrapi } = require('@strapi/strapi');

async function ensureCategory(strapi, catData) {
  let cat = await strapi.documents('api::category.category').findFirst({
    filters: { slug: catData.slug },
  });

  if (!cat) {
    console.log(`Creating category "${catData.name}" (${catData.slug})...`);
    cat = await strapi.documents('api::category.category').create({
      data: catData,
    });
    console.log(`Created category: ${cat.name} (${cat.slug}) [docId: ${cat.documentId}]`);
  } else {
    console.log(`Found category: ${cat.name} (${cat.slug}) [docId: ${cat.documentId}]`);
    if (catData.description && cat.description !== catData.description) {
      await strapi.documents('api::category.category').update({
        documentId: cat.documentId,
        data: { description: catData.description },
      });
    }
  }

  return cat;
}

async function ensureAuthor(strapi) {
  let author = await strapi.documents('api::author.author').findFirst({
    filters: { name: 'Elian Aguilar' },
  });

  if (!author) {
    author = await strapi.documents('api::author.author').create({
      data: {
        name: 'Elian Aguilar',
        email: 'elian_aguilar@yahoo.com',
        synopsis:
          'Escritor, cineasta, fanático de los comics, las peliculas y las series. Geek desde temprana edad.',
      },
    });
  }

  return author;
}

const bookArticles = [
  {
    title: 'Cine Superheroico: Adaptación de Cómics Americanos',
    slug: 'cine-superheroico-adaptacion-de-comics-americanos',
    description:
      'Ensayo y análisis exhaustivo sobre el traslado de las viñetas a la pantalla grande. Evolución estética, historia y contexto de las adaptaciones de Marvel, DC y editoriales independientes. Fan Ediciones (2011).',
    categorySlugs: ['libros', 'comics', 'cine'],
    publishedAt: '2011-09-01T12:00:00.000Z',
    blocks: [
      {
        __component: 'shared.rich-text',
        body: '## De la viñeta a la pantalla: La consagración del cine superheroico\n\nPublicado en 2011 por **Fan Ediciones**, *Cine Superheroico: Adaptación de Cómics Americanos* propone un recorrido minucioso y apasionado por las mutaciones narrativas, industriales y visuales que experimentó el cómic estadounidense en su paso al medio audiovisual.\n\nEl libro indaga desde los primeros seriales de la era dorada hasta la consolidación del Universo Cinematográfico de Marvel y la impronta autoral de Christopher Nolan en la trilogía de *The Dark Knight*. Se analiza cómo directores visionarios como Richard Donner, Tim Burton y Sam Raimi lograron legitimar una mitología popular que durante décadas fue relegada a los márgenes culturales.',
      },
      {
        __component: 'shared.quote',
        title: 'Cine Superheroico (2011)',
        body: 'El superhéroe en el cine no es una moda pasajera, sino el mito fundacional del siglo XXI encontrando su lenguaje definitivo a 24 cuadros por segundo.',
      },
      {
        __component: 'shared.rich-text',
        body: '### Contenido y estructura de la obra\n\n- **Capítulo 1**: Las raíces seriales y el nacimiento de Superman en celuloide.\n- **Capítulo 2**: Tim Burton, el expresionismo gótico y el fenómeno Batman de 1989.\n- **Capítulo 3**: La revolución digital de principios de los 2000: *X-Men* y *Spider-Man*.\n- **Capítulo 4**: El auge de las editoriales independientes: Dark Horse, Image y el cine de autor pulp.\n- **Capítulo 5**: Conclusiones sobre la transmedialidad y el futuro del género.',
      },
    ],
  },
  {
    title: 'Buenos Aires Rojo Sangre: 20 años de cine, hemoglobina y autogestión',
    slug: 'buenos-aires-rojo-sangre-20-anos-de-cine-hemoglobina-y-autogestion',
    description:
      'Obra coral y conmemorativa por los 20 años del emblemático festival de cine fantástico BARS, con crónicas, anécdotas y memorias de realizadores y organizadores. Ediciones BARS (2019).',
    categorySlugs: ['libros', 'cine'],
    publishedAt: '2019-10-31T12:00:00.000Z',
    blocks: [
      {
        __component: 'shared.rich-text',
        body: '## Dos décadas de resistencia fantástica e independiente\n\nEn 2019, con motivo de cumplirse 20 ediciones ininterrumpidas del **Buenos Aires Rojo Sangre (BARS)** —el festival de cine de género fantástico, terror y bizarro más antiguo de Latinoamérica—, se publicó este volumen conmemorativo a través de **Ediciones BARS**.\n\nEl libro recopila testimonios, anécdotas entre bastidores, análisis críticos y la memoria colectiva de los creadores, programadores y realizadores que transformaron una quijotada autogestiva en un semillero de cineastas independientes reconocidos a nivel internacional.',
      },
      {
        __component: 'shared.quote',
        title: 'Memoria BARS',
        body: 'El BARS no es únicamente un festival de cine; es un refugio para aquellos que sueñan monstruos en un mundo empeñado en la uniformidad.',
      },
      {
        __component: 'shared.rich-text',
        body: '### Ejes temáticos del libro\n\n- La génesis del festival en los sótanos y salas alternativas de Buenos Aires.\n- Crónicas de directores legendarios, invitados especiales y proyecciones míticas.\n- Filmografías esenciales del terror y la ciencia ficción argentina y regional.\n- Catálogo histórico de películas premiadas y su impacto en la distribución global.',
      },
    ],
  },
  {
    title: 'Crianza Consciente: Guía práctica para la era digital',
    slug: 'crianza-consciente-guia-practica-era-digital',
    description:
      'Guía orientada a padres y cuidadores sobre el acompañamiento emocional en la infancia y la reducción del uso excesivo de dispositivos móviles y pantallas. Edición Digital (2021).',
    categorySlugs: ['libros'],
    publishedAt: '2021-04-15T12:00:00.000Z',
    blocks: [
      {
        __component: 'shared.rich-text',
        body: '## Conexión humana en un entorno saturado de estímulos digitales\n\nPublicada en 2021 en formato digital, *Crianza Consciente: Guía práctica para la era digital* ofrece herramientas concretas, cálidas y basadas en la evidencia para acompañar a niños y jóvenes en el desarrollo de una relación equilibrada con la tecnología.\n\nLejos de una mirada punitiva o tecnofóbica, la obra plantea acuerdos familiares saludables, el fomento del pensamiento crítico, la importancia del juego no estructurado y el rol irreemplazable de la presencia adulta activa frente a las pantallas.',
      },
      {
        __component: 'shared.quote',
        title: 'Crianza Consciente',
        body: 'La mejor aplicación que podemos brindar a nuestras infancias sigue siendo nuestra atención plena y una mirada libre de distracciones.',
      },
      {
        __component: 'shared.rich-text',
        body: '### Claves de la guía\n\n- Estrategias para establecer límites amorosos y consensuados de tiempo de pantalla.\n- El impacto de las redes sociales y los videojuegos en la regulación emocional infantil.\n- Actividades creativas, lecturas compartidas y juego al aire libre como alternativas enriquecedoras.\n- Comunicación asertiva y acompañamiento en las distintas etapas del crecimiento.',
      },
    ],
  },
];

async function seedLibros() {
  console.log('--- Initializing Strapi ---');
  const appContext = await compileStrapi();
  const strapi = await createStrapi(appContext).load();
  strapi.log.level = 'error';

  try {
    // 1. Ensure required categories exist
    console.log('\n--- Ensuring Categories ---');
    const librosCategory = await ensureCategory(strapi, {
      name: 'Libros',
      slug: 'libros',
      description: 'Publicaciones, ensayos y libros sobre cine, cómics y cultura pop.',
    });

    const comicsCategory = await ensureCategory(strapi, {
      name: 'Cómics',
      slug: 'comics',
      description: 'Reseñas, análisis e historia de la historieta y novelas gráficas.',
    });

    const cineCategory = await ensureCategory(strapi, {
      name: 'Cine',
      slug: 'cine',
      description: 'Críticas, análisis y estrenos de cine nacional e internacional.',
    });

    const categoryMap = {
      libros: librosCategory,
      comics: comicsCategory,
      cine: cineCategory,
    };

    // 2. Ensure Author
    console.log('\n--- Ensuring Author ---');
    const author = await ensureAuthor(strapi);
    console.log(`Author: ${author.name} (docId: ${author.documentId})`);

    // 3. Fallback cover image
    const defaultCover = await strapi.query('plugin::upload.file').findOne({
      where: { name: 'default-image' },
    });

    // 4. Ingest & publish the 3 book articles
    console.log('\n--- Ingesting 3 Book Articles ---');
    for (const item of bookArticles) {
      console.log(`\nProcessing: "${item.title}" (${item.slug})`);

      // Delete existing documents with this slug for clean idempotency
      const existingDocs = await strapi.documents('api::article.article').findMany({
        filters: { slug: item.slug },
      });
      for (const doc of existingDocs) {
        console.log(`  Deleting existing doc: ${doc.documentId}`);
        try {
          await strapi.documents('api::article.article').delete({
            documentId: doc.documentId,
          });
        } catch (_) {}
      }

      await strapi.db.query('api::article.article').deleteMany({
        where: { slug: item.slug },
      });

      const catDocIds = item.categorySlugs.map((s) => categoryMap[s].documentId);

      const created = await strapi.documents('api::article.article').create({
        data: {
          title: item.title,
          slug: item.slug,
          description: item.description,
          author: author.documentId,
          categories: catDocIds,
          mainCategory: librosCategory.documentId,
          cover: defaultCover ? defaultCover.id : null,
          blocks: item.blocks,
        },
        status: 'published',
      });

      const pubDate = new Date(item.publishedAt);
      await strapi.db.query('api::article.article').update({
        where: { id: created.id },
        data: {
          publishedAt: pubDate,
          createdAt: pubDate,
        },
      });

      await strapi.db.query('api::article.article').updateMany({
        where: {
          documentId: created.documentId,
          id: { $ne: created.id },
        },
        data: {
          publishedAt: null,
          createdAt: pubDate,
        },
      });

      console.log(`  -> Successfully published: "${created.title}" [docId: ${created.documentId}]`);
    }

    // 5. Verification
    console.log('\n=== VERIFYING "Libros" ARTICLES VIA DOCUMENT SERVICE ===');
    const verified = await strapi.documents('api::article.article').findMany({
      filters: {
        categories: {
          slug: { $eq: 'libros' },
        },
      },
      status: 'published',
      populate: ['categories', 'author', 'cover'],
    });

    console.log(`Found ${verified.length} published articles under "libros":`);
    verified.forEach((a, idx) => {
      console.log(`\n[${idx + 1}] ${a.title}`);
      console.log(`    Slug: ${a.slug}`);
      console.log(`    PublishedAt: ${a.publishedAt}`);
      console.log(`    Author: ${a.author?.name}`);
      console.log(`    Categories: ${a.categories?.map((c) => c.name).join(', ')}`);
    });

    console.log('\nBook seed completed successfully!');
  } catch (error) {
    console.error('Error seeding libros:', error);
    throw error;
  } finally {
    await strapi.destroy();
  }
}

seedLibros()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
