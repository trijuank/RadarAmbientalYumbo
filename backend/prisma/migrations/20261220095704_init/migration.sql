-- CreateEnum
CREATE TYPE "TipoDocumento" AS ENUM ('CC', 'CE', 'TI', 'PPT', 'PEP', 'PASAPORTE');

-- CreateEnum
CREATE TYPE "TipoAlerta" AS ENUM ('QUEMA', 'VERTIMIENTO', 'RUIDO', 'OLORES', 'RESIDUOS', 'TALA', 'OTRO');

-- CreateEnum
CREATE TYPE "Duracion" AS ENUM ('MENOS_1_HORA', 'HOY', 'VARIOS_DIAS', 'SEMANAS', 'MAS_1_MES');

-- CreateEnum
CREATE TYPE "EstadoReporte" AS ENUM ('NUEVO', 'EN_REVISION', 'ATENDIDO');

-- CreateEnum
CREATE TYPE "EstadoCorreo" AS ENUM ('PENDIENTE', 'ENVIADO', 'FALLIDO');

-- CreateTable
CREATE TABLE "Counter" (
    "year" INTEGER NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Counter_pkey" PRIMARY KEY ("year")
);

-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL,
    "anio" INTEGER NOT NULL,
    "consecutivo" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "celular" TEXT NOT NULL,
    "correo" TEXT NOT NULL,
    "tipoDocumento" "TipoDocumento" NOT NULL,
    "numeroDocumento" TEXT NOT NULL,
    "tipoAlerta" "TipoAlerta" NOT NULL,
    "descripcion" TEXT NOT NULL,
    "direccion" TEXT NOT NULL,
    "barrio" TEXT NOT NULL,
    "duracion" "Duracion" NOT NULL,
    "duracionDetalle" TEXT,
    "latitud" DOUBLE PRECISION,
    "longitud" DOUBLE PRECISION,
    "estado" "EstadoReporte" NOT NULL DEFAULT 'NUEVO',
    "consentimientoAt" TIMESTAMP(3) NOT NULL,
    "politicaVersion" TEXT NOT NULL,
    "correoAdminEstado" "EstadoCorreo" NOT NULL DEFAULT 'PENDIENTE',
    "correoUsuarioEstado" "EstadoCorreo" NOT NULL DEFAULT 'PENDIENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Admin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Report_code_key" ON "Report"("code");

-- CreateIndex
CREATE INDEX "Report_createdAt_idx" ON "Report"("createdAt");

-- CreateIndex
CREATE INDEX "Report_barrio_idx" ON "Report"("barrio");

-- CreateIndex
CREATE INDEX "Report_tipoAlerta_idx" ON "Report"("tipoAlerta");

-- CreateIndex
CREATE INDEX "Report_estado_idx" ON "Report"("estado");

-- CreateIndex
CREATE UNIQUE INDEX "Report_anio_consecutivo_key" ON "Report"("anio", "consecutivo");

-- CreateIndex
CREATE UNIQUE INDEX "Admin_email_key" ON "Admin"("email");
