/**
 * Carga el menú de "Las Charochelas de Neza II" (micheladas, charolas, tragos...).
 *
 * Uso:   npm run db:seed:charochelas -- --replace-demo
 * Primero corre `npm run db:seed` (crea el administrador). Con --replace-demo se
 * BORRAN los productos, categorías, listas de opciones y pedidos de ejemplo.
 */
import { PrismaClient } from "@prisma/client";

try {
  process.loadEnvFile?.();
} catch {
  // Las variables pueden venir del entorno.
}

const prisma = new PrismaClient();

type ListDef = { name: string; options: Array<[string, number?]> };
type StepDef = { list: string; title: string; min: number; max: number; repeat?: boolean };
type ProductDef = {
  name: string;
  price: number;
  description: string;
  steps?: StepDef[];
  featured?: boolean;
};
type CategoryDef = { name: string; description: string; products: ProductDef[] };

// Listas reutilizables. Si una cerveza se acaba, se marca "Agotada" una sola vez.
const LISTS: Record<string, ListDef> = {
  cerveza: { name: "Cerveza", options: [["Modelo clara"], ["Victoria"], ["Corona"], ["Pacífico"]] },
  polvo: { name: "Polvo", options: [["Tajín"], ["Ajonjolí"], ["Miguelito"], ["Miguelito fresa"]] },
  base: {
    name: "Base",
    options: [["Sal limón"], ["Clamato sal limón"], ["Cubana"], ["Clamato cubana"]],
  },
  fruta: {
    name: "Fruta",
    options: [["Fresa"], ["Mango (temporada)"], ["Manzana verde"], ["Pepino"], ["Piña"]],
  },
  galletasTostadas: { name: "Galletas o tostadas", options: [["Galletas"], ["Tostadas"]] },
  extrasCharola: {
    name: "Extras de charola",
    options: [
      ["Porción de aderezo habanero", 20],
      ["Porción de tostadas (6 piezas)", 20],
      ["Porción de tostadas (15 piezas)", 45],
    ],
  },
  aguachile: { name: "Aguachile", options: [["Negro"], ["Verde"]] },
  saborMojito: {
    name: "Sabor",
    options: [["Mango"], ["Piña"], ["Coco"], ["Sandía"], ["Pepino"]],
  },
  saborMojitoTres: { name: "Sabor", options: [["Piña"], ["Coco"], ["Maracuyá"]] },
  cacahuate: { name: "Cacahuate", options: [["Japonés"], ["Hot nut"]] },
  churrito: { name: "Churrito", options: [["Salado"], ["Picante"]] },
  clamato: { name: "Clamato", options: [["Con clamato", 15]] },
  freskito: { name: "Sabor", options: [["Mango"], ["Mandarina"], ["Fresa"], ["Blueberry"]] },
  mocktailMojito: {
    name: "Sabor",
    options: [["Frutos rojos"], ["Mango"], ["Maracuyá"], ["Pepino"], ["Piña"], ["Sandía"], ["Coco"]],
  },
  frutaGin: { name: "Fruta", options: [["Frutos rojos"], ["Piña"], ["Pepino"]] },
  destilado: {
    name: "Destilado",
    options: [["Whiskey"], ["Vodka"], ["Ron"], ["Ron frambuesa"], ["Mezcal"], ["Tequila"]],
  },
  porcionExtra: {
    name: "Porción extra",
    options: [
      ["Panditas"], ["Tiburones"], ["Chicles"], ["Fresa"], ["Frambuesa"], ["Blueberry"],
      ["Zarzamora"], ["Pepino"], ["Naranja"], ["Toronja"], ["Piña"], ["Manzana verde"],
      ["Perlas explosivas"],
    ],
  },
};

const one = (list: string, title: string): StepDef => ({ list, title, min: 1, max: 1 });
const CERVEZA = one("cerveza", "Escoge tu cerveza");
const POLVO = one("polvo", "Escoge tu polvo para escarchar");
const BASE = one("base", "Escoge tu base");
const FRUTA = one("fruta", "Escoge tu fruta");
const SEIS: StepDef = { list: "cerveza", title: "Escoge tus 6 cervezas", min: 6, max: 6, repeat: true };
const SEIS_POLVO = one("polvo", "Escoge el polvo para escarchar las latas");
const GALLETAS = one("galletasTostadas", "¿Galletas o tostadas?");
const EXTRAS_CHAROLA: StepDef = { list: "extrasCharola", title: "Agrega extras (opcional)", min: 0, max: 3 };
const CLAMATO: StepDef = { list: "clamato", title: "¿Lo quieres con clamato? (+$15)", min: 0, max: 1 };

