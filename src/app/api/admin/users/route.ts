import { requireSuperAdmin, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { handleApiError, HttpError, jsonOk } from "@/lib/http";
import { MANAGER_ROLE } from "@/lib/permissions";
import { managerCreateSchema } from "@/lib/validations";

const PUBLIC_FIELDS = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

export async function GET() {
  try {
    await requireSuperAdmin();
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: PUBLIC_FIELDS,
    });
    return jsonOk(users);
  } catch (error) {
    return handleApiError(error);
  }
}

/** Crea una cuenta de gerente. */
export async function POST(request: Request) {
  try {
    await requireSuperAdmin();
    const data = managerCreateSchema.parse(await request.json());

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existing) {
      throw new HttpError("Ya existe una cuenta con ese correo.", 409);
    }

    const created = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: await hashPassword(data.password),
        role: MANAGER_ROLE,
      },
      select: PUBLIC_FIELDS,
    });
    return jsonOk(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
