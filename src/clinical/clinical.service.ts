/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-call, @typescript-eslint/restrict-template-expressions, @typescript-eslint/no-base-to-string */
import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-request';
import { UserRole } from '../users/user.enums';
import { ForbiddenException } from '@nestjs/common';
import { readFile } from 'fs/promises';
import { join } from 'path';
import * as Handlebars from 'handlebars';
import { HtmlToPdfService } from 'src/common/pdf/html-to-pdf.service';

const tables = new Set([
  'diets',
  'diet_meals',
  'meal_history',
  'progress_records',
]);

@Injectable()
export class ClinicalService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly htmlToPdfService: HtmlToPdfService,
  ) {}

  async list(table: string, patientId?: number) {
    this.ensureTable(table);
    const column = table === 'diet_meals' ? 'diet_id' : 'patient_id';
    const sql = patientId
      ? `SELECT * FROM ${table} WHERE ${column} = ? AND deleted_at IS NULL ORDER BY id DESC`
      : `SELECT * FROM ${table} WHERE deleted_at IS NULL ORDER BY id DESC`;
    return this.dataSource.query(sql, patientId ? [patientId] : []);
  }

  async create(table: string, data: Record<string, unknown>) {
    this.ensureTable(table);
    const fields = Object.keys(data);
    const values = Object.values(data);
    const result = await this.dataSource.query(
      `INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map(() => '?').join(',')})`,
      values,
    );
    return this.one(table, result.insertId);
  }

  async update(table: string, id: number, data: Record<string, unknown>) {
    this.ensureTable(table);
    const fields = Object.keys(data);
    if (!fields.length) return this.one(table, id);
    await this.dataSource.query(
      `UPDATE ${table} SET ${fields.map((field) => `${field} = ?`).join(',')} WHERE id = ?`,
      [...Object.values(data), id],
    );
    return this.one(table, id);
  }

  async remove(table: string, id: number) {
    this.ensureTable(table);
    await this.dataSource.query(
      `UPDATE ${table} SET deleted_at = CURRENT_TIMESTAMP(6) WHERE id = ?`,
      [id],
    );
  }

  async addMealChange(mealHistoryId: number, data: Record<string, unknown>) {
    await this.dataSource.query(
      'INSERT INTO meal_history_changes (meal_history_id, reason, description, modified_by) VALUES (?, ?, ?, ?)',
      [mealHistoryId, data.reason, data.description, data.modifiedBy ?? null],
    );
    return this.dataSource.query(
      'SELECT * FROM meal_history_changes WHERE meal_history_id = ? ORDER BY created_at DESC',
      [mealHistoryId],
    );
  }

  // async progressPdf(patientId: number): Promise<Buffer> {
  //   const [patient] = await this.dataSource.query(
  //     'SELECT name, email, age, weight, height FROM patients WHERE id = ? AND deleted_at IS NULL',
  //     [patientId],
  //   );
  //   if (!patient) throw new NotFoundException('Paciente no encontrado');
  //   const progress = await this.dataSource.query(
  //     'SELECT * FROM progress_records WHERE patient_id = ? AND deleted_at IS NULL ORDER BY record_date ASC',
  //     [patientId],
  //   );
  //    const templatePath = join(
  //     __dirname,
  //     'templates',
  //     'nutritional-plan.hbs',
  //   );

  //   const templateSource = await readFile(templatePath, 'utf-8');

  //   const template = Handlebars.compile(templateSource);

  //   const doc = new PDFDocument({ margin: 48 });
  //   const chunks: Buffer[] = [];
  //   doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  //   const complete = new Promise<Buffer>((resolve) =>
  //     doc.on('end', () => resolve(Buffer.concat(chunks))),
  //   );
  //   doc.fontSize(22).text('NutriTrack — Reporte de Progreso');
  //   doc
  //     .moveDown()
  //     .fontSize(12)
  //     .text(`Paciente: ${patient.name}`)
  //     .text(`Email: ${patient.email}`)
  //     .text(`Edad: ${patient.age} años`)
  //     .text(`Altura: ${patient.height} cm`);
  //   doc.moveDown().fontSize(15).text('Registros');
  //   doc.moveDown(0.5).fontSize(10);
  //   progress.forEach((item: Record<string, unknown>) =>
  //     doc.text(
  //       `${item.record_date}  |  Peso: ${item.weight} kg  |  Calorías: ${item.calories_consumed ?? '-'} / ${item.calories_target ?? '-'}  |  Satisfacción: ${item.satisfaction_level ?? '-'}`,
  //     ),
  //   );
  //   doc.end();
  //   const html = template(data);

  //   return this.htmlToPdfService.generatePdf(html);

  //   return complete;

  // }

  async progressPdf(patientId: number, actor: AuthenticatedUser): Promise<Buffer> {
    if (actor.role !== UserRole.ADMIN && actor.role !== UserRole.NUTRITIONIST) {
      throw new ForbiddenException('No tienes permisos para acceder a recursos clínicos');
    }
    const [patient] = await this.dataSource.query(
      actor.role === UserRole.ADMIN
        ? 'SELECT name, email, age, weight, height, gender FROM patients WHERE id = ? AND deleted_at IS NULL'
        : 'SELECT name, email, age, weight, height, gender FROM patients WHERE id = ? AND nutritionist_id = ? AND deleted_at IS NULL',
      actor.role === UserRole.ADMIN ? [patientId] : [patientId, actor.id],
    );
    if (!patient) {
      throw new NotFoundException('Paciente no encontrado');
    }
    const templatePath = join(__dirname, 'templates', 'nutritional-plan.hbs');
    const templateSource = await readFile(templatePath, 'utf-8');
    const template = Handlebars.compile(templateSource);
    const heightInMeters = Number(patient.height) / 100;
    const weight = Number(patient.weight);
    const bmi =
      heightInMeters > 0 ? weight / (heightInMeters * heightInMeters) : 0;
    /* Fórmula de Mifflin-St Jeor. */
    /* Aquí necesitas conocer el sexo del paciente para calcular * correctamente el metabolismo basal. */
    /* Por ahora se muestra únicamente la estructura. */
    const basal = 0;
    const total = 0;
    const data = {
      patient: {
        name: patient.name,
        age: patient.age,
        height: patient.height,
        weight: patient.weight,
        gender: patient.gender,
      },
      results: { bmi: bmi.toFixed(2), basal, total },
    };
    const html = template(data);
    return this.htmlToPdfService.generatePdf(html);
  }

  private async one(table: string, id: number) {
    const [row] = await this.dataSource.query(
      `SELECT * FROM ${table} WHERE id = ?`,
      [id],
    );
    if (!row) throw new NotFoundException('Registro no encontrado');
    return row;
  }
  private ensureTable(table: string) {
    if (!tables.has(table))
      throw new NotFoundException('Recurso no encontrado');
  }
}