const MENU: CategoryDef[] = [
  {
    name: "Micheladas",
    description: "Arma tu michelada: base, cerveza y polvo para escarchar",
    products: [
      { name: "Michelada sencilla", price: 130, description: "Con banderilla de pepino.", steps: [BASE, CERVEZA, POLVO] },
      { name: "Michelada con fruta", price: 140, description: "Con la fruta que elijas (mango, de temporada).", steps: [FRUTA, BASE, CERVEZA, POLVO] },
      { name: "Michelada de gomitas", price: 140, description: "Con banderillas de gomitas y pepino.", steps: [BASE, CERVEZA, POLVO] },
      { name: "Michelada de camarón", price: 160, description: "Con banderilla de camarón y pepino.", steps: [BASE, CERVEZA, POLVO] },
      { name: "Michelada Medusa", price: 200, description: "Con la boquilla llena de camarones.", steps: [BASE, CERVEZA, POLVO], featured: true },
      { name: "Miche de medio", price: 85, description: "Incluye vaso escarchado con preparado dentro y una lata de cerveza.", steps: [BASE, CERVEZA, POLVO] },
      { name: "Cerillo sencillo", price: 60, description: "Clásica lata de cerveza escarchada con tamarindo y sellado de polvo con limón y gomita.", steps: [CERVEZA, POLVO] },
      { name: "Cerillo de camarón", price: 80, description: "Lata de cerveza escarchada con tamarindo, limón y banderilla de camarón con pepino bañado en salsas.", steps: [CERVEZA, POLVO] },
    ],
  },
  {
    name: "Charolas",
    description: "Para compartir. Pregunta por disponibilidad de cerveza",
    products: [
      { name: "Charola botanera six", price: 610, description: "Seis latas de cerveza a tu elección con jícama, pepino, churrito, cacahuate y 250 g de camarón con mix de salsas y Tajín.", steps: [SEIS] },
      { name: "Charola botanera sin cerveza", price: 390, description: "Jícama, pepino, churrito, cacahuate y 250 g de camarón con mix de salsas y Tajín." },
      { name: "Charola aguachile six", price: 750, description: "Seis latas escarchadas con 500 g de camarón en aguachile de habanero tatemado, cebolla morada, pepino y aguacate.", steps: [SEIS, SEIS_POLVO, GALLETAS, EXTRAS_CHAROLA] },
      { name: "Charola aguachile sola", price: 520, description: "500 g de camarón en aguachile de habanero tatemado, cebolla morada, pepino y aguacate.", steps: [GALLETAS, EXTRAS_CHAROLA] },
      { name: "Charola ceviche six", price: 750, description: "Seis latas escarchadas con 500 g de camarón estilo mexicana encurtido en limón, con aguacate y ajonjolí negro.", steps: [SEIS, SEIS_POLVO, GALLETAS, EXTRAS_CHAROLA] },
      { name: "Charola ceviche sola", price: 520, description: "500 g de camarón estilo mexicana encurtido en limón, con aguacate y ajonjolí negro.", steps: [GALLETAS, EXTRAS_CHAROLA] },
      { name: "Charola mezcladita six", price: 770, description: "Seis latas escarchadas con 500 g de camarón, mitad aguachile y mitad ceviche.", steps: [SEIS, SEIS_POLVO, GALLETAS, EXTRAS_CHAROLA] },
      { name: "Charola mezcladita sola", price: 540, description: "500 g de camarón, mitad aguachile y mitad ceviche.", steps: [GALLETAS, EXTRAS_CHAROLA] },
    ],
  },
  {
    name: "Botanas",
    description: "Vasos botaneros con mix de salsas de la casa y Tajín",
    products: [
      { name: "Vaso botanero", price: 115, description: "Jícama, pepino, churrito, cacahuate y camarón con mix de salsas de la casa y un toque de Tajín.", steps: [one("churrito", "Escoge el churrito"), one("cacahuate", "Escoge el cacahuate"), CLAMATO], featured: true },
      { name: "Vaso papero", price: 65, description: "Papas fritas con cacahuates, mix de salsas de la casa y un toque de Tajín.", steps: [one("cacahuate", "Escoge el cacahuate"), CLAMATO] },
      { name: "Vaso salseado", price: 115, description: "Pepino y camarón con mix de salsas de la casa y un toque de Tajín.", steps: [CLAMATO] },
      { name: "Vaso norteño", price: 115, description: "Churritos con carne seca y cacahuates bañados en salsas de la casa y Tajín.", steps: [CLAMATO] },
    ],
  },
  {
    name: "Especialidades",
    description: "Tostadas, tostitos y coctel de camarón",
    products: [
      { name: "Tostada de aguachile negro", price: 115, description: "Camarón en aguachile de habanero tatemado, cebolla morada, pepino, aguacate, ajonjolí negro y mayonesa spicy." },
      { name: "Tostada de aguachile verde", price: 115, description: "Camarón en aguachile de habanero verde, cebolla morada, pepino, aguacate, ajonjolí negro y mayonesa spicy." },
      { name: "Tostada de ceviche", price: 115, description: "Camarón estilo mexicana encurtido en limón, con aguacate, ajonjolí negro y mayonesa spicy." },
      { name: "Tostitos con aguachile", price: 130, description: "Tostitos salsa verde con camarón en aguachile, cebolla morada, pepino, aguacate y ajonjolí negro.", steps: [one("aguachile", "¿Aguachile negro o verde?")] },
      { name: "Tostitos de ceviche", price: 130, description: "Tostitos salsa verde con camarón estilo mexicana encurtido en limón, con aguacate y ajonjolí negro." },
      { name: "Coctel de camarón", price: 115, description: "Camarón en salsa de tomate con verdura, jugo de naranja y limón, aguacate y ajonjolí negro." },
    ],
  },
  {
    name: "Ron",
    description: "Mojitos y tragos preparados con ron",
    products: [
      { name: "Mojito frutos rojos", price: 145, description: "Ron con frutos rojos y hierbabuena (fresa, frambuesa, blueberry y zarzamora).", featured: true },
      { name: "Mojito de fruta", price: 140, description: "Ron con la fruta que elijas y hierbabuena.", steps: [one("saborMojito", "Escoge la fruta")] },
      { name: "Mojito original", price: 135, description: "Ron con un toque de limón y hierbabuena." },
      { name: "Mojito piña, coco o maracuyá", price: 145, description: "Nuevo. Ron con piña, coco o maracuyá y hierbabuena.", steps: [one("saborMojitoTres", "Escoge el sabor")] },
      { name: "Quemadita", price: 140, description: "Ron con refresco de cola, agua mineral y rodajas de limón." },
      { name: "Chemisse", price: 145, description: "Ron estilo piña colada con cereza y canela." },
      { name: "Panterita rosa", price: 145, description: "Ron estilo fresa colada con cereza y canela." },
      { name: "Sunset", price: 140, description: "Ron raspberry con frutos rojos." },
    ],
  },
  {
    name: "Ginebra",
    description: "Gin tónics y ginis",
    products: [
      { name: "Gin tónic frutos rojos", price: 150, description: "Ginebra con agua tónica, frutos rojos y romero." },
      { name: "Gin tónic piña", price: 145, description: "Ginebra con agua tónica, piña y romero." },
      { name: "Gin tónic cítricos", price: 145, description: "Ginebra con agua tónica, cítricos (naranja, toronja y limón) y romero." },
      { name: "Gin tónic pepino", price: 145, description: "Ginebra con agua tónica, pepino y romero." },
      { name: "Ginis frutos rojos", price: 145, description: "Ginebra con pulpa de frutos rojos y escarchado de Tajín." },
      { name: "Ginis piña", price: 145, description: "Ginebra con pulpa de piña y escarchado de Tajín." },
      { name: "Ginis pepino", price: 145, description: "Ginebra con pulpa de pepino y escarchado de Tajín." },
    ],
  },
  {
    name: "Tequila",
    description: "Cantaritos y más",
    products: [
      { name: "Cantarito", price: 145, description: "Tequila con cítricos y piña en almíbar (naranja, toronja y limón)." },
      { name: "Tequila sunshine", price: 135, description: "Tequila estilo Paloma con banderilla de gajos de naranja y Tajín." },
      { name: "Sangrita bendita", price: 135, description: "Sangría preparada con tequila, vodka y un toque de salsa bruja." },
    ],
  },
  {
    name: "Whisky",
    description: "Whisky preparado",
    products: [
      { name: "Malverde whisky", price: 150, description: "Whisky preparado con Monster y rodajas de manzana verde." },
      { name: "Diablillo whisky", price: 150, description: "Whisky preparado con Monster y sandía molida." },
    ],
  },
  {
    name: "Mezcal",
    description: "Sujeto a temporada",
    products: [
      { name: "Mezcalito sunrise", price: 150, description: "Mezcal con naranja y un toque de maracuyá." },
      { name: "Mezcalito passion", price: 150, description: "Mezcal con toronja y un toque de jamaica." },
      { name: "Mezcalito mango", price: 150, description: "Nuevo. Mezcal con naranja y un toque de mango." },
    ],
  },
  {
    name: "Vodka",
    description: "Blues, ultravioleta y pelonetas",
    products: [
      { name: "Perla blue", price: 135, description: "Clásica blue con panditas, boost y perlas explosivas.", featured: true },
      { name: "Fresh blue fresa", price: 135, description: "Clásica blue con boost y fresa en trozos." },
      { name: "Fresh blue sandía", price: 135, description: "Clásica blue con boost y sandía en trozos." },
      { name: "Fresh blue mango", price: 135, description: "Clásica blue con boost y mango en trozos." },
      { name: "Fresh blue piña", price: 135, description: "Clásica blue con boost y piña en trozos." },
      { name: "Ultravioleta", price: 135, description: "Vodka y ron raspberry con perlas explosivas y boost.", featured: true },
      { name: "La Peloneta", price: 100, description: "Vodka con concentrado de mango y pelonetes." },
      { name: "La Berry", price: 100, description: "Vodka con concentrado de blueberry y nerds." },
      { name: "La Fresona", price: 100, description: "Vodka con concentrado de fresa y nerds." },
    ],
  },
  {
    name: "Licor",
    description: "Carajillo",
    products: [
      { name: "Carajillo", price: 120, description: "Espresso shakeado con licor 43 y coronado con bombones flameados. Vaso 16 oz." },
    ],
  },
  {
    name: "Sin alcohol",
    description: "Preparados y mocktails (cero alcohol)",
    products: [
      { name: "Agua mineral preparada", price: 70, description: "Con jugo de limón, sal, Tajín y naranja en rodajas." },
      { name: "Sangría preparada", price: 70, description: "Refresco sangría con jugo de limón, sal, Tajín y naranja en rodajas." },
      { name: "Squirt preparado", price: 70, description: "Refresco Squirt con jugo de limón, sal, Tajín y naranja en rodajas." },
      { name: "Freskito mineral", price: 80, description: "Agua mineral con concentrado de tu sabor y perlas explosivas.", steps: [one("freskito", "Escoge el sabor")] },
      { name: "Mojito cero alcohol", price: 120, description: "Bebida con sabor a ron, el sabor que elijas y hierbabuena.", steps: [one("mocktailMojito", "Escoge el sabor")] },
      { name: "Tequila cero alcohol", price: 120, description: "Sabor a tequila estilo Paloma con banderilla de gajos de naranja y Tajín." },
      { name: "Tequila cantarito cero alcohol", price: 120, description: "Sabor a tequila en cantarito con cítricos y piña." },
      { name: "Gin tonic cero alcohol", price: 120, description: "Sabor a ginebra con agua tónica, la fruta que elijas y romero.", steps: [one("frutaGin", "Escoge la fruta")] },
    ],
  },
  {
    name: "Kids",
    description: "Bebidas para los peques",
    products: [
      { name: "Cerillito kids", price: 40, description: "Boing con escarchado de fresa y decorado con panditas." },
      { name: "Pecerita kids", price: 55, description: "Refresco con limón, concentrado de mora azul, perlas explosivas y gomitas de tiburón." },
      { name: "Sirenita kids", price: 55, description: "Refresco con limón, perlas explosivas, concentrado de fresa y nerds." },
    ],
  },
  {
    name: "Extras",
    description: "Banderillas, shots y porciones extra",
    products: [
      { name: "Banderilla de camarón", price: 45, description: "Camarón con pepino bañada en mix de salsas de la casa y Tajín." },
      { name: "Banderilla de pepino", price: 20, description: "Pepino bañado en mix de salsas de la casa y Tajín." },
      { name: "Banderilla de gomitas", price: 30, description: "Gomitas y pepino bañada en mix de salsas de la casa y Tajín." },
      { name: "Shot 2 oz", price: 45, description: "Shot de 2 oz del destilado que elijas.", steps: [one("destilado", "Escoge el destilado")] },
      { name: "Porción extra", price: 25, description: "Porción extra a elegir.", steps: [one("porcionExtra", "Escoge la porción")] },
      { name: "Porción extra de camarón", price: 45, description: "Porción extra de camarón, 60 gramos." },
      { name: "Porción extra de carne seca", price: 50, description: "Porción extra de carne seca, 20 gramos." },
    ],
  },
];

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function main() {
  const replaceDemo = process.argv.includes("--replace-demo");

  const config = await prisma.businessConfig.findUnique({ where: { id: "default" } });
  if (!config) {
    throw new Error("Primero ejecuta `npm run db:seed` para crear el administrador y la configuración.");
  }

  if ((await prisma.product.count()) > 0) {
    if (!replaceDemo) {
      throw new Error(
        "Ya hay productos. Para reemplazar el menú de ejemplo usa: npm run db:seed:charochelas -- --replace-demo (borra productos, categorías, opciones y pedidos)."
      );
    }
    await prisma.$transaction([
      prisma.order.deleteMany(),
      prisma.productOptionGroup.deleteMany(),
      prisma.product.deleteMany(),
      prisma.optionGroup.deleteMany(),
      prisma.category.deleteMany(),
    ]);
  }

  const groupIds: Record<string, string> = {};
  let listOrder = 0;
  for (const [key, list] of Object.entries(LISTS)) {
    listOrder += 1;
    const group = await prisma.optionGroup.create({
      data: {
        name: list.name,
        sortOrder: listOrder,
        options: {
          create: list.options.map(([name, pesos], index) => ({
            name,
            priceDeltaCents: Math.round((pesos ?? 0) * 100),
            sortOrder: index + 1,
          })),
        },
      },
    });
    groupIds[key] = group.id;
  }

  const usedSlugs = new Set<string>();
  const uniqueSlug = (text: string) => {
    const base = slugify(text);
    let slug = base;
    for (let n = 2; usedSlugs.has(slug); n += 1) slug = `${base}-${n}`;
    usedSlugs.add(slug);
    return slug;
  };

  let productCount = 0;
  for (const [categoryIndex, category] of MENU.entries()) {
    const created = await prisma.category.create({
      data: {
        name: category.name,
        slug: uniqueSlug(`categoria-${category.name}`),
        description: category.description,
        sortOrder: categoryIndex + 1,
      },
    });

    for (const [index, product] of category.products.entries()) {
      productCount += 1;
      await prisma.product.create({
        data: {
          categoryId: created.id,
          name: product.name,
          slug: uniqueSlug(product.name),
          description: product.description,
          priceCents: product.price * 100,
          isFeatured: product.featured ?? false,
          sortOrder: index + 1,
          optionGroups: {
            create: (product.steps ?? []).map((step, stepIndex) => ({
              groupId: groupIds[step.list],
              title: step.title,
              minSelect: step.min,
              maxSelect: step.max,
              allowRepeat: step.repeat ?? false,
              sortOrder: stepIndex + 1,
            })),
          },
        },
      });
    }
  }

  // Datos de contacto vacíos a propósito: se llenan en /admin/negocio.
  await prisma.businessConfig.update({
    where: { id: "default" },
    data: {
      name: "Las Charochelas de Neza II",
      tagline: "Pásele a las Charo, la miche de barrio",
      description:
        "Micheladas, charolas, botanas y tragos preparados. Arma tu pedido a tu gusto.",
      primaryColor: "#d90b0b",
      accentColor: "#feda04",
      logoUrl: "/brand/charochelas-logo.webp",
      heroImageUrl: null,
      phone: "",
      whatsappNumber: "",
      address: "",
      openingHours: "",
    },
  });

  console.log(
    `Menú cargado: ${MENU.length} categorías, ${productCount} productos y ${Object.keys(LISTS).length} listas de opciones.`
  );
  console.log("Falta llenar teléfono, WhatsApp, dirección y horario en /admin/negocio.");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
