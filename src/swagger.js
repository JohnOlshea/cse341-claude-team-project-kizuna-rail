import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Kizuna Rail API',
      version: '1.0.0',
      description: 'JSON API for the Kizuna Rail scenic railway site.',
    },
  },
  apis: ['./src/routes/api-routes.js'],
};

export default swaggerJsdoc(options);