'use strict';
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { generatorHandler } = require('@prisma/generator-helper');

generatorHandler({
  onManifest: () => ({ prettyName: 'Sistema1 backup schema' }),
  onGenerate: ({ generator, dmmf }) => {
    const output = generator.output?.value;
    if (!output || !dmmf?.datamodel?.models.length || !Array.isArray(dmmf.datamodel.enums)) {
      throw new Error('RESTORE_SCHEMA: full generated schema metadata is required');
    }
    mkdirSync(output, { recursive: true });
    writeFileSync(join(output, 'datamodel.json'), JSON.stringify(dmmf.datamodel));
  },
});
