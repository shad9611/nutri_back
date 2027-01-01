import { MigrationInterface, QueryRunner } from 'typeorm';

// Reference labels for manual classification. Codes are local to NutriTrack.
const GROUPS = [
  { code: 'REF_VERDURAS', name: 'Verduras' },
  { code: 'REF_FRUTAS', name: 'Frutas' },
  {
    code: 'REF_CEREALES',
    name: 'Cereales y tubérculos',
    children: ['Sin grasa', 'Con grasa'],
  },
  { code: 'REF_LEGUMINOSAS', name: 'Leguminosas' },
  {
    code: 'REF_AOA',
    name: 'Alimentos de origen animal',
    children: [
      'Muy bajo aporte de grasa',
      'Bajo aporte de grasa',
      'Moderado aporte de grasa',
      'Alto aporte de grasa',
    ],
  },
  {
    code: 'REF_LECHE',
    name: 'Leche',
    children: ['Descremada', 'Semidescremada', 'Entera', 'Con azúcar'],
  },
  {
    code: 'REF_GRASAS',
    name: 'Aceites y grasas',
    children: ['Sin proteína', 'Con proteína'],
  },
  {
    code: 'REF_AZUCARES',
    name: 'Azúcares',
    children: ['Sin grasa', 'Con grasa'],
  },
] as const;

export class AddSmaeReferenceFoodGroups1794000000006 implements MigrationInterface {
  name = 'AddSmaeReferenceFoodGroups1794000000006';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const [index, group] of GROUPS.entries()) {
      await queryRunner.query(
        'INSERT IGNORE INTO food_groups (code, name, sort_order, is_active) VALUES (?, ?, ?, 1)',
        [group.code, group.name, index * 100],
      );
      if (!('children' in group)) continue;
      for (const [childIndex, name] of group.children.entries()) {
        await queryRunner.query(
          `INSERT IGNORE INTO food_groups (code, name, parent_id, sort_order, is_active)
           SELECT ?, ?, id, ?, 1 FROM food_groups WHERE code = ?`,
          [
            `${group.code}_${childIndex + 1}`,
            name,
            index * 100 + childIndex + 1,
            group.code,
          ],
        );
      }
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const codes = GROUPS.flatMap((group) => [
      ...('children' in group
        ? group.children.map((_, index) => `${group.code}_${index + 1}`)
        : []),
      group.code,
    ]);
    for (const code of codes) {
      await queryRunner.query(
        `DELETE g FROM food_groups g
         LEFT JOIN food_groups child ON child.parent_id = g.id
         LEFT JOIN food_group_assignments assignment ON assignment.food_group_id = g.id
         WHERE g.code = ? AND child.id IS NULL AND assignment.id IS NULL`,
        [code],
      );
    }
  }
}
