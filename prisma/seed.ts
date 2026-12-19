import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

try {
  process.loadEnvFile?.();
} catch {
  // Environment variables may already be provided by the runtime
}

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_SEED_EMAIL || "admin@ejemplo.com";
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || "Admin1234!";
  const isPostgres = process.env.DATABASE_URL?.startsWith("postgres") ?? false;
  if (isPostgres && (adminPassword === "Admin1234!" || adminPassword.length < 10)) {
    throw new Error(
      "Define ADMIN_SEED_PASSWORD (mínimo 10 caracteres, distinta a la demo) antes de sembrar producción."
    );
  }
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: "Super administrador",
      passwordHash,
      role: "SUPER_ADMIN",
    },
    create: {
      email: adminEmail,
      name: "Super administrador",
      passwordHash,
      role: "SUPER_ADMIN",
    },
  });

  await prisma.businessConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      name: "Sabores de la Casa",
      tagline: "Comida recién hecha, lista para disfrutar",
      description:
        "Plantilla demo lista para personalizar desde el panel de administración con la marca, colores, menú y precios de tu negocio.",
      primaryColor: "#ea580c",
      accentColor: "#fbbf24",
      phone: "55 1234 5678",
      whatsappNumber: "5215512345678",
      address: "Av. Principal #123, Col. Centro",
      openingHours: "Lun - Dom: 12:00 PM - 10:00 PM",
      currency: "MXN",
      isOpen: true,
      deliveryEnabled: true,
      pickupEnabled: true,
      deliveryFeeCents: 2500,
    },
  });

  // Si ya hay catálogo, no se tocan menú, precios ni pedidos.
  if ((await prisma.category.count()) > 0) {
    console.log("Catálogo existente: solo se actualizó el administrador.");
    return;
  }

  const categories = [
    {
      name: "Platillos Fuertes",
      slug: "platillos-fuertes",
      description: "Especialidades preparadas al momento",
      sortOrder: 1,
    },
    {
      name: "Entradas y Antojitos",
      slug: "entradas-y-antojitos",
      description: "Para compartir o empezar tu comida",
      sortOrder: 2,
    },
    {
      name: "Bebidas",
      slug: "bebidas",
      description: "Aguas frescas y refrescos bien fríos",
      sortOrder: 3,
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categories) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  const products = [
    {
      categorySlug: "platillos-fuertes",
      name: "Orden de Tacos Especiales (4 pzas)",
      slug: "orden-tacos-especiales",
      description:
        "Tortilla hecha a mano con carne asada, guacamole fresco, cebolla asada y salsa de la casa.",
      priceCents: 13500,
      isFeatured: true,
      sortOrder: 1,
    },
    {
      categorySlug: "platillos-fuertes",
      name: "Hamburguesa Artesanal Clásica",
      slug: "hamburguesa-artesanal-clasica",
      description:
        "Carne 100% res a la parrilla, queso cheddar fundido, tocino crujiente y papas gajo.",
      priceCents: 16500,
      isFeatured: true,
      sortOrder: 2,
    },
    {
      categorySlug: "platillos-fuertes",
      name: "Bowl de Pollo al Grill",
      slug: "bowl-pollo-grill",
      description:
        "Pechuga marinada a las brasas sobre arroz sazonado, vegetales rostizados y aderezo cítrico.",
      priceCents: 14500,
      isFeatured: false,
      sortOrder: 3,
    },
    {
      categorySlug: "entradas-y-antojitos",
      name: "Guacamole con Totopos",
      slug: "guacamole-con-totopos",
      description:
        "Aguacate machacado al momento con jitomate, cilantro, limón y totopos crujientes.",
      priceCents: 8500,
      isFeatured: true,
      sortOrder: 1,
    },
    {
      categorySlug: "entradas-y-antojitos",
      name: "Papas Sazonadas de la Casa",
      slug: "papas-sazonadas",
      description:
        "Porción generosa de papas crujientes con especias y dip de chipotle.",
      priceCents: 7500,
      isFeatured: false,
      sortOrder: 2,
    },
    {
      categorySlug: "bebidas",
      name: "Agua Fresca de Horchata (500 ml)",
      slug: "agua-fresca-horchata",
      description: "Receta tradicional con canela y vainilla, bien fría.",
      priceCents: 4000,
      isFeatured: false,
      sortOrder: 1,
    },
  ];

  const productMap = new Map<string, { id: string; name: string; priceCents: number }>();
  for (const prod of products) {
    const categoryId = categoryMap.get(prod.categorySlug);
    if (!categoryId) continue;

    const record = await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {
        categoryId,
        name: prod.name,
        description: prod.description,
        priceCents: prod.priceCents,
        isFeatured: prod.isFeatured,
        sortOrder: prod.sortOrder,
        isAvailable: true,
      },
      create: {
        categoryId,
        name: prod.name,
        slug: prod.slug,
        description: prod.description,
        priceCents: prod.priceCents,
        isFeatured: prod.isFeatured,
        sortOrder: prod.sortOrder,
      },
    });
    productMap.set(prod.slug, {
      id: record.id,
      name: record.name,
      priceCents: record.priceCents,
    });
  }

  // Ejemplo de opciones: extras opcionales para los tacos.
  const tacosProduct = productMap.get("orden-tacos-especiales");
  if (tacosProduct) {
    const extras = await prisma.optionGroup.create({
      data: {
        name: "Extras de tacos",
        options: {
          create: [
            { name: "Guacamole extra", priceDeltaCents: 2500, sortOrder: 1 },
            { name: "Queso fundido", priceDeltaCents: 2000, sortOrder: 2 },
            { name: "Salsa habanero", priceDeltaCents: 0, sortOrder: 3 },
          ],
        },
      },
    });
    await prisma.productOptionGroup.create({
      data: {
        productId: tacosProduct.id,
        groupId: extras.id,
        title: "Agrega extras (opcional)",
        minSelect: 0,
        maxSelect: 3,
        allowRepeat: false,
        sortOrder: 1,
      },
    });
  }

  const existingOrder = await prisma.order.findUnique({
    where: { orderNumber: "PED-DEMO-001" },
  });

  if (!existingOrder) {
    const tacos = productMap.get("orden-tacos-especiales");
    const horchata = productMap.get("agua-fresca-horchata");
    if (tacos && horchata) {
      const subtotal = tacos.priceCents * 2 + horchata.priceCents;
      await prisma.order.create({
        data: {
          orderNumber: "PED-DEMO-001",
          customerName: "Sofía Martínez",
          customerPhone: "55 9876 5432",
          deliveryType: "PICKUP",
          paymentMethod: "CASH",
          notes: "Salsa aparte por favor",
          status: "PENDING",
          subtotalCents: subtotal,
          deliveryFeeCents: 0,
          totalCents: subtotal,
          items: {
            create: [
              {
                productId: tacos.id,
                productName: tacos.name,
                unitPriceCents: tacos.priceCents,
                quantity: 2,
                lineTotalCents: tacos.priceCents * 2,
              },
              {
                productId: horchata.id,
                productName: horchata.name,
                unitPriceCents: horchata.priceCents,
                quantity: 1,
                lineTotalCents: horchata.priceCents,
              },
            ],
          },
        },
      });
    }
  }

  console.log("Seed completado correctamente.");
}

main()
  .catch((error) => {
    console.error("Error ejecutando seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
