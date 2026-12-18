process.env.PORT = process.env.PORT || '8080';
process.env.HOSTNAME = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
process.env.NODE_ENV = 'production';

require('./.next/standalone/server.js');
