/**
 * Fotos del menú de Las Charochelas (tomadas de su menú en PDF).
 * Clave: nombre del producto. Valor: nombre del producto cuya foto usa
 * (varios productos pueden compartir una foto).
 * Los archivos están en public/menu/ con el nombre en minúsculas y con guiones.
 */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const PHOTOS: Record<string, string> = {
  "Michelada sencilla": "Michelada sencilla",
  "Michelada con fruta": "Michelada con fruta",
  "Michelada de gomitas": "Michelada de gomitas",
  "Michelada de camarón": "Michelada de camarón",
  "Michelada Medusa": "Michelada Medusa",
  "Cerillo sencillo": "Cerillo sencillo",
  "Cerillo de camarón": "Cerillo de camarón",
  "Charola botanera six": "Charola botanera six",
  "Charola botanera sin cerveza": "Charola botanera sin cerveza",
  "Charola aguachile six": "Charola aguachile six",
  "Charola aguachile sola": "Charola aguachile sola",
  "Charola ceviche six": "Charola ceviche six",
  "Charola ceviche sola": "Charola ceviche sola",
  "Charola mezcladita six": "Charola mezcladita six",
  "Charola mezcladita sola": "Charola mezcladita sola",
  "Vaso botanero": "Vaso botanero",
  "Vaso papero": "Vaso papero",
  "Vaso salseado": "Vaso salseado",
  "Vaso norteño": "Vaso norteño",
  "Tostada de aguachile negro": "Tostada de aguachile negro",
  "Tostitos con aguachile": "Tostitos con aguachile",
  "Coctel de camarón": "Coctel de camarón",
  "Mojito frutos rojos": "Mojito frutos rojos",
  "Mojito de fruta": "Mojito de fruta",
  "Mojito piña, coco o maracuyá": "Mojito piña, coco o maracuyá",
  "Quemadita": "Quemadita",
  "Chemisse": "Chemisse",
  "Panterita rosa": "Panterita rosa",
  "Sunset": "Sunset",
  "Carajillo": "Carajillo",
  "Gin tónic frutos rojos": "Gin tónic frutos rojos",
  "Gin tónic piña": "Gin tónic piña",
  "Gin tónic cítricos": "Gin tónic cítricos",
  "Ginis pepino": "Ginis pepino",
  "Ginis piña": "Ginis piña",
  "Cantarito": "Cantarito",
  "Tequila sunshine": "Tequila sunshine",
  "Sangrita bendita": "Sangrita bendita",
  "Malverde whisky": "Malverde whisky",
  "Diablillo whisky": "Diablillo whisky",
  "Mezcalito sunrise": "Mezcalito sunrise",
  "Mezcalito passion": "Mezcalito passion",
  "Perla blue": "Perla blue",
  "Fresh blue mango": "Fresh blue mango",
  "Ultravioleta": "Ultravioleta",
  "La Peloneta": "La Peloneta",
  "La Fresona": "La Fresona",
  "La Berry": "La Berry",
  "Agua mineral preparada": "Agua mineral preparada",
  "Squirt preparado": "Squirt preparado",
  "Freskito mineral": "Freskito mineral",
  "Mojito cero alcohol": "Mojito cero alcohol",
  "Cerillito kids": "Cerillito kids",
  "Sirenita kids": "Sirenita kids",
  "Pecerita kids": "Pecerita kids",
  "Tostada de aguachile verde": "Tostada de aguachile negro",
  "Tequila cero alcohol": "Mojito cero alcohol",
  "Gin tonic cero alcohol": "Mojito cero alcohol",
};

export function photoUrl(productName: string): string | null {
  const source = PHOTOS[productName];
  return source ? `/menu/${slugify(source)}.webp` : null;
}
