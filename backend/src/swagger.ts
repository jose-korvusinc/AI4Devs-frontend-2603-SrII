import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';

const SPEC_PATH = path.resolve(__dirname, '../api-spec.yaml');

const loadSpec = (): object => {
  const fileContents = fs.readFileSync(SPEC_PATH, 'utf8');
  return yaml.load(fileContents) as object;
};

export const setupSwagger = (app: Express, route: string = '/api-docs') => {
  const swaggerSpec = loadSpec();
  app.use(route, swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get(`${route}.json`, (_req, res) => {
    res.json(swaggerSpec);
  });
};
