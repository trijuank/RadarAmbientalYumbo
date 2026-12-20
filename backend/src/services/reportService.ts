import { prisma } from '../lib/prisma';
import { ReportInput } from '../schemas/reportSchema';

function getBogotaYear(): number {
  return Number(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
    }).format(new Date())
  );
}

export async function createReport(input: ReportInput) {
  const year = getBogotaYear();
  const politicaVersion = process.env.POLITICA_VERSION || '1.0';

  const report = await prisma.$transaction(async (tx) => {
    const counter = await tx.counter.upsert({
      where: { year },
      update: { value: { increment: 1 } },
      create: { year, value: 1 },
    });

    const code = `YUM-${year}-${String(counter.value).padStart(4, '0')}`;

    return tx.report.create({
      data: {
        anio: year,
        consecutivo: counter.value,
        code,
        nombre: input.nombre,
        celular: input.celular,
        correo: input.correo,
        tipoDocumento: input.tipoDocumento,
        numeroDocumento: input.numeroDocumento,
        tipoAlerta: input.tipoAlerta,
        descripcion: input.descripcion,
        direccion: input.direccion,
        barrio: input.barrio,
        duracion: input.duracion,
        duracionDetalle: input.duracionDetalle,
        consentimientoAt: new Date(),
        politicaVersion,
      },
    });
  });

  return report;
}

